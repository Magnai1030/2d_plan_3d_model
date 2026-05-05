import { WallLine, WallType, FurnitureItem, FurnitureType } from '@/types';

export const WALL_COLORS: Record<WallType, string> = {
  exterior: '#4F8EF7',
  interior: '#7BB3F7',
  window: '#AED6F1',
  door: '#8B6347',
};

export function wallTypeToStrokeWidth(type: WallType, thickness: number): number {
  // thickness is in meters, rendered as pixels (approximate)
  const base = Math.max(2, thickness * 20);
  if (type === 'door') return base * 0.5;
  return base;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Returns the intersection point of two segments, or null if they don't cross.
// Uses parametric form; t and u must both be in (0,1) exclusive so the crossing
// is interior to both segments (endpoints touching don't count).
export function segmentIntersection(
  ax1: number, ay1: number, ax2: number, ay2: number,
  bx1: number, by1: number, bx2: number, by2: number,
  eps = 1e-10,
): { x: number; y: number } | null {
  const dax = ax2 - ax1, day = ay2 - ay1;
  const dbx = bx2 - bx1, dby = by2 - by1;
  const denom = dax * dby - day * dbx;
  if (Math.abs(denom) < eps) return null; // parallel
  const t = ((bx1 - ax1) * dby - (by1 - ay1) * dbx) / denom;
  const u = ((bx1 - ax1) * day - (by1 - ay1) * dax) / denom;
  if (t > eps && t < 1 - eps && u > eps && u < 1 - eps) {
    return { x: ax1 + t * dax, y: ay1 + t * day };
  }
  return null;
}

// Split `existing` at every point where `newLine` crosses it.
// Returns the replacement segments (length 1 if no split, 2+ if splits occurred).
export function splitWallAtIntersections(existing: WallLine, newLine: WallLine): WallLine[] {
  const pt = segmentIntersection(
    existing.x1, existing.y1, existing.x2, existing.y2,
    newLine.x1, newLine.y1, newLine.x2, newLine.y2,
  );
  if (!pt) return [existing];
  return [
    { ...existing, id: generateId(), x2: pt.x, y2: pt.y },
    { ...existing, id: generateId(), x1: pt.x, y1: pt.y },
  ];
}

// Split `newLine` at every point where it crosses an existing wall.
export function splitNewLineAtIntersections(newLine: WallLine, existingWalls: WallLine[]): WallLine[] {
  // Collect all intersection t-values along newLine
  const dx = newLine.x2 - newLine.x1;
  const dy = newLine.y2 - newLine.y1;
  const eps = 1e-10;
  const ts: number[] = [];

  for (const w of existingWalls) {
    const denom = dx * (w.y2 - w.y1) - dy * (w.x2 - w.x1);
    if (Math.abs(denom) < eps) continue;
    const t = ((w.x1 - newLine.x1) * (w.y2 - w.y1) - (w.y1 - newLine.y1) * (w.x2 - w.x1)) / denom;
    const u = ((w.x1 - newLine.x1) * dy - (w.y1 - newLine.y1) * dx) / denom;
    if (t > eps && t < 1 - eps && u > eps && u < 1 - eps) ts.push(t);
  }

  if (ts.length === 0) return [newLine];

  ts.sort((a, b) => a - b);
  const points = [0, ...ts, 1];
  return points.slice(0, -1).map((t, i) => {
    const t2 = points[i + 1];
    return {
      ...newLine,
      id: generateId(),
      x1: newLine.x1 + t * dx,  y1: newLine.y1 + t * dy,
      x2: newLine.x1 + t2 * dx, y2: newLine.y1 + t2 * dy,
    };
  });
}

export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

export const FURNITURE_PIXEL_DIMS: Record<FurnitureType, { w: number; h: number }> = {
  'bed-single': { w: 60, h: 100 },
  'bed-double': { w: 100, h: 100 },
  sofa: { w: 120, h: 55 },
  'dining-table': { w: 90, h: 55 },
  chair: { w: 40, h: 40 },
  desk: { w: 80, h: 45 },
  wardrobe: { w: 80, h: 45 },
  bathtub: { w: 55, h: 110 },
  toilet: { w: 35, h: 55 },
  'kitchen-counter': { w: 130, h: 45 },
};
