'use client';
import { useEditorStore } from '@/store/editorStore';
import { useAppStore } from '@/store/appStore';
import { ToolType } from '@/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { MousePointer2, Pencil, Square, Eraser, Hand, Grid3x3, Undo2, Redo2, Trash2, RotateCcw, ChevronLeft, AppWindow, DoorOpen } from 'lucide-react';

const TOOLS: { tool: ToolType; label: string; icon: React.ReactNode; shortcut?: string }[] = [
  { tool: 'select',      label: 'Select',      icon: <MousePointer2 className="w-4 h-4" />, shortcut: 'V' },
  { tool: 'draw-wall',   label: 'Draw Wall',   icon: <Pencil className="w-4 h-4" />,        shortcut: 'W' },
  { tool: 'draw-window', label: 'Draw Window', icon: <AppWindow className="w-4 h-4" />,     shortcut: 'I' },
  { tool: 'draw-door',   label: 'Draw Door',   icon: <DoorOpen className="w-4 h-4" />,      shortcut: 'D' },
  { tool: 'draw-room',   label: 'Draw Room',   icon: <Square className="w-4 h-4" />,        shortcut: 'R' },
  { tool: 'erase',       label: 'Erase',       icon: <Eraser className="w-4 h-4" />,        shortcut: 'E' },
  { tool: 'pan',         label: 'Pan',         icon: <Hand className="w-4 h-4" />,          shortcut: 'H' },
];

interface Props {
  onClearAll: () => void;
  onResetDetected: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

function ToolBtn({ onClick, label, shortcut, active, danger, children }: {
  onClick: () => void;
  label: string;
  shortcut?: string;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        onClick={onClick}
        className={cn(
          'flex items-center justify-center w-9 h-9 rounded-md transition-colors',
          active && 'bg-primary text-primary-foreground',
          !active && !danger && 'text-muted-foreground hover:bg-muted hover:text-foreground',
          danger && 'text-muted-foreground hover:bg-destructive/20 hover:text-destructive',
        )}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="right">
        {label}{shortcut && <span className="ml-1.5 text-muted-foreground">{shortcut}</span>}
      </TooltipContent>
    </Tooltip>
  );
}

export function Toolbar({ onClearAll, onResetDetected, onUndo, onRedo }: Props) {
  const { activeTool, setActiveTool, showGrid, setShowGrid } = useEditorStore();
  const { setStage } = useAppStore();

  return (
    <div className="flex flex-col items-center gap-1 px-1 py-2 bg-card border-r border-border w-12 shrink-0">
      {TOOLS.map(({ tool, label, icon, shortcut }) => (
        <ToolBtn key={tool} onClick={() => setActiveTool(tool)} label={label} shortcut={shortcut} active={activeTool === tool}>
          {icon}
        </ToolBtn>
      ))}

      <Separator className="my-1 w-6" />

      <ToolBtn onClick={() => setShowGrid(!showGrid)} label="Toggle Grid" shortcut="#" active={showGrid}>
        <Grid3x3 className="w-4 h-4" />
      </ToolBtn>

      <Separator className="my-1 w-6" />

      <ToolBtn onClick={onUndo} label="Undo" shortcut="Ctrl+Z">
        <Undo2 className="w-4 h-4" />
      </ToolBtn>
      <ToolBtn onClick={onRedo} label="Redo" shortcut="Ctrl+Shift+Z">
        <Redo2 className="w-4 h-4" />
      </ToolBtn>

      <Separator className="my-1 w-6" />

      <ToolBtn onClick={onClearAll} label="Clear All" danger>
        <Trash2 className="w-4 h-4" />
      </ToolBtn>
      <ToolBtn onClick={onResetDetected} label="Reset to Detected">
        <RotateCcw className="w-4 h-4" />
      </ToolBtn>

      <div className="flex-1" />

      <ToolBtn onClick={() => setStage('upload')} label="Back to Upload">
        <ChevronLeft className="w-4 h-4" />
      </ToolBtn>
    </div>
  );
}
