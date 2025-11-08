# AR Heritage Explorer

A web-based platform for capturing, reconstructing, and experiencing architectural/cultural spaces through Gaussian Splatting and AR visualization.

## Overview

AR Heritage Explorer enables users to:
- Upload images of architectural/cultural spaces
- Automatically reconstruct 3D scenes using Gaussian Splatting
- View and interact with 3D scenes in a web browser
- Experience scenes in Augmented Reality (AR) on compatible devices
- Stitch multiple scenes together for larger environments
- Add interactive hotspots and annotations

## Core Technologies

- **3D Reconstruction**: 3D Gaussian Splatting with COLMAP
- **Web Rendering**: Three.js + GaussianSplats3D
- **AR**: WebXR Device API
- **Backend**: Node.js/Express
- **Processing Pipeline**: Python
- **Database**: PostgreSQL
- **Cache**: Redis
- **Storage**: MinIO/S3

## Project Structure

```
ar-heritage-explorer/
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── utils/        # Utility functions
│   │   └── workers/      # Web workers
│   └── public/           # Static assets
├── backend/              # Node.js backend
│   ├── api/             # API routes and controllers
│   ├── processing/      # Processing queue
│   └── database/        # Database utilities
├── pipeline/            # Python processing pipeline
│   ├── gaussian_trainer.py    # Main training script
│   ├── scene_stitcher.py      # Scene stitching
│   └── requirements.txt       # Python dependencies
├── docker/              # Docker configuration
│   ├── Dockerfile.frontend
│   ├── Dockerfile.backend
│   └── Dockerfile.pipeline
├── docker-compose.yml   # Docker Compose configuration
├── deploy.sh           # Deployment script
└── README.md           # This file
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development)
- Python 3.10+ (for local development)
- NVIDIA GPU with CUDA support (optional, for GPU acceleration)

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd ar-heritage-explorer
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Deploy with Docker:**
```bash
chmod +x deploy.sh
./deploy.sh
```

The deployment script will:
- Check prerequisites
- Create necessary directories
- Build Docker containers
- Start all services
- Perform health checks

### Manual Setup (Development)

**Frontend:**
```bash
cd frontend
npm install
npm start
```

**Backend:**
```bash
cd backend
npm install
npm start
```

**Python Pipeline:**
```bash
cd pipeline
pip install -r requirements.txt
python gaussian_trainer.py --help
```

## Services

After deployment, the following services will be available:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **WebSocket**: ws://localhost:3002
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379
- **MinIO Console**: http://localhost:9001

### Default Credentials

- **MinIO**: minioadmin/minioadmin
- **PostgreSQL**: postgres/password

## Usage

### 1. Upload Images

Upload images of the space you want to reconstruct:

```bash
curl -X POST http://localhost:3001/api/upload \
  -F "images=@image1.jpg" \
  -F "images=@image2.jpg" \
  -F "images=@image3.jpg" \
  -F "sessionId=my-session"
```

Response:
```json
{
  "success": true,
  "sessionId": "my-session",
  "jobId": "uuid-here",
  "message": "Uploaded 3 images"
}
```

### 2. Monitor Processing

Check the status of your reconstruction job:

```bash
curl http://localhost:3001/api/job/{jobId}
```

Or connect via WebSocket for real-time updates:

```javascript
const ws = new WebSocket('ws://localhost:3002');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(`Progress: ${data.progress}%`);
};
```

### 3. View Scene

Once processing is complete, view your scene:

```
http://localhost:3000/viewer/{sceneId}
```

### 4. AR Experience

Experience your scene in AR (requires WebXR-compatible device):

```
http://localhost:3000/ar/{sceneId}
```

### 5. Stitch Scenes

Combine multiple scenes into a larger environment:

```bash
curl -X POST http://localhost:3001/api/stitch \
  -H "Content-Type: application/json" \
  -d '{
    "scenes": ["scene1.splat", "scene2.splat"],
    "sessionId": "merge-session"
  }'
```

## API Reference

### Upload Endpoint

**POST** `/api/upload`

Upload images for 3D reconstruction.

**Body:**
- `images`: Array of image files (multipart/form-data)
- `sessionId`: Optional session identifier

**Response:**
```json
{
  "success": true,
  "sessionId": "string",
  "jobId": "string",
  "message": "string"
}
```

### Job Status Endpoint

**GET** `/api/job/:jobId`

Get the status of a processing job.

**Response:**
```json
{
  "success": true,
  "job": {
    "id": "string",
    "type": "string",
    "status": "queued|processing|completed|failed",
    "progress": 0-100,
    "output": "string"
  }
}
```

### Scene Endpoint

**GET** `/api/scene/:sceneId`

Get scene metadata.

**Response:**
```json
{
  "success": true,
  "scene": {
    "id": "string",
    "name": "string",
    "description": "string",
    "file_path": "string",
    "metadata": {}
  }
}
```

### Hotspots Endpoints

**GET** `/api/scene/:sceneId/hotspots`

Get all hotspots for a scene.

**POST** `/api/scene/:sceneId/hotspots`

Add a new hotspot to a scene.

**Body:**
```json
{
  "title": "string",
  "description": "string",
  "position": {"x": 0, "y": 0, "z": 0},
  "type": "info|audio|video",
  "metadata": {}
}
```

## Development

### Frontend Development

The frontend uses React with Three.js for 3D rendering:

```bash
cd frontend
npm start
```

Key components:
- `GaussianViewer.jsx`: Main 3D viewer component
- `ARViewer.jsx`: AR experience component
- `utils/gaussianSplatting.js`: Gaussian Splatting utilities
- `utils/webxr.js`: WebXR utilities

### Backend Development

The backend uses Express with PostgreSQL and Redis:

```bash
cd backend
npm run dev
```

Key files:
- `api/server.js`: Main server file
- `api/routes/`: API routes
- `processing/`: Job processing queue

### Pipeline Development

The processing pipeline uses Python with PyTorch:

```bash
cd pipeline
python gaussian_trainer.py --images img1.jpg img2.jpg --workspace ./work
```

Key files:
- `gaussian_trainer.py`: Main training pipeline
- `scene_stitcher.py`: Scene stitching utilities

## Architecture

### Processing Pipeline

1. **Image Upload**: Users upload images via the web interface
2. **COLMAP Processing**: Structure from Motion to extract camera poses
3. **Gaussian Training**: Train 3D Gaussian Splatting model
4. **Compression**: Compress output for web delivery
5. **Storage**: Save to S3/MinIO for serving

### Real-time Updates

The system uses WebSocket for real-time progress updates:

```
Client <--WebSocket--> Backend <--Redis--> Processing Queue
```

### Data Flow

```
Images → Upload → Processing Queue → COLMAP → Training → Compression → Output
                         ↓
                    Redis (status)
                         ↓
                   WebSocket (updates)
                         ↓
                      Frontend
```

## Performance Optimization

### GPU Acceleration

Enable GPU acceleration for faster processing:

```bash
# Check NVIDIA Docker runtime
docker info | grep nvidia

# Set CUDA device
export CUDA_VISIBLE_DEVICES=0
```

### Scaling

Scale services horizontally:

```bash
docker-compose up -d --scale pipeline=3
```

### Caching

- Redis for job queue and temporary data
- Browser cache for repeated scene loads
- CDN for static splat files

## Troubleshooting

### Common Issues

**1. CUDA out of memory:**
```bash
# Reduce batch size or image resolution
python gaussian_trainer.py --images img*.jpg --workspace ./work --resolution 2
```

**2. WebXR not working:**
- Ensure HTTPS is enabled
- Check browser compatibility (Chrome/Edge recommended)
- Verify device AR support

**3. Slow reconstruction:**
- Enable GPU acceleration
- Reduce number of iterations
- Lower image resolution

**4. Docker build fails:**
```bash
# Clean Docker cache
docker system prune -a
docker-compose build --no-cache
```

### Logs

View service logs:

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f pipeline
```

## Testing

### Run Tests

**Frontend:**
```bash
cd frontend
npm test
```

**Backend:**
```bash
cd backend
npm test
```

**Pipeline:**
```bash
cd pipeline
pytest
```

## Deployment

### Production Deployment

1. **Configure environment:**
```bash
cp .env.example .env
# Set production values
```

2. **Enable HTTPS:**
- Place SSL certificates in `./ssl/`
- Update `nginx.conf` to enable HTTPS

3. **Deploy:**
```bash
./deploy.sh
```

4. **Monitor:**
```bash
docker-compose logs -f
```

### Cloud Deployment

The application can be deployed to:
- AWS (EC2 + ECS + S3)
- Google Cloud (GCE + GKE + Cloud Storage)
- Azure (VMs + AKS + Blob Storage)

Required resources:
- GPU instance for processing pipeline
- Storage for scenes and outputs
- Database (PostgreSQL)
- Cache (Redis)

## Contributing

Contributions are welcome! Please read CONTRIBUTING.md for details.

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- [INRIA](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) for Gaussian Splatting
- [Three.js](https://threejs.org/) for WebGL support
- [GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) for web rendering
- [COLMAP](https://colmap.github.io/) for Structure from Motion
- [WebXR Working Group](https://www.w3.org/TR/webxr/) for AR standards

## Support

For issues and questions:
- GitHub Issues: [repository-url]/issues
- Documentation: [docs-url]
- Email: support@example.com

## Roadmap

- [ ] Mobile app (iOS/Android)
- [ ] Real-time collaborative editing
- [ ] Cloud processing service
- [ ] Advanced AR features (anchors, occlusion)
- [ ] Multi-user AR experiences
- [ ] Integration with 360° cameras
- [ ] Automated quality assessment
- [ ] Export to other formats (USD, glTF)
