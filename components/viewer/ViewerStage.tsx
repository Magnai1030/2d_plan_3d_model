'use client';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { useEditorStore } from '@/store/editorStore';
import { Button } from '@/components/ui/button';
import { ViewerControls } from './ViewerControls';
import { ExportPanel } from './ExportPanel';
import { exportGLB } from '@/lib/glbExporter';
import { ChevronLeft } from 'lucide-react';
import type { ThreeViewerHandle } from './ThreeViewer';

const ThreeViewer = dynamic(
  () => import('./ThreeViewer').then((m) => m.ThreeViewer),
  { ssr: false, loading: () => <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">Loading 3D viewer…</div> }
);

export function ViewerStage() {
  const { setStage } = useAppStore();
  const viewerRef = useRef<ThreeViewerHandle>(null);
  const [showCeiling, setShowCeiling] = useState(false);

  const handleExport = async () => {
    const root = viewerRef.current?.getExportRoot();
    if (!root) return;
    await exportGLB(root);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border">
        <span className="text-sm font-medium">3D Preview</span>
        <Button variant="ghost" size="sm" onClick={() => setStage('editor')}>
          <ChevronLeft className="w-3.5 h-3.5" /> Back to Editor
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* 3D canvas */}
        <div className="flex-1 flex overflow-hidden">
          <ThreeViewer
            ref={viewerRef}
            showCeiling={showCeiling}
          />
        </div>

        {/* Right sidebar */}
        <div className="w-52 bg-card border-l border-border flex flex-col overflow-y-auto">
          <ViewerControls
            onTopView={() => viewerRef.current?.setTopView()}
            onPerspectiveView={() => viewerRef.current?.setPerspectiveView()}
            showCeiling={showCeiling}
            onToggleCeiling={() => setShowCeiling((c) => !c)}
          />
          <ExportPanel onExport={handleExport} />
        </div>
      </div>
    </div>
  );
}
