'use client';
import { useEffect, useRef, useCallback } from 'react';
import * as fabric from 'fabric';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const FabricLine = fabric.Line as any;
import { useEditorStore } from '@/store/editorStore';
import { useAppStore } from '@/store/appStore';
import { WallLine, FurnitureItem } from '@/types';
import { WALL_COLORS, wallTypeToStrokeWidth, generateId, FURNITURE_PIXEL_DIMS, snapToGrid, splitWallAtIntersections, splitNewLineAtIntersections } from '@/lib/fabricHelpers';

const GRID_SIZE = 20;

type FabricMeta = { wallId?: string; furnitureId?: string; isGrid?: boolean; isTemp?: boolean; bgImage?: boolean };
function getMeta(obj: fabric.FabricObject): FabricMeta {
  return (obj as unknown as { _meta?: FabricMeta })._meta ?? {};
}
function setMeta(obj: fabric.FabricObject, meta: FabricMeta) {
  (obj as unknown as { _meta: FabricMeta })._meta = meta;
}

interface Props {
  onCanvasCenter: (center: { x: number; y: number }) => void;
}

export function EditorCanvas({ onCanvasCenter }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const suppressSyncRef = useRef(false);
  // True after detected walls have been scaled to canvas coords
  const wallsScaledRef = useRef(false);

  const firstPointRef = useRef<{ x: number; y: number } | null>(null);
  const roomPointsRef = useRef<{ x: number; y: number }[]>([]);
  const previewLineRef = useRef<fabric.FabricObject | null>(null);
  const tempObjsRef = useRef<fabric.FabricObject[]>([]);

  const {
    walls, setWalls, removeWall,
    furniture, updateFurniture, removeFurniture,
    activeTool, setSelectedId,
    showGrid,
    undo, redo,
  } = useEditorStore();

  const { uploadedImage, imageNaturalSize } = useAppStore();

  // ─── helpers ──────────────────────────────────────────────────────────────────

  // Walls are always in canvas pixel coords — no transform needed here.
  const makeFabricLine = useCallback((wall: WallLine): fabric.Line => {
    const line = new FabricLine([wall.x1, wall.y1, wall.x2, wall.y2], {
      stroke: WALL_COLORS[wall.type],
      strokeWidth: wallTypeToStrokeWidth(wall.type, wall.thickness),
      selectable: false,
      evented: false,
      strokeLineCap: 'round',
      hasBorders: false,
      hasControls: false,
    });
    setMeta(line, { wallId: wall.id });
    return line;
  }, []);

  const makeFabricFurniture = useCallback((item: FurnitureItem, isSelectTool: boolean): fabric.Rect => {
    const dims = FURNITURE_PIXEL_DIMS[item.type];
    const rect = new fabric.Rect({
      left: item.x - (dims.w * item.scaleX) / 2,
      top: item.y - (dims.h * item.scaleY) / 2,
      width: dims.w,
      height: dims.h,
      fill: 'rgba(160,137,107,0.5)',
      stroke: '#A0896B',
      strokeWidth: 1.5,
      selectable: isSelectTool,
      evented: isSelectTool,
      angle: item.rotation,
      scaleX: item.scaleX,
      scaleY: item.scaleY,
      cornerSize: 10,
      cornerColor: '#4F8EF7',
      borderColor: '#4F8EF7',
      cornerStyle: 'circle' as const,
      transparentCorners: false,
    });
    setMeta(rect, { furnitureId: item.id });
    return rect;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── init canvas ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const el = canvasRef.current;
    const container = containerRef.current;
    if (!el || !container || fabricRef.current) return;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    const canvas = new fabric.Canvas(el, {
      width: w,
      height: h,
      backgroundColor: '#111827',
      selection: false,
    });
    fabricRef.current = canvas;
    onCanvasCenter({ x: w / 2, y: h / 2 });

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;
      canvas.setDimensions({ width, height });
      onCanvasCenter({ x: width / 2, y: height / 2 });
      const bg = canvas.getObjects().find((o) => getMeta(o).bgImage);
      if (bg) {
        const imgW = bg.width ?? 1;
        const imgH = bg.height ?? 1;
        const scale = Math.min(width / imgW, height / imgH);
        bg.set({ scaleX: scale, scaleY: scale, left: 0, top: 0 });
      }
      canvas.renderAll();
    });
    ro.observe(container);

    canvas.on('mouse:wheel', (opt) => {
      const delta = (opt.e as WheelEvent).deltaY;
      let zoom = canvas.getZoom();
      zoom *= 0.999 ** delta;
      zoom = Math.max(0.1, Math.min(10, zoom));
      const e = opt.e as WheelEvent;
      canvas.zoomToPoint(new fabric.Point(e.offsetX, e.offsetY), zoom);
      e.preventDefault();
      e.stopPropagation();
    });

    let isPanning = false;
    let lastPos = { x: 0, y: 0 };
    const rawDown = (e: MouseEvent) => {
      if (e.button === 1) { isPanning = true; lastPos = { x: e.clientX, y: e.clientY }; e.preventDefault(); }
    };
    const rawMove = (e: MouseEvent) => {
      if (isPanning) {
        canvas.relativePan(new fabric.Point(e.clientX - lastPos.x, e.clientY - lastPos.y));
        lastPos = { x: e.clientX, y: e.clientY };
      }
    };
    const rawUp = (e: MouseEvent) => { if (e.button === 1) isPanning = false; };
    el.addEventListener('mousedown', rawDown);
    el.addEventListener('mousemove', rawMove);
    el.addEventListener('mouseup', rawUp);

    canvas.on('object:modified', (opt) => {
      const obj = opt.target;
      if (!obj) return;
      const { furnitureId } = getMeta(obj);
      if (!furnitureId) return;
      const storeItem = useEditorStore.getState().furniture.find((f) => f.id === furnitureId);
      if (!storeItem) return;
      const dims = FURNITURE_PIXEL_DIMS[storeItem.type];
      suppressSyncRef.current = true;
      updateFurniture(furnitureId, {
        x: (obj.left ?? 0) + (dims.w * (obj.scaleX ?? 1)) / 2,
        y: (obj.top ?? 0) + (dims.h * (obj.scaleY ?? 1)) / 2,
        rotation: obj.angle ?? 0,
        scaleX: obj.scaleX ?? 1,
        scaleY: obj.scaleY ?? 1,
      });
      setTimeout(() => { suppressSyncRef.current = false; }, 0);
    });

    canvas.on('selection:created', () => {
      const obj = canvas.getActiveObject();
      if (!obj) return;
      const { furnitureId, wallId } = getMeta(obj);
      setSelectedId(furnitureId ?? wallId ?? null);
    });
    canvas.on('selection:updated', () => {
      const obj = canvas.getActiveObject();
      if (!obj) return;
      const { furnitureId, wallId } = getMeta(obj);
      setSelectedId(furnitureId ?? wallId ?? null);
    });
    canvas.on('selection:cleared', () => setSelectedId(null));

    return () => {
      ro.disconnect();
      el.removeEventListener('mousedown', rawDown);
      el.removeEventListener('mousemove', rawMove);
      el.removeEventListener('mouseup', rawUp);
      canvas.dispose();
      fabricRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── background image ─────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || !uploadedImage) return;

    // Reset scaling guard so walls get rescaled when a new image is loaded
    wallsScaledRef.current = false;

    const existing = canvas.getObjects().find((o) => getMeta(o).bgImage);
    if (existing) canvas.remove(existing);

    fabric.FabricImage.fromURL(uploadedImage).then((img) => {
      const cw = canvas.width ?? 800;
      const ch = canvas.height ?? 600;
      const natW = imageNaturalSize?.width ?? img.width ?? 1;
      const natH = imageNaturalSize?.height ?? img.height ?? 1;
      // Fit image to canvas, top-left at (0,0)
      const scale = Math.min(cw / natW, ch / natH);

      img.set({ left: 0, top: 0, scaleX: scale, scaleY: scale, opacity: 0.5, selectable: false, evented: false });
      setMeta(img, { bgImage: true } as FabricMeta);
      canvas.add(img);
      canvas.sendObjectToBack(img);

      // Scale detected walls from natural image pixel coords → canvas coords, exactly once.
      if (!wallsScaledRef.current) {
        wallsScaledRef.current = true;
        const { walls: current, setWalls } = useEditorStore.getState();
        if (current.length > 0) {
          setWalls(current.map((w) => ({
            ...w,
            x1: w.x1 * scale,
            y1: w.y1 * scale,
            x2: w.x2 * scale,
            y2: w.y2 * scale,
          })));
        }
      }

      canvas.renderAll();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadedImage]);

  // ─── grid ─────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.getObjects().filter((o) => getMeta(o).isGrid).forEach((o) => canvas.remove(o));
    if (showGrid) {
      const w = canvas.width ?? 800;
      const h = canvas.height ?? 600;
      for (let x = 0; x <= w; x += GRID_SIZE) {
        const line = new FabricLine([x, 0, x, h], { stroke: '#374151', strokeWidth: 0.5, selectable: false, evented: false });
        setMeta(line, { isGrid: true });
        canvas.add(line);
        canvas.sendObjectToBack(line);
      }
      for (let y = 0; y <= h; y += GRID_SIZE) {
        const line = new FabricLine([0, y, w, y], { stroke: '#374151', strokeWidth: 0.5, selectable: false, evented: false });
        setMeta(line, { isGrid: true });
        canvas.add(line);
        canvas.sendObjectToBack(line);
      }
    }
    canvas.renderAll();
  }, [showGrid]);

  // ─── sync walls ───────────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.getObjects().filter((o) => getMeta(o).wallId).forEach((o) => canvas.remove(o));
    walls.forEach((wall) => canvas.add(makeFabricLine(wall)));
    canvas.renderAll();
  }, [walls, makeFabricLine]);

  // ─── sync furniture ───────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || suppressSyncRef.current) return;
    const isSelect = activeTool === 'select';
    canvas.getObjects().filter((o) => getMeta(o).furnitureId).forEach((o) => canvas.remove(o));
    furniture.forEach((item) => canvas.add(makeFabricFurniture(item, isSelect)));
    canvas.renderAll();
  }, [furniture, activeTool, makeFabricFurniture]);

  // ─── update furniture selectability when tool changes ─────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const isSelect = activeTool === 'select';
    canvas.getObjects().filter((o) => getMeta(o).furnitureId).forEach((o) => {
      o.set({ selectable: isSelect, evented: isSelect });
    });
    if (!isSelect) canvas.discardActiveObject();
    canvas.renderAll();
  }, [activeTool]);

  // ─── tool interaction ─────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    if (previewLineRef.current) { canvas.remove(previewLineRef.current); previewLineRef.current = null; }
    tempObjsRef.current.forEach((o) => canvas.remove(o));
    tempObjsRef.current = [];
    firstPointRef.current = null;
    roomPointsRef.current = [];

    const canvasEl = canvas.upperCanvasEl as HTMLCanvasElement;
    canvasEl.style.cursor =
      activeTool === 'pan' ? 'grab'
      : activeTool === 'draw-wall' || activeTool === 'draw-window' || activeTool === 'draw-door' || activeTool === 'draw-room' ? 'crosshair'
      : activeTool === 'erase' ? 'pointer'
      : 'default';

    // Returns canvas scene coords (accounts for zoom/pan, no extra transform)
    const getScenePt = (e: MouseEvent) => {
      const rect = canvasEl.getBoundingClientRect();
      const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
      const rx = (e.clientX - rect.left - vpt[4]) / vpt[0];
      const ry = (e.clientY - rect.top - vpt[5]) / vpt[3];
      return showGrid ? { x: snapToGrid(rx, GRID_SIZE), y: snapToGrid(ry, GRID_SIZE) } : { x: rx, y: ry };
    };

    const scenePoint = (e: MouseEvent) => {
      const rect = canvasEl.getBoundingClientRect();
      const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
      return new fabric.Point(
        (e.clientX - rect.left - vpt[4]) / vpt[0],
        (e.clientY - rect.top - vpt[5]) / vpt[3],
      );
    };

    const addTemp = (obj: fabric.FabricObject) => {
      setMeta(obj, { isTemp: true });
      tempObjsRef.current.push(obj);
      canvas.add(obj);
    };

    const clearTemp = () => {
      tempObjsRef.current.forEach((o) => canvas.remove(o));
      tempObjsRef.current = [];
      if (previewLineRef.current) { canvas.remove(previewLineRef.current); previewLineRef.current = null; }
    };

    const placeWallWithSplits = (draft: WallLine) => {
      const currentWalls = useEditorStore.getState().walls;
      let nextWalls: WallLine[] = [];
      for (const w of currentWalls) {
        nextWalls.push(...splitWallAtIntersections(w, draft));
      }
      const newSegments = splitNewLineAtIntersections(draft, currentWalls);
      setWalls([...nextWalls, ...newSegments]);
    };

    let panLast = { x: 0, y: 0 };
    let isPanDragging = false;

    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const pt = getScenePt(e);

      if (activeTool === 'pan') {
        isPanDragging = true;
        panLast = { x: e.clientX, y: e.clientY };
        canvasEl.style.cursor = 'grabbing';
        return;
      }

      if (activeTool === 'erase') {
        const vpPt = scenePoint(e);
        const target = canvas.getObjects().slice().reverse().find((obj) => {
          const m = getMeta(obj);
          return (m.wallId || m.furnitureId) && obj.containsPoint(vpPt);
        });
        if (target) {
          const { wallId, furnitureId } = getMeta(target);
          if (wallId) removeWall(wallId);
          if (furnitureId) removeFurniture(furnitureId);
          canvas.remove(target);
          canvas.renderAll();
        }
        return;
      }

      if (activeTool === 'draw-wall' || activeTool === 'draw-window' || activeTool === 'draw-door') {
        const wallType = activeTool === 'draw-window' ? 'window' : activeTool === 'draw-door' ? 'door' : 'exterior';
        const dotColor = activeTool === 'draw-window' ? '#AED6F1' : activeTool === 'draw-door' ? '#8B6347' : '#4F8EF7';
        if (!firstPointRef.current) {
          firstPointRef.current = pt;
          const dot = new fabric.Circle({ left: pt.x - 4, top: pt.y - 4, radius: 4, fill: dotColor, selectable: false, evented: false });
          addTemp(dot);
        } else {
          const p1 = firstPointRef.current;
          const draft: WallLine = { id: generateId(), x1: p1.x, y1: p1.y, x2: pt.x, y2: pt.y, thickness: 0.2, type: wallType };
          placeWallWithSplits(draft);
          clearTemp();
          firstPointRef.current = null;
        }
        canvas.renderAll();
        return;
      }

      if (activeTool === 'draw-room') {
        const pts = roomPointsRef.current;
        if (pts.length >= 3 && Math.hypot(pt.x - pts[0].x, pt.y - pts[0].y) < 15) {
          for (let i = 0; i < pts.length; i++) {
            const next = pts[(i + 1) % pts.length];
            const draft: WallLine = { id: generateId(), x1: pts[i].x, y1: pts[i].y, x2: next.x, y2: next.y, thickness: 0.2, type: 'exterior' };
            placeWallWithSplits(draft);
          }
          clearTemp();
          roomPointsRef.current = [];
          canvas.renderAll();
          return;
        }
        pts.push(pt);
        addTemp(new fabric.Circle({ left: pt.x - 4, top: pt.y - 4, radius: 4, fill: '#F59E0B', selectable: false, evented: false }));
        canvas.renderAll();
      }
    };

    const onMove = (e: MouseEvent) => {
      if (activeTool === 'pan' && isPanDragging) {
        canvas.relativePan(new fabric.Point(e.clientX - panLast.x, e.clientY - panLast.y));
        panLast = { x: e.clientX, y: e.clientY };
        return;
      }

      const pt = getScenePt(e);
      const drawingWall = (activeTool === 'draw-wall' || activeTool === 'draw-window' || activeTool === 'draw-door') && firstPointRef.current;
      const drawingRoom = activeTool === 'draw-room' && roomPointsRef.current.length > 0;

      if (drawingWall || drawingRoom) {
        if (previewLineRef.current) canvas.remove(previewLineRef.current);
        const p1 = drawingWall ? firstPointRef.current! : roomPointsRef.current[roomPointsRef.current.length - 1];
        const previewColor = activeTool === 'draw-window' ? '#AED6F180' : activeTool === 'draw-door' ? '#8B634780' : activeTool === 'draw-room' ? '#F59E0B80' : '#4F8EF780';
        previewLineRef.current = new FabricLine([p1.x, p1.y, pt.x, pt.y], {
          stroke: previewColor,
          strokeWidth: 2, selectable: false, evented: false, strokeDashArray: [5, 5],
        });
        canvas.add(previewLineRef.current!);
        canvas.renderAll();
      }
    };

    const onUp = () => {
      if (activeTool === 'pan') { isPanDragging = false; canvasEl.style.cursor = 'grab'; }
    };

    canvasEl.addEventListener('mousedown', onDown);
    canvasEl.addEventListener('mousemove', onMove);
    canvasEl.addEventListener('mouseup', onUp);

    return () => {
      canvasEl.removeEventListener('mousedown', onDown);
      canvasEl.removeEventListener('mousemove', onMove);
      canvasEl.removeEventListener('mouseup', onUp);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTool, showGrid]);

  // ─── keyboard shortcuts ───────────────────────────────────────────────────────

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.ctrlKey && e.shiftKey && e.key === 'Z') { redo(); return; }
      if (e.ctrlKey && e.key === 'z') { undo(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const { selectedId, walls, furniture, removeWall, removeFurniture } = useEditorStore.getState();
        if (!selectedId) return;
        if (walls.find((w) => w.id === selectedId)) removeWall(selectedId);
        if (furniture.find((f) => f.id === selectedId)) removeFurniture(selectedId);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [undo, redo]);

  const cursorClass =
    activeTool === 'pan' ? 'cursor-grab'
    : activeTool === 'draw-wall' || activeTool === 'draw-window' || activeTool === 'draw-door' || activeTool === 'draw-room' ? 'cursor-crosshair'
    : activeTool === 'erase' ? 'cursor-pointer'
    : 'cursor-default';

  return (
    <div ref={containerRef} className={`relative flex-1 overflow-hidden bg-gray-950 ${cursorClass}`}>
      <canvas ref={canvasRef} />
    </div>
  );
}
