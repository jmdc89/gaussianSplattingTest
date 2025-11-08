import * as THREE from 'three';
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';

export class GaussianSplattingViewer {
    constructor(containerElement, options = {}) {
        this.container = containerElement;
        this.options = {
            cameraUp: [0, -1, -0.54],
            initialCameraPosition: [-3, -3, 4.5],
            initialCameraLookAt: [0, 0, 0],
            sphericalHarmonicsDegree: 2,
            splatAlphaRemovalThreshold: 5,
            ...options
        };
        this.viewer = null;
        this.scene = null;
        this.isLoading = false;
    }

    async init() {
        this.viewer = new GaussianSplats3D.Viewer({
            selfDrivenMode: false,
            useBuiltInControls: true,
            ignoreDevicePixelRatio: false,
            gpuAcceleratedSort: true,
            ...this.options
        });

        this.viewer.init();
        this.container.appendChild(this.viewer.renderer.domElement);

        // Setup resize handler
        this.handleResize = this.handleResize.bind(this);
        window.addEventListener('resize', this.handleResize);
        return this;
    }

    async loadSplat(url, options = {}) {
        this.isLoading = true;
        try {
            await this.viewer.addSplatScene(url, {
                showLoadingUI: true,
                progressiveLoad: true,
                ...options
            });
            this.isLoading = false;
            this.viewer.start();
            return true;
        } catch (error) {
            console.error('Failed to load splat:', error);
            this.isLoading = false;
            return false;
        }
    }

    handleResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.viewer.renderer.setSize(width, height);
        this.viewer.camera.aspect = width / height;
        this.viewer.camera.updateProjectionMatrix();
    }

    dispose() {
        if (this.viewer) {
            this.viewer.dispose();
        }
        window.removeEventListener('resize', this.handleResize);
    }
}

export class SceneLoader {
    static async loadFromURL(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch scene: ${response.statusText}`);
            }
            return await response.arrayBuffer();
        } catch (error) {
            console.error('Error loading scene:', error);
            throw error;
        }
    }

    static async loadMetadata(sceneId) {
        try {
            const response = await fetch(`/api/scene/${sceneId}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch metadata: ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Error loading metadata:', error);
            throw error;
        }
    }
}
