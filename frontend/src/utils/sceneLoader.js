import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export class SceneManager {
    constructor() {
        this.api = axios.create({
            baseURL: API_BASE_URL,
            timeout: 30000,
        });
    }

    async uploadImages(images, sessionId) {
        const formData = new FormData();

        images.forEach((image, index) => {
            formData.append('images', image);
        });

        if (sessionId) {
            formData.append('sessionId', sessionId);
        }

        try {
            const response = await this.api.post('/api/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    console.log(`Upload progress: ${percentCompleted}%`);
                },
            });

            return response.data;
        } catch (error) {
            console.error('Error uploading images:', error);
            throw error;
        }
    }

    async getJobStatus(jobId) {
        try {
            const response = await this.api.get(`/api/job/${jobId}`);
            return response.data.job;
        } catch (error) {
            console.error('Error fetching job status:', error);
            throw error;
        }
    }

    async getScene(sceneId) {
        try {
            const response = await this.api.get(`/api/scene/${sceneId}`);
            return response.data.scene;
        } catch (error) {
            console.error('Error fetching scene:', error);
            throw error;
        }
    }

    async getHotspots(sceneId) {
        try {
            const response = await this.api.get(`/api/scene/${sceneId}/hotspots`);
            return response.data.hotspots;
        } catch (error) {
            console.error('Error fetching hotspots:', error);
            throw error;
        }
    }

    async addHotspot(sceneId, hotspot) {
        try {
            const response = await this.api.post(
                `/api/scene/${sceneId}/hotspots`,
                hotspot
            );
            return response.data.hotspot;
        } catch (error) {
            console.error('Error adding hotspot:', error);
            throw error;
        }
    }

    async stitchScenes(scenes, sessionId) {
        try {
            const response = await this.api.post('/api/stitch', {
                scenes,
                sessionId,
            });
            return response.data;
        } catch (error) {
            console.error('Error stitching scenes:', error);
            throw error;
        }
    }

    connectWebSocket(onMessage) {
        const wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:3002';
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('WebSocket connected');
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onMessage(data);
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
        };

        return ws;
    }
}
