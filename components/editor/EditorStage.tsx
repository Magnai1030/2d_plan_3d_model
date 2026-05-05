'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useAppStore } from '@/store/appStore';
import { Toolbar } from './Toolbar';
import { LineProperties } from './LineProperties';
import { FurniturePanel } from './FurniturePanel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FurnitureItem, WallLine } from '@/types';
import { generateId } from '@/lib/fabricHelpers';
import { ArrowRight } from 'lucide-react';

const EditorCanvas = dynamic(
  () => import('./EditorCanvas').then((m) => m.EditorCanvas),
  { ssr: false, loading: () => <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">Loading editor…</div> }
);

export function EditorStage() {
  const { setStage } = useAppStore();
  const { undo, redo, clearAll, resetToDetected, walls } = useEditorStore();
  const [canvasCenter, setCanvasCenter] = useState({ x: 400, y: 300 });

  const handlePlaceFurniture = (_item: FurnitureItem) => {};

  const handleResetDetected = () => {
    const detectedWalls: WallLine[] = useAppStore.getState().detectedLines.map((l) => ({
      id: generateId(),
      x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2,
      thickness: 0.2,
      type: 'exterior',
    }));
    resetToDetected(detectedWalls);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border shrink-0">
        <span className="text-sm font-medium">2D Editor</span>
        <div className="flex items-center gap-3">
          <Badge variant="secondary">{walls.length} walls</Badge>
          <Button size="sm" onClick={() => setStage('viewer')} disabled={walls.length === 0}>
            Generate 3D Model <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
      <Separator />

      <div className="flex flex-1 overflow-hidden">
        <Toolbar onClearAll={clearAll} onResetDetected={handleResetDetected} onUndo={undo} onRedo={redo} />

        <div className="flex flex-col flex-1 overflow-hidden">
          <EditorCanvas onCanvasCenter={setCanvasCenter} />
          <FurniturePanel canvasCenter={canvasCenter} onPlaceFurniture={handlePlaceFurniture} />
        </div>

        <Separator orientation="vertical" />
        <div className="w-52 bg-card overflow-y-auto shrink-0">
          <LineProperties />
        </div>
      </div>
    </div>
  );
}
