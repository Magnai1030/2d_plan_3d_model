import * as THREE from 'three';
import { WallLine, FurnitureItem, ScaleCalibration, WallType, FurnitureType } from '@/types';
import { pixelsToMeters } from './scaleUtils';

const WALL_MATERIALS: Record<WallType, THREE.MeshStandardMaterial> = {
  exterior: new THREE.MeshStandardMaterial({ color: 0xb0b0b0, roughness: 0.8 }),
  interior: new THREE.MeshStandardMaterial({ color: 0xd0d0d0, roughness: 0.8 }),
  window: new THREE.MeshStandardMaterial({
    color: 0xaed6f1,
    transparent: true,
    opacity: 0.4,
    roughness: 0.1,
  }),
  door: new THREE.MeshStandardMaterial({ color: 0x8b6347, roughness: 0.9 }),
};

const FURNITURE_COLORS: Record<FurnitureType, number> = {
  'bed-single': 0x7b9fd4,
  'bed-double': 0x7b9fd4,
  sofa: 0xa0896b,
  'dining-table': 0xc8a97a,
  chair: 0xb08060,
  desk: 0xd4b896,
  wardrobe: 0x8b7355,
  bathtub: 0xb8d4e8,
  toilet: 0xe8e8e8,
  'kitchen-counter': 0xc8c8c8,
};

export function buildScene(
  walls: WallLine[],
  furniture: FurnitureItem[],
  calibration: ScaleCalibration,
  wallHeightM: number,
  showFurniture: boolean,
  showFloor: boolean
): THREE.Group {
  const root = new THREE.Group();

  // Compute bounding box in pixel space
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of walls) {
    minX = Math.min(minX, w.x1, w.x2);
    minY = Math.min(minY, w.y1, w.y2);
    maxX = Math.max(maxX, w.x1, w.x2);
    maxY = Math.max(maxY, w.y1, w.y2);
  }
  if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 100; maxY = 100; }

  const centerXpx = (minX + maxX) / 2;
  const centerYpx = (minY + maxY) / 2;

  function pxToM(px: number) { return pixelsToMeters(px, calibration); }
  function toScene(xPx: number, yPx: number): [number, number] {
    return [pxToM(xPx - centerXpx), -pxToM(yPx - centerYpx)];
  }

  // Walls
  for (const wall of walls) {
    const dx = wall.x2 - wall.x1;
    const dy = wall.y2 - wall.y1;
    const lengthPx = Math.sqrt(dx * dx + dy * dy);
    const lengthM = pxToM(lengthPx);
    if (lengthM < 0.01) continue;

    const thicknessM = wall.type === 'door' ? wall.thickness * 0.5 : wall.thickness;

    const geo = new THREE.BoxGeometry(lengthM, wallHeightM, thicknessM);
    const mat = WALL_MATERIALS[wall.type].clone();
    const mesh = new THREE.Mesh(geo, mat);

    const [cx, cz] = toScene((wall.x1 + wall.x2) / 2, (wall.y1 + wall.y2) / 2);
    mesh.position.set(cx, wallHeightM / 2, cz);
    mesh.rotation.y = -Math.atan2(dy, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Floor
  if (showFloor && walls.length > 0) {
    const floorW = pxToM(maxX - minX);
    const floorD = pxToM(maxY - minY);
    const floorGeo = new THREE.PlaneGeometry(floorW, floorD);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xe8d5b0, roughness: 0.9 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    root.add(floor);
  }

  // Furniture
  if (showFurniture) {
    for (const item of furniture) {
      const wM = item.widthM * item.scaleX;
      const dM = item.depthM * item.scaleY;
      const hM = item.heightM;

      const geo = new THREE.BoxGeometry(wM, hM, dM);
      const mat = new THREE.MeshStandardMaterial({
        color: FURNITURE_COLORS[item.type],
        roughness: 0.8,
      });
      const mesh = new THREE.Mesh(geo, mat);

      const [fx, fz] = toScene(item.x, item.y);
      mesh.position.set(fx, hM / 2, fz);
      mesh.rotation.y = -item.rotation * (Math.PI / 180);
      mesh.castShadow = true;
      root.add(mesh);
    }
  }

  return root;
}

export function setupLights(scene: THREE.Scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(10, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xffffff, 0.3);
  fill.position.set(-10, 10, -10);
  scene.add(fill);
}
