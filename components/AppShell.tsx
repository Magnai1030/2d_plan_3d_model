'use client';
import { useAppStore } from '@/store/appStore';
import { StepIndicator } from '@/components/ui/StepIndicator';
import { UploadStage } from '@/components/upload/UploadStage';
import { EditorStage } from '@/components/editor/EditorStage';
import { ViewerStage } from '@/components/viewer/ViewerStage';
import { Separator } from '@/components/ui/separator';

export function AppShell() {
  const { stage } = useAppStore();

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      <header className="flex items-center justify-between px-5 py-2.5 bg-card border-b border-border flex-shrink-0">
        <span className="text-sm font-semibold tracking-tight">Floor Plan → 3D</span>
        <StepIndicator />
        <div className="w-28" />
      </header>
      <Separator />
      <main className="flex-1 overflow-hidden flex flex-col">
        {stage === 'upload' && (
          <div className="flex-1 overflow-y-auto">
            <UploadStage />
          </div>
        )}
        {stage === 'editor' && <EditorStage />}
        {stage === 'viewer' && <ViewerStage />}
      </main>
    </div>
  );
}
