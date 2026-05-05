export type WallType = 'exterior' | 'interior' | 'window' | 'door';

export type FurnitureType =
  | 'bed-single'
  | 'bed-double'
  | 'sofa'
  | 'dining-table'
  | 'chair'
  | 'desk'
  | 'wardrobe'
  | 'bathtub'
  | 'toilet'
  | 'kitchen-counter';

export type ToolType = 'select' | 'draw-wall' | 'draw-window' | 'draw-door' | 'draw-room' | 'erase' | 'pan';

export type AppStage = 'upload' | 'editor' | 'viewer';

export interface WallLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  type: WallType;
}

export interface FurnitureItem {
  id: string;
  type: FurnitureType;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  widthM: number;
  depthM: number;
  heightM: number;
}

export interface ScaleCalibration {
  pixelDistance: number;
  realWorldMeters: number;
  ratio: number; // meters per pixel
}

export interface EditorSnapshot {
  walls: WallLine[];
  furniture: FurnitureItem[];
}

export interface EditorState {
  walls: WallLine[];
  furniture: FurnitureItem[];
  calibration: ScaleCalibration | null;
  activeTool: ToolType;
  history: EditorSnapshot[];
  historyIndex: number;
}

export interface FurnitureLibraryItem {
  type: FurnitureType;
  label: string;
  widthM: number;
  depthM: number;
  heightM: number;
  color: string;
}

export const FURNITURE_LIBRARY: FurnitureLibraryItem[] = [
  { type: 'bed-single', label: 'Single Bed', widthM: 0.9, depthM: 2.0, heightM: 0.5, color: '#7B9FD4' },
  { type: 'bed-double', label: 'Double Bed', widthM: 1.6, depthM: 2.0, heightM: 0.5, color: '#7B9FD4' },
  { type: 'sofa', label: 'Sofa', widthM: 2.0, depthM: 0.9, heightM: 0.8, color: '#A0896B' },
  { type: 'dining-table', label: 'Dining Table', widthM: 1.4, depthM: 0.8, heightM: 0.75, color: '#C8A97A' },
  { type: 'chair', label: 'Chair', widthM: 0.5, depthM: 0.5, heightM: 0.9, color: '#B08060' },
  { type: 'desk', label: 'Desk', widthM: 1.2, depthM: 0.6, heightM: 0.75, color: '#D4B896' },
  { type: 'wardrobe', label: 'Wardrobe', widthM: 1.2, depthM: 0.6, heightM: 2.0, color: '#8B7355' },
  { type: 'bathtub', label: 'Bathtub', widthM: 0.75, depthM: 1.7, heightM: 0.6, color: '#B8D4E8' },
  { type: 'toilet', label: 'Toilet', widthM: 0.4, depthM: 0.7, heightM: 0.4, color: '#E8E8E8' },
  { type: 'kitchen-counter', label: 'Kitchen Counter', widthM: 2.0, depthM: 0.6, heightM: 0.9, color: '#C8C8C8' },
];
