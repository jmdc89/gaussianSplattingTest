import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { GaussianViewer } from './components/viewer/GaussianViewer';
import { ARViewer } from './components/viewer/ARViewer';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/viewer/:sceneId" element={<ViewerPage />} />
          <Route path="/ar/:sceneId" element={<ARPage />} />
        </Routes>
      </div>
    </Router>
  );
}

function Home() {
  return (
    <div className="home">
      <h1>AR Heritage Explorer</h1>
      <p>Experience architectural and cultural spaces through Gaussian Splatting and AR</p>
      <div className="demo-links">
        <a href="/viewer/demo" className="btn">View Demo Scene</a>
        <a href="/ar/demo" className="btn btn-primary">AR Experience</a>
      </div>
    </div>
  );
}

function ViewerPage() {
  const splatUrl = '/demo/scene.splat'; // Demo scene URL

  return (
    <div className="viewer-page">
      <GaussianViewer
        splatUrl={splatUrl}
        onLoad={() => console.log('Scene loaded')}
        onError={(err) => console.error('Error loading scene:', err)}
      />
    </div>
  );
}

function ARPage() {
  const hotspots = [
    { title: 'Info Point 1', x: 0, y: 1, z: 0 },
    { title: 'Info Point 2', x: 2, y: 1, z: -2 }
  ];

  return (
    <div className="ar-page">
      <ARViewer
        splatUrl="/demo/scene.splat"
        hotspots={hotspots}
      />
    </div>
  );
}

export default App;
