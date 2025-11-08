# Local Testing Guide - AR Heritage Explorer

This guide provides step-by-step instructions for testing the AR Heritage Explorer platform locally.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Quick Start (Docker)](#quick-start-docker)
3. [Manual Development Setup](#manual-development-setup)
4. [Testing the Application](#testing-the-application)
5. [Running Tests](#running-tests)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

#### For Docker Setup (Recommended)
- **Docker Desktop** (or Docker Engine + Docker Compose)
  - [Download Docker Desktop](https://www.docker.com/products/docker-desktop)
  - Ensure Docker is running
- **Git** (to clone/manage the repository)

#### For Manual Development Setup
- **Node.js 18+** and npm
  - Check: `node -v` and `npm -v`
  - [Download Node.js](https://nodejs.org/)
- **Python 3.10+** and pip
  - Check: `python --version` and `pip --version`
- **PostgreSQL 15+**
  - [Download PostgreSQL](https://www.postgresql.org/download/)
- **Redis**
  - [Download Redis](https://redis.io/download)
- **CUDA 11.8+** (Optional, for GPU acceleration)
  - Required for 3D reconstruction training

### Hardware Requirements
- **Minimum**: 8GB RAM, 4 CPU cores, 10GB disk space
- **Recommended**: 16GB RAM, 8 CPU cores, GPU with 8GB VRAM, 50GB disk space
- **For AR Testing**: Mobile device or headset with WebXR support

---

## Quick Start (Docker)

This is the **easiest way** to test the entire application.

### Step 1: Clone the Repository
```bash
cd /home/user/gaussianSplattingTest
# Already cloned if you're reading this!
```

### Step 2: Set Up Environment Variables
```bash
# Copy the example environment file
cp .env.example .env

# Edit the .env file (optional - defaults work for local testing)
nano .env
```

**Default configuration works for local testing**, but you can customize:
- Database credentials
- AWS/MinIO settings
- API ports
- Redis settings

### Step 3: Make Deploy Script Executable
```bash
chmod +x deploy.sh
```

### Step 4: Run the Deployment Script
```bash
./deploy.sh
```

This script will:
- Build all Docker images (frontend, backend, pipeline)
- Set up PostgreSQL, Redis, and MinIO
- Run database migrations
- Start all services with Docker Compose

### Step 5: Wait for Services to Start
The deployment takes 2-5 minutes. Monitor the logs:
```bash
docker-compose logs -f
```

Look for these success messages:
- `Backend API listening on port 3001`
- `WebSocket server listening on port 3002`
- `Frontend compiled successfully`

### Step 6: Access the Application
Open your browser and navigate to:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **MinIO Console**: http://localhost:9001 (user: minioadmin, pass: minioadmin)

### Step 7: Test Basic Functionality
1. Upload a few images (5-10 recommended)
2. Start a reconstruction job
3. Monitor progress via WebSocket updates
4. View the 3D scene once complete

---

## Manual Development Setup

For active development with hot-reloading and debugging.

### Step 1: Install Dependencies

#### Backend
```bash
cd /home/user/gaussianSplattingTest/backend
npm install
```

#### Frontend
```bash
cd /home/user/gaussianSplattingTest/frontend
npm install
```

#### Pipeline
```bash
cd /home/user/gaussianSplattingTest/pipeline
pip install -r requirements.txt
```

### Step 2: Set Up PostgreSQL Database

#### Create Database
```bash
# Log in to PostgreSQL
psql -U postgres

# Create database and user
CREATE DATABASE ar_heritage_explorer;
CREATE USER ar_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ar_heritage_explorer TO ar_user;
\q
```

#### Run Migrations
```bash
cd /home/user/gaussianSplattingTest/backend
npm run migrate
```

### Step 3: Set Up Redis

#### Start Redis Server
```bash
# Linux/macOS
redis-server

# Or with Docker
docker run -d -p 6379:6379 redis:latest
```

### Step 4: Set Up MinIO (Local S3)

#### Start MinIO with Docker
```bash
docker run -d \
  -p 9000:9000 \
  -p 9001:9001 \
  -e "MINIO_ROOT_USER=minioadmin" \
  -e "MINIO_ROOT_PASSWORD=minioadmin" \
  minio/minio server /data --console-address ":9001"
```

#### Create Bucket
1. Open http://localhost:9001
2. Login (minioadmin/minioadmin)
3. Create bucket named `ar-heritage-explorer`

### Step 5: Configure Environment Variables

Create `.env` files for each service:

#### Backend `.env`
```bash
cd /home/user/gaussianSplattingTest/backend
cat > .env << EOF
NODE_ENV=development
PORT=3001
WS_PORT=3002

DATABASE_URL=postgresql://ar_user:your_password@localhost:5432/ar_heritage_explorer
REDIS_URL=redis://localhost:6379

AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
AWS_REGION=us-east-1
S3_BUCKET=ar-heritage-explorer
S3_ENDPOINT=http://localhost:9000

MAX_UPLOAD_SIZE=500MB
PROCESSING_TIMEOUT=7200000
EOF
```

#### Frontend `.env`
```bash
cd /home/user/gaussianSplattingTest/frontend
cat > .env << EOF
REACT_APP_API_URL=http://localhost:3001
REACT_APP_WS_URL=ws://localhost:3002
EOF
```

### Step 6: Start Services

#### Terminal 1: Backend API
```bash
cd /home/user/gaussianSplattingTest/backend
npm run dev
```
✅ Backend should start on http://localhost:3001

#### Terminal 2: Frontend
```bash
cd /home/user/gaussianSplattingTest/frontend
npm start
```
✅ Frontend should start on http://localhost:3000

#### Terminal 3: Redis (if not running)
```bash
redis-server
```

### Step 7: Verify Everything is Running

#### Check Backend Health
```bash
curl http://localhost:3001/health
# Expected: {"status":"healthy"}
```

#### Check Frontend
Open http://localhost:3000 in browser

---

## Testing the Application

### 1. Upload and Reconstruction Test

#### Step 1: Prepare Test Images
- Use 10-30 photos of an object/room
- Images should have overlap (70%+)
- Consistent lighting
- Clear, sharp photos

#### Step 2: Upload Images
1. Navigate to http://localhost:3000
2. Click "Upload Images" or "New Capture"
3. Select your test images
4. Add metadata (name, description, location)
5. Click "Start Reconstruction"

#### Step 3: Monitor Processing
- Watch the WebSocket updates in real-time
- Check console logs for errors
- Reconstruction takes 10-60 minutes depending on:
  - Number of images
  - Image resolution
  - Hardware (CPU vs GPU)

#### Step 4: View Results
1. Once complete, navigate to viewer
2. Test 3D controls:
   - Rotate: Left mouse drag
   - Pan: Right mouse drag
   - Zoom: Mouse wheel
3. Check rendering quality

### 2. 3D Viewer Test

#### Test Points:
- [ ] Scene loads without errors
- [ ] Camera controls respond smoothly
- [ ] Gaussian splats render correctly
- [ ] No visual artifacts or glitches
- [ ] Frame rate is acceptable (30+ fps)

#### Manual Testing:
```bash
# Open browser console (F12)
# Navigate to viewer page
http://localhost:3000/viewer/<scene-id>

# Check for console errors
# Monitor performance
```

### 3. AR Experience Test

**Requirements**: WebXR-compatible device or browser

#### Desktop Testing (Simulation):
1. Use Chrome/Edge with WebXR emulation
2. Enable WebXR Device API in chrome://flags
3. Navigate to: http://localhost:3000/ar/<scene-id>

#### Mobile Testing:
1. Ensure phone and computer are on same network
2. Find computer's local IP: `ifconfig` or `ipconfig`
3. Update frontend `.env`:
   ```
   REACT_APP_API_URL=http://<your-ip>:3001
   ```
4. Rebuild frontend: `npm start`
5. Access on phone: http://<your-ip>:3000/ar/<scene-id>
6. Grant camera and motion permissions

#### AR Test Points:
- [ ] AR session starts
- [ ] Scene appears in real environment
- [ ] Tracking is stable
- [ ] Can place and move scene
- [ ] Hotspots are interactive

### 4. Scene Stitching Test

#### Test Scenario:
1. Create 2-3 separate scenes of adjacent areas
2. Use the stitch API:

```bash
curl -X POST http://localhost:3001/api/stitch \
  -H "Content-Type: application/json" \
  -d '{
    "sceneIds": ["scene1-id", "scene2-id"],
    "name": "Stitched Scene Test"
  }'
```

3. Monitor stitching progress
4. Verify merged scene in viewer

### 5. Hotspot Management Test

#### Create Hotspot:
```bash
curl -X POST http://localhost:3001/api/scene/<scene-id>/hotspots \
  -H "Content-Type: application/json" \
  -d '{
    "position": {"x": 0, "y": 1, "z": 2},
    "type": "info",
    "title": "Test Hotspot",
    "content": "This is a test"
  }'
```

#### View in Viewer:
1. Refresh viewer
2. Click hotspot icon
3. Verify information displays correctly

### 6. WebSocket Connection Test

#### Test Real-time Updates:
```bash
# In browser console
const ws = new WebSocket('ws://localhost:3002');
ws.onopen = () => console.log('Connected');
ws.onmessage = (msg) => console.log('Message:', msg.data);
ws.onerror = (err) => console.error('Error:', err);
```

Expected: Connection established, job updates received

---

## Running Tests

### Frontend Tests

```bash
cd /home/user/gaussianSplattingTest/frontend
npm test
```

**Interactive Test Mode**:
- Press `a` to run all tests
- Press `q` to quit
- Tests auto-reload on file changes

### Backend Tests

```bash
cd /home/user/gaussianSplattingTest/backend
npm test
```

### Pipeline Tests

```bash
cd /home/user/gaussianSplattingTest/pipeline
pytest
```

### Coverage Reports

```bash
# Frontend
cd frontend
npm test -- --coverage

# Backend
cd backend
npm test -- --coverage
```

### Integration Tests

For full end-to-end testing:

```bash
# Start all services first
# Then run integration tests

cd /home/user/gaussianSplattingTest
npm run test:integration
```

---

## Troubleshooting

### Common Issues

#### 1. Port Already in Use

**Error**: `EADDRINUSE: address already in use :::3000`

**Solution**:
```bash
# Find process using port
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill process
kill -9 <PID>
```

#### 2. Docker Container Won't Start

**Error**: Container exits immediately

**Solution**:
```bash
# Check logs
docker-compose logs <service-name>

# Rebuild images
docker-compose down
docker-compose build --no-cache
docker-compose up
```

#### 3. Database Connection Error

**Error**: `Connection refused` or `Authentication failed`

**Solution**:
```bash
# Check PostgreSQL is running
psql -U postgres -l

# Verify credentials in .env match database
# Reset database if needed
dropdb ar_heritage_explorer
createdb ar_heritage_explorer
npm run migrate
```

#### 4. Redis Connection Error

**Error**: `Redis connection refused`

**Solution**:
```bash
# Check Redis is running
redis-cli ping
# Expected: PONG

# If not running
redis-server
```

#### 5. MinIO Connection Error

**Error**: `S3 bucket not found` or `Access denied`

**Solution**:
```bash
# Verify MinIO is running
curl http://localhost:9000/minio/health/live

# Check bucket exists in console
# http://localhost:9001

# Recreate bucket if needed
```

#### 6. Frontend Not Loading

**Error**: Blank page or `Cannot GET /`

**Solution**:
```bash
# Clear cache and rebuild
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start

# Check browser console for errors (F12)
```

#### 7. 3D Scene Not Rendering

**Error**: Black screen or WebGL errors

**Solution**:
- Check browser WebGL support: https://get.webgl.org/
- Update graphics drivers
- Try different browser (Chrome/Edge recommended)
- Check console for errors
- Verify scene file exists in MinIO

#### 8. AR Mode Not Working

**Error**: `WebXR not supported` or camera access denied

**Solution**:
- Use HTTPS (required for WebXR)
- Grant camera/motion permissions
- Use supported browser (Chrome, Edge)
- Test on actual device (not simulator)

#### 9. Upload Fails

**Error**: `413 Payload Too Large` or timeout

**Solution**:
```bash
# Increase upload limits in backend .env
MAX_UPLOAD_SIZE=1000MB
PROCESSING_TIMEOUT=14400000

# Restart backend
```

#### 10. GPU Not Detected

**Error**: Training falls back to CPU

**Solution**:
```bash
# Check CUDA installation
nvidia-smi

# Verify PyTorch GPU support
python -c "import torch; print(torch.cuda.is_available())"

# Reinstall PyTorch with CUDA
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

### Performance Optimization

#### Slow Reconstruction
- Use GPU instead of CPU
- Reduce image resolution
- Decrease number of training iterations
- Increase available RAM

#### Slow 3D Viewer
- Reduce point cloud density
- Lower quality settings
- Use better GPU
- Close other applications

#### High Memory Usage
- Limit concurrent processing jobs
- Reduce image batch size
- Increase swap space
- Use pagination for large scenes

### Getting Help

If issues persist:

1. **Check Logs**:
   ```bash
   # Docker logs
   docker-compose logs -f

   # Backend logs
   tail -f backend/logs/app.log

   # Browser console (F12)
   ```

2. **Verify Configuration**:
   ```bash
   # Print current environment
   cd backend && node -e "console.log(process.env)"
   ```

3. **Test Components Individually**:
   - Test backend API: `curl http://localhost:3001/health`
   - Test WebSocket: Use browser console
   - Test database: `psql -U ar_user -d ar_heritage_explorer`
   - Test Redis: `redis-cli ping`

4. **Report Issues**:
   - Include error messages
   - Provide system information
   - Share relevant logs
   - Describe steps to reproduce

---

## Next Steps

After successful testing:

1. **Review Documentation**: Check `README.md` for detailed architecture
2. **Explore Codebase**: Familiarize yourself with component structure
3. **Run Tests**: Execute test suites to verify functionality
4. **Deploy to Production**: Follow deployment guide
5. **Contribute**: See `CONTRIBUTING.md` for contribution guidelines

---

## Quick Reference Commands

### Docker Setup
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild specific service
docker-compose build <service>
docker-compose up -d <service>
```

### Manual Development
```bash
# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm start

# Database migration
cd backend && npm run migrate

# Run tests
npm test
```

### Useful Commands
```bash
# Check service health
curl http://localhost:3001/health

# View database
psql -U ar_user -d ar_heritage_explorer

# Check Redis
redis-cli ping

# Monitor GPU usage
nvidia-smi -l 1

# View network info
ifconfig  # macOS/Linux
ipconfig  # Windows
```

---

## Support

For questions or issues:
- Check existing documentation
- Review troubleshooting section
- Check console/logs for errors
- Report bugs with detailed information

Happy testing! 🚀
