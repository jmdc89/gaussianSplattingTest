import * as THREE from 'three';

export class WebXRManager {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.session = null;
        this.referenceSpace = null;
        this.hitTestSource = null;
        this.hitTestResults = [];
        this.reticle = null;
        this.controller = null;
        this.onPlaceObject = null;
    }

    async checkXRSupport() {
        if (!navigator.xr) {
            throw new Error('WebXR not supported');
        }

        const isSupported = await navigator.xr.isSessionSupported('immersive-ar');
        if (!isSupported) {
            throw new Error('AR not supported on this device');
        }

        return true;
    }

    async startARSession() {
        await this.checkXRSupport();

        // Request AR session with hit-test feature
        this.session = await navigator.xr.requestSession('immersive-ar', {
            requiredFeatures: ['hit-test'],
            optionalFeatures: ['dom-overlay', 'anchors'],
        });

        // Configure renderer for XR
        this.renderer.xr.enabled = true;
        await this.renderer.xr.setSession(this.session);

        // Create reference space
        this.referenceSpace = await this.session.requestReferenceSpace('local');

        // Setup hit testing
        const viewerSpace = await this.session.requestReferenceSpace('viewer');
        this.hitTestSource = await this.session.requestHitTestSource({
            space: viewerSpace,
            offsetRay: new XRRay()
        });

        // Create reticle for visualization
        this.createReticle();

        // Setup controller
        this.setupController();

        // Start render loop
        this.session.requestAnimationFrame(this.onXRFrame.bind(this));

        return this.session;
    }

    createReticle() {
        const geometry = new THREE.RingGeometry(0.15, 0.2, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.5
        });
        this.reticle = new THREE.Mesh(geometry, material);
        this.reticle.rotation.x = -Math.PI / 2;
        this.reticle.visible = false;
        this.scene.add(this.reticle);
    }

    setupController() {
        this.controller = this.renderer.xr.getController(0);
        this.controller.addEventListener('select', this.onSelect.bind(this));
        this.scene.add(this.controller);
    }

    onSelect(event) {
        if (this.reticle.visible && this.onPlaceObject) {
            const position = this.reticle.position.clone();
            const quaternion = this.reticle.quaternion.clone();
            this.onPlaceObject(position, quaternion);
        }
    }

    onXRFrame(time, frame) {
        this.session.requestAnimationFrame(this.onXRFrame.bind(this));

        const pose = frame.getViewerPose(this.referenceSpace);

        if (pose && this.hitTestSource) {
            const hitTestResults = frame.getHitTestResults(this.hitTestSource);

            if (hitTestResults.length > 0) {
                const hit = hitTestResults[0];
                const hitPose = hit.getPose(this.referenceSpace);

                if (hitPose && this.reticle) {
                    this.reticle.visible = true;
                    this.reticle.position.set(
                        hitPose.transform.position.x,
                        hitPose.transform.position.y,
                        hitPose.transform.position.z
                    );
                    this.reticle.updateMatrixWorld(true);
                }
            } else {
                if (this.reticle) {
                    this.reticle.visible = false;
                }
            }
        }

        this.renderer.render(this.scene, this.camera);
    }

    async endSession() {
        if (this.session) {
            await this.session.end();
            this.session = null;
            this.hitTestSource = null;
            this.renderer.xr.enabled = false;
        }
    }
}

export class ARContentManager {
    constructor(scene) {
        this.scene = scene;
        this.hotspots = [];
        this.markers = [];
    }

    createHotspotSprite(hotspot) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const context = canvas.getContext('2d');

        // Draw background
        context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        context.fillRect(0, 0, 256, 128);

        // Draw text
        context.fillStyle = 'white';
        context.font = '24px Arial';
        context.fillText(hotspot.title, 10, 64);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(material);
        sprite.position.set(hotspot.x, hotspot.y, hotspot.z);
        sprite.scale.set(2, 1, 1);
        sprite.userData = hotspot;

        return sprite;
    }

    addHotspot(hotspot) {
        const sprite = this.createHotspotSprite(hotspot);
        this.scene.add(sprite);
        this.hotspots.push(sprite);
        return sprite;
    }

    addMarker(position, quaternion) {
        const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const material = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const marker = new THREE.Mesh(geometry, material);
        marker.position.copy(position);
        marker.quaternion.copy(quaternion);

        this.scene.add(marker);
        this.markers.push(marker);
        return marker;
    }

    removeAllHotspots() {
        this.hotspots.forEach(hotspot => {
            this.scene.remove(hotspot);
        });
        this.hotspots = [];
    }

    removeAllMarkers() {
        this.markers.forEach(marker => {
            this.scene.remove(marker);
        });
        this.markers = [];
    }

    clear() {
        this.removeAllHotspots();
        this.removeAllMarkers();
    }
}
