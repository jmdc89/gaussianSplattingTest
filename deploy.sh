#!/bin/bash

# AR Heritage Explorer Deployment Script

set -e

echo "🚀 Starting AR Heritage Explorer Deployment..."

# Check prerequisites
echo "Checking prerequisites..."
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed. Aborting." >&2; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "Docker Compose is required but not installed. Aborting." >&2; exit 1; }

# Check for NVIDIA Docker runtime (optional)
if docker info 2>/dev/null | grep -q nvidia; then
    echo "✓ NVIDIA Docker runtime detected"
    export COMPOSE_FILE="docker-compose.yml"
else
    echo "⚠ NVIDIA Docker runtime not found. GPU acceleration will be disabled."
    export COMPOSE_FILE="docker-compose.yml"
fi

# Environment setup
echo "Setting up environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Created .env file. Please configure it with your settings."
fi

# Create necessary directories
echo "Creating directories..."
mkdir -p uploads outputs workspaces models ssl

# Create .gitkeep files
touch uploads/.gitkeep outputs/.gitkeep workspaces/.gitkeep models/.gitkeep ssl/.gitkeep

# Build containers
echo "Building Docker containers..."
docker-compose build

# Start services
echo "Starting services..."
docker-compose up -d

# Wait for services to be ready
echo "Waiting for services to be ready..."
sleep 10

# Health check
echo "Performing health check..."
curl -f http://localhost:3001/health || { echo "Backend health check failed"; exit 1; }
curl -f http://localhost:3000 || { echo "Frontend health check failed"; exit 1; }

echo "✅ Deployment complete!"
echo ""
echo "Services running:"
echo "  - Frontend: http://localhost:3000"
echo "  - Backend API: http://localhost:3001"
echo "  - WebSocket: ws://localhost:3002"
echo "  - MinIO Console: http://localhost:9001"
echo ""
echo "Default credentials:"
echo "  - MinIO: minioadmin/minioadmin"
echo "  - PostgreSQL: postgres/password"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop: docker-compose down"
