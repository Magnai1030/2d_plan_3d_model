'use client';
import { useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useEditorStore } from '@/store/editorStore';
import { useAppStore } from '@/store/appStore';
import { buildScene, setupLights } from '@/lib/threeBuilder';
import { ScaleCalibration } from '@/types';

export interface ThreeViewerHandle {
  setTopView: () => void;
  setPerspectiveView: () => void;
  getExportRoot: () => THREE.Group | null;
}

interface Props {
  showCeiling: boolean;
}

const DEFAULT_CALIBRATION: ScaleCalibration = { pixelDistance: 100, realWorldMeters: 1, ratio: 0.01 };

export const ThreeViewer = forwardRef<ThreeViewerHandle, Props>(({ showCeiling }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number>(0);

  const { walls, furniture, wallHeight, showFurniture, showFloor } = useEditorStore();
  const { calibration } = useAppStore();

  useImperativeHandle(ref, () => ({
    setTopView: () => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      cam.position.set(0, 20, 0);
      ctrl.target.set(0, 0, 0);
      cam.up.set(0, 0, -1);
      ctrl.update();
    },
    setPerspectiveView: () => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      cam.position.set(10, 8, 10);
      ctrl.target.set(0, 1, 0);
      cam.up.set(0, 1, 0);
      ctrl.update();
    },
    getExportRoot: () => rootGroupRef.current,
  }));

  // Init Three.js
  useEffect(() => {
    const container = containerRef.current;
    if (!container || rendererRef.current) return;

    const w = container.clientWidth;
    const h = container.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x111827);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    setupLights(scene);

    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 500);
    camera.position.set(10, 8, 10);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 1, 0);
    controlsRef.current = controls;

    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w2 = container.clientWidth;
      const h2 = container.clientHeight;
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
      renderer.setSize(w2, h2);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Rebuild scene whenever data changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove old root
    if (rootGroupRef.current) {
      scene.remove(rootGroupRef.current);
      rootGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    const cal = calibration ?? DEFAULT_CALIBRATION;
    const root = buildScene(walls, furniture, cal, wallHeight, showFurniture, showFloor);
    scene.add(root);
    rootGroupRef.current = root;

    // Add ceiling if enabled
    if (showCeiling && walls.length > 0) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const w of walls) {
        minX = Math.min(minX, w.x1, w.x2);
        minY = Math.min(minY, w.y1, w.y2);
        maxX = Math.max(maxX, w.x1, w.x2);
        maxY = Math.max(maxY, w.y1, w.y2);
      }
      const floorW = (maxX - minX) * cal.ratio;
      const floorD = (maxY - minY) * cal.ratio;
      const ceilGeo = new THREE.PlaneGeometry(floorW, floorD);
      const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, side: THREE.BackSide });
      const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
      ceiling.rotation.x = -Math.PI / 2;
      ceiling.position.y = wallHeight;
      root.add(ceiling);
    }
  }, [walls, furniture, calibration, wallHeight, showFurniture, showFloor, showCeiling]);

  return <div ref={containerRef} className="flex-1 w-full h-full" />;
});
ThreeViewer.displayName = 'ThreeViewer';
