import React, { useState } from 'react';
import './SceneControls.css';

export const SceneControls = ({ onReset, onToggleInfo, onChangeQuality }) => {
    const [showInfo, setShowInfo] = useState(false);
    const [quality, setQuality] = useState('high');

    const handleToggleInfo = () => {
        setShowInfo(!showInfo);
        onToggleInfo?.(!showInfo);
    };

    const handleQualityChange = (newQuality) => {
        setQuality(newQuality);
        onChangeQuality?.(newQuality);
    };

    return (
        <div className="scene-controls">
            <button className="control-btn" onClick={onReset} title="Reset Camera">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 3v2a5 5 0 015 5h2a7 7 0 00-7-7zM5 10a5 5 0 015-5V3a7 7 0 00-7 7h2z"/>
                </svg>
            </button>

            <button className="control-btn" onClick={handleToggleInfo} title="Toggle Info">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <circle cx="10" cy="10" r="8"/>
                    <text x="10" y="14" textAnchor="middle" fill="white" fontSize="12">i</text>
                </svg>
            </button>

            <div className="quality-selector">
                <button
                    className={`quality-btn ${quality === 'low' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('low')}
                >
                    Low
                </button>
                <button
                    className={`quality-btn ${quality === 'medium' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('medium')}
                >
                    Med
                </button>
                <button
                    className={`quality-btn ${quality === 'high' ? 'active' : ''}`}
                    onClick={() => handleQualityChange('high')}
                >
                    High
                </button>
            </div>
        </div>
    );
};
