import React, { useEffect, useRef, useState } from 'react';
import { GaussianSplattingViewer } from '../../utils/gaussianSplatting';
import './GaussianViewer.css';

export const GaussianViewer = ({ splatUrl, onLoad, onError }) => {
    const containerRef = useRef(null);
    const viewerRef = useRef(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!containerRef.current) return;

        const initViewer = async () => {
            try {
                setLoading(true);
                const viewer = new GaussianSplattingViewer(containerRef.current);
                await viewer.init();
                viewerRef.current = viewer;

                if (splatUrl) {
                    const success = await viewer.loadSplat(splatUrl);
                    if (success) {
                        onLoad?.();
                    } else {
                        throw new Error('Failed to load splat file');
                    }
                }
            } catch (err) {
                setError(err.message);
                onError?.(err);
            } finally {
                setLoading(false);
            }
        };

        initViewer();

        return () => {
            viewerRef.current?.dispose();
        };
    }, [splatUrl]);

    return (
        <div className="gaussian-viewer-container" style={{ width: '100%', height: '100%', position: 'relative' }}>
            <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
            {loading && (
                <div className="loading-overlay">
                    <div className="spinner">Loading 3D Scene...</div>
                </div>
            )}
            {error && (
                <div className="error-overlay">
                    <p>Error: {error}</p>
                </div>
            )}
        </div>
    );
};
