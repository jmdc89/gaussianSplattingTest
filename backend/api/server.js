const express = require('express');
const multer = require('multer');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const Redis = require('ioredis');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Redis
const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379
});

// Initialize PostgreSQL
const pg = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'ar_heritage',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password'
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use('/outputs', express.static('outputs'));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const sessionId = req.body.sessionId || uuidv4();
        const uploadPath = path.join('uploads', sessionId);
        await fs.mkdir(uploadPath, { recursive: true });
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// WebSocket server for real-time updates
const wss = new WebSocket.Server({ port: 3002 });

class ProcessingQueue {
    constructor() {
        this.queue = [];
        this.processing = false;
    }

    async add(job) {
        const jobId = uuidv4();
        job.id = jobId;
        job.status = 'queued';
        job.progress = 0;

        // Store in Redis
        await redis.set(`job:${jobId}`, JSON.stringify(job), 'EX', 3600);

        this.queue.push(job);
        this.process();

        return jobId;
    }

    async process() {
        if (this.processing || this.queue.length === 0) return;

        this.processing = true;
        const job = this.queue.shift();

        try {
            await this.executeJob(job);
        } catch (error) {
            job.status = 'failed';
            job.error = error.message;
            await this.updateJob(job);
        }

        this.processing = false;
        this.process(); // Process next job
    }

    async executeJob(job) {
        job.status = 'processing';
        await this.updateJob(job);

        switch (job.type) {
            case 'reconstruction':
                await this.processReconstruction(job);
                break;
            case 'stitching':
                await this.processStitching(job);
                break;
            case 'optimization':
                await this.processOptimization(job);
                break;
        }

        job.status = 'completed';
        job.progress = 100;
        await this.updateJob(job);
    }

    async processReconstruction(job) {
        const { sessionId, images } = job.data;
        const workspacePath = path.join('workspaces', sessionId);

        // Run Python pipeline
        const pythonProcess = spawn('python', [
            'pipeline/gaussian_trainer.py',
            '--images', ...images,
            '--workspace', workspacePath,
            '--iterations', '30000'
        ]);

        return new Promise((resolve, reject) => {
            pythonProcess.stdout.on('data', (data) => {
                const output = data.toString();
                console.log(output);

                // Parse progress from output
                const progressMatch = output.match(/Progress: (\d+)%/);
                if (progressMatch) {
                    job.progress = parseInt(progressMatch[1]);
                    this.updateJob(job);
                    this.broadcastProgress(job);
                }
            });

            pythonProcess.stderr.on('data', (data) => {
                console.error(`Error: ${data}`);
            });

            pythonProcess.on('close', (code) => {
                if (code === 0) {
                    job.output = path.join(workspacePath, 'output', 'compressed.splat');
                    resolve();
                } else {
                    reject(new Error(`Process exited with code ${code}`));
                }
            });
        });
    }

    async processStitching(job) {
        const { scenes, sessionId } = job.data;

        const pythonProcess = spawn('python', [
            'pipeline/scene_stitcher.py',
            '--scenes', ...scenes,
            '--output', path.join('outputs', sessionId, 'merged.splat')
        ]);

        // Similar process handling as above
        return new Promise((resolve, reject) => {
            pythonProcess.on('close', (code) => {
                if (code === 0) {
                    resolve();
                } else {
                    reject(new Error(`Process exited with code ${code}`));
                }
            });
        });
    }

    async updateJob(job) {
        await redis.set(`job:${job.id}`, JSON.stringify(job), 'EX', 3600);

        // Store in PostgreSQL for persistence
        await pg.query(
            `INSERT INTO jobs (id, type, status, progress, data, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
             ON CONFLICT (id) DO UPDATE
             SET status = $3, progress = $4, updated_at = NOW()`,
            [job.id, job.type, job.status, job.progress, JSON.stringify(job.data)]
        );
    }

    broadcastProgress(job) {
        const message = JSON.stringify({
            type: 'progress',
            jobId: job.id,
            progress: job.progress,
            status: job.status
        });

        wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }
}

const processingQueue = new ProcessingQueue();

// API Routes

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Upload images for reconstruction
app.post('/api/upload', upload.array('images', 100), async (req, res) => {
    try {
        const sessionId = req.body.sessionId || uuidv4();
        const images = req.files.map(file => file.path);

        const jobId = await processingQueue.add({
            type: 'reconstruction',
            data: { sessionId, images }
        });

        res.json({
            success: true,
            sessionId,
            jobId,
            message: `Uploaded ${images.length} images`
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get job status
app.get('/api/job/:jobId', async (req, res) => {
    try {
        const job = await redis.get(`job:${req.params.jobId}`);

        if (!job) {
            return res.status(404).json({
                success: false,
                error: 'Job not found'
            });
        }

        res.json({
            success: true,
            job: JSON.parse(job)
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get scene metadata
app.get('/api/scene/:sceneId', async (req, res) => {
    try {
        const result = await pg.query(
            'SELECT * FROM scenes WHERE id = $1',
            [req.params.sceneId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Scene not found'
            });
        }

        res.json({
            success: true,
            scene: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Stitch multiple scenes
app.post('/api/stitch', async (req, res) => {
    try {
        const { scenes, sessionId } = req.body;

        const jobId = await processingQueue.add({
            type: 'stitching',
            data: { scenes, sessionId }
        });

        res.json({
            success: true,
            jobId,
            message: `Stitching ${scenes.length} scenes`
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get hotspots for a scene
app.get('/api/scene/:sceneId/hotspots', async (req, res) => {
    try {
        const result = await pg.query(
            'SELECT * FROM hotspots WHERE scene_id = $1',
            [req.params.sceneId]
        );

        res.json({
            success: true,
            hotspots: result.rows
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Add hotspot to scene
app.post('/api/scene/:sceneId/hotspots', async (req, res) => {
    try {
        const { title, description, position, type, metadata } = req.body;

        const result = await pg.query(
            `INSERT INTO hotspots (scene_id, title, description, position, type, metadata)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                req.params.sceneId,
                title,
                description,
                position,
                type,
                metadata
            ]
        );

        res.json({
            success: true,
            hotspot: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Initialize database
async function initDatabase() {
    try {
        // Create tables if not exists
        await pg.query(`
            CREATE TABLE IF NOT EXISTS scenes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(255),
                description TEXT,
                file_path VARCHAR(500),
                metadata JSONB,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        `);

        await pg.query(`
            CREATE TABLE IF NOT EXISTS jobs (
                id UUID PRIMARY KEY,
                type VARCHAR(50),
                status VARCHAR(50),
                progress INTEGER,
                data JSONB,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        `);

        await pg.query(`
            CREATE TABLE IF NOT EXISTS hotspots (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                scene_id UUID REFERENCES scenes(id),
                title VARCHAR(255),
                description TEXT,
                position JSONB,
                type VARCHAR(50),
                metadata JSONB,
                created_at TIMESTAMP DEFAULT NOW()
            )
        `);

        console.log('Database initialized');
    } catch (error) {
        console.error('Database initialization failed:', error);
    }
}

// Start server
app.listen(PORT, async () => {
    await initDatabase();
    console.log(`Server running on port ${PORT}`);
    console.log(`WebSocket server running on port 3002`);
});
