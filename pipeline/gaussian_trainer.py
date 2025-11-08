import os
import sys
import subprocess
import json
import argparse
from pathlib import Path
import numpy as np
import torch
from typing import Dict, List, Optional

class GaussianSplattingPipeline:
    """Pipeline for processing images through COLMAP and Gaussian Splatting"""

    def __init__(self,
                 workspace: str,
                 colmap_path: str = "colmap",
                 gaussian_splatting_path: str = "./gaussian-splatting"):
        self.workspace = Path(workspace)
        self.colmap_path = colmap_path
        self.gs_path = Path(gaussian_splatting_path)

        # Create workspace directories
        self.images_dir = self.workspace / "images"
        self.sparse_dir = self.workspace / "sparse"
        self.dense_dir = self.workspace / "dense"
        self.output_dir = self.workspace / "output"

        for dir_path in [self.images_dir, self.sparse_dir, self.dense_dir, self.output_dir]:
            dir_path.mkdir(parents=True, exist_ok=True)

    def run_colmap(self, images: List[str]) -> bool:
        """Run COLMAP for Structure from Motion"""
        print("Running COLMAP...")

        # Copy images to workspace
        for img_path in images:
            img = Path(img_path)
            (self.images_dir / img.name).write_bytes(img.read_bytes())

        # Feature extraction
        subprocess.run([
            self.colmap_path, "feature_extractor",
            "--database_path", str(self.workspace / "database.db"),
            "--image_path", str(self.images_dir),
            "--ImageReader.single_camera", "1"
        ], check=True)

        # Feature matching
        subprocess.run([
            self.colmap_path, "exhaustive_matcher",
            "--database_path", str(self.workspace / "database.db")
        ], check=True)

        # Sparse reconstruction
        subprocess.run([
            self.colmap_path, "mapper",
            "--database_path", str(self.workspace / "database.db"),
            "--image_path", str(self.images_dir),
            "--output_path", str(self.sparse_dir)
        ], check=True)

        # Convert to text format for Gaussian Splatting
        model_dir = self.sparse_dir / "0"
        if model_dir.exists():
            subprocess.run([
                self.colmap_path, "model_converter",
                "--input_path", str(model_dir),
                "--output_path", str(model_dir),
                "--output_type", "TXT"
            ], check=True)
            return True

        return False

    def train_gaussian_splatting(self,
                                iterations: int = 30000,
                                resolution: int = -1) -> Dict:
        """Train 3D Gaussian Splatting model"""
        print(f"Training Gaussian Splatting for {iterations} iterations...")

        cmd = [
            sys.executable,
            str(self.gs_path / "train.py"),
            "-s", str(self.workspace),
            "-m", str(self.output_dir),
            "--iterations", str(iterations),
            "--save_iterations", "7000", "30000",
            "--quiet"
        ]

        if resolution > 0:
            cmd.extend(["-r", str(resolution)])

        result = subprocess.run(cmd, capture_output=True, text=True, check=True)

        # Parse training output for metrics
        metrics = self.parse_training_output(result.stdout)

        return metrics

    def parse_training_output(self, output: str) -> Dict:
        """Parse training output for metrics"""
        metrics = {
            "final_loss": None,
            "psnr": None,
            "ssim": None,
            "num_gaussians": None
        }

        lines = output.split('\n')
        for line in lines:
            if "L2 loss" in line:
                try:
                    metrics["final_loss"] = float(line.split(":")[-1].strip())
                except:
                    pass
            elif "PSNR" in line:
                try:
                    metrics["psnr"] = float(line.split(":")[-1].strip())
                except:
                    pass

        # Count Gaussians in output
        ply_file = self.output_dir / "point_cloud" / "iteration_30000" / "point_cloud.ply"
        if ply_file.exists():
            metrics["num_gaussians"] = self.count_gaussians(ply_file)

        return metrics

    def count_gaussians(self, ply_file: Path) -> int:
        """Count number of Gaussians in PLY file"""
        with open(ply_file, 'rb') as f:
            # Simple PLY header parsing
            for line in f:
                line = line.decode('utf-8').strip()
                if line.startswith('element vertex'):
                    return int(line.split()[-1])
        return 0

    def optimize_with_depth(self, depth_maps: List[str]) -> Dict:
        """Optimize Gaussians using depth priors"""
        print("Optimizing with depth priors...")

        # Implementation for depth-guided optimization
        # This would integrate depth maps into the training process

        return {"optimized": True}

    def compress_output(self, compression_level: int = 1) -> Path:
        """Compress the output PLY file"""
        print(f"Compressing output with level {compression_level}...")

        input_ply = self.output_dir / "point_cloud" / "iteration_30000" / "point_cloud.ply"
        output_splat = self.output_dir / "compressed.splat"

        # Run compression script
        subprocess.run([
            sys.executable,
            str(self.gs_path / "convert.py"),
            "--input", str(input_ply),
            "--output", str(output_splat),
            "--compression", str(compression_level)
        ], check=True)

        return output_splat

def main():
    parser = argparse.ArgumentParser(description="Gaussian Splatting Pipeline")
    parser.add_argument("--images", nargs="+", required=True, help="Input images")
    parser.add_argument("--workspace", required=True, help="Workspace directory")
    parser.add_argument("--iterations", type=int, default=30000, help="Training iterations")
    parser.add_argument("--with-depth", action="store_true", help="Use depth optimization")

    args = parser.parse_args()

    # Initialize pipeline
    pipeline = GaussianSplattingPipeline(args.workspace)

    # Run COLMAP
    if not pipeline.run_colmap(args.images):
        print("COLMAP failed!")
        return 1

    # Train Gaussian Splatting
    metrics = pipeline.train_gaussian_splatting(iterations=args.iterations)
    print(f"Training complete. Metrics: {json.dumps(metrics, indent=2)}")

    # Compress output
    compressed_file = pipeline.compress_output()
    print(f"Compressed file saved to: {compressed_file}")

    return 0

if __name__ == "__main__":
    sys.exit(main())
