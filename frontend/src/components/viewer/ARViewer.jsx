import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { WebXRManager, ARContentManager } from '../../utils/webxr';
import { GaussianSplattingViewer } from '../../utils/gaussianSplatting';
import './ARViewer.css';

export const ARViewer = ({ splatUrl, hotspots = [] }) => {
    const containerRef = useRef(null);
    const [isARActive, setIsARActive] = useState(false);
    const [arSupported, setARSupported] = useState(false);
    const webXRRef = useRef(null);
    const viewerRef = useRef(null);
    const contentManagerRef = useRef(null);

    useEffect(() => {
        checkARSupport();
    }, []);

    const checkARSupport = async () => {
        try {
            if (navigator.xr) {
                const supported = await navigator.xr.isSessionSupported('immersive-ar');
                setARSupported(supported);
            }
        } catch (error) {
            console.error('Error checking AR support:', error);
        }
    };

    const startAR = async () => {
        try {
            // Initialize viewer if not already done
            if (!viewerRef.current) {
                viewerRef.current = new GaussianSplattingViewer(containerRef.current);
                await viewerRef.current.init();

                if (splatUrl) {
                    await viewerRef.current.loadSplat(splatUrl);
                }
            }

            // Initialize content manager
            contentManagerRef.current = new ARContentManager(
                viewerRef.current.viewer.scene
            );

            // Start WebXR session
            webXRRef.current = new WebXRManager(
                viewerRef.current.viewer.renderer,
                viewerRef.current.viewer.scene,
                viewerRef.current.viewer.camera
            );

            webXRRef.current.onPlaceObject = (position, quaternion) => {
                placeMarker(position, quaternion);
            };

            await webXRRef.current.startARSession();
            setIsARActive(true);

            // Load hotspots into scene
            loadHotspots();
        } catch (error) {
            console.error('Failed to start AR:', error);
            alert(`AR Error: ${error.message}`);
        }
    };

    const stopAR = async () => {
        if (webXRRef.current) {
            await webXRRef.current.endSession();
            setIsARActive(false);
        }
    };

    const placeMarker = (position, quaternion) => {
        console.log('Placing object at:', position);

        if (contentManagerRef.current) {
            contentManagerRef.current.addMarker(position, quaternion);
        }
    };

    const loadHotspots = () => {
        if (!contentManagerRef.current) return;

        hotspots.forEach(hotspot => {
            contentManagerRef.current.addHotspot(hotspot);
        });
    };

    return (
        <div className="ar-viewer-container">
            <div ref={containerRef} style={{ width: '100vw', height: '100vh' }} />

            {!isARActive && arSupported && (
                <button
                    className="ar-button"
                    onClick={startAR}
                >
                    Start AR Experience
                </button>
            )}

            {isARActive && (
                <button
                    className="exit-ar-button"
                    onClick={stopAR}
                >
                    Exit AR
                </button>
            )}

            {!arSupported && (
                <div className="ar-not-supported">
                    AR is not supported on this device
                </div>
            )}
        </div>
    );
};
