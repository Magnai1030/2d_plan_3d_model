import { create } from 'zustand';
import { WallLine, FurnitureItem, ToolType, EditorSnapshot } from '@/types';

const MAX_HISTORY = 50;

interface EditorStore {
  walls: WallLine[];
  furniture: FurnitureItem[];
  activeTool: ToolType;
  selectedId: string | null;
  showGrid: boolean;
  wallHeight: number; // meters
  showFurniture: boolean;
  showFloor: boolean;
  history: EditorSnapshot[];
  historyIndex: number;

  setWalls: (walls: WallLine[]) => void;
  addWall: (wall: WallLine) => void;
  updateWall: (id: string, updates: Partial<WallLine>) => void;
  removeWall: (id: string) => void;

  setFurniture: (furniture: FurnitureItem[]) => void;
  addFurniture: (item: FurnitureItem) => void;
  updateFurniture: (id: string, updates: Partial<FurnitureItem>) => void;
  removeFurniture: (id: string) => void;

  setActiveTool: (tool: ToolType) => void;
  setSelectedId: (id: string | null) => void;
  setShowGrid: (show: boolean) => void;
  setWallHeight: (height: number) => void;
  setShowFurniture: (show: boolean) => void;
  setShowFloor: (show: boolean) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  clearAll: () => void;
  resetToDetected: (walls: WallLine[]) => void;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  walls: [],
  furniture: [],
  activeTool: 'select',
  selectedId: null,
  showGrid: false,
  wallHeight: 2.8,
  showFurniture: true,
  showFloor: true,
  history: [],
  historyIndex: -1,

  setWalls: (walls) => set({ walls }),
  addWall: (wall) => {
    const { pushHistory } = get();
    pushHistory();
    set((s) => ({ walls: [...s.walls, wall] }));
  },
  updateWall: (id, updates) => {
    set((s) => ({ walls: s.walls.map((w) => (w.id === id ? { ...w, ...updates } : w)) }));
  },
  removeWall: (id) => {
    const { pushHistory } = get();
    pushHistory();
    set((s) => ({ walls: s.walls.filter((w) => w.id !== id) }));
  },

  setFurniture: (furniture) => set({ furniture }),
  addFurniture: (item) => {
    const { pushHistory } = get();
    pushHistory();
    set((s) => ({ furniture: [...s.furniture, item] }));
  },
  updateFurniture: (id, updates) => {
    set((s) => ({ furniture: s.furniture.map((f) => (f.id === id ? { ...f, ...updates } : f)) }));
  },
  removeFurniture: (id) => {
    const { pushHistory } = get();
    pushHistory();
    set((s) => ({ furniture: s.furniture.filter((f) => f.id !== id) }));
  },

  setActiveTool: (tool) => set({ activeTool: tool }),
  setSelectedId: (id) => set({ selectedId: id }),
  setShowGrid: (show) => set({ showGrid: show }),
  setWallHeight: (height) => set({ wallHeight: height }),
  setShowFurniture: (show) => set({ showFurniture: show }),
  setShowFloor: (show) => set({ showFloor: show }),

  pushHistory: () => {
    const { walls, furniture, history, historyIndex } = get();
    const snapshot: EditorSnapshot = {
      walls: JSON.parse(JSON.stringify(walls)),
      furniture: JSON.parse(JSON.stringify(furniture)),
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const idx = historyIndex - 1;
    const snap = history[idx];
    set({ walls: snap.walls, furniture: snap.furniture, historyIndex: idx });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const idx = historyIndex + 1;
    const snap = history[idx];
    set({ walls: snap.walls, furniture: snap.furniture, historyIndex: idx });
  },

  clearAll: () => {
    const { pushHistory } = get();
    pushHistory();
    set({ walls: [], furniture: [] });
  },

  resetToDetected: (walls) => {
    const { pushHistory } = get();
    pushHistory();
    set({ walls, furniture: [] });
  },
}));
