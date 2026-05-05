'use client';
import { AppStage } from '@/types';
import { useAppStore } from '@/store/appStore';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

const STEPS: { stage: AppStage; label: string; num: number }[] = [
  { stage: 'upload', label: 'Upload', num: 1 },
  { stage: 'editor', label: 'Edit', num: 2 },
  { stage: 'viewer', label: '3D View', num: 3 },
];

export function StepIndicator() {
  const { stage, setStage } = useAppStore();
  const currentIdx = STEPS.findIndex((s) => s.stage === stage);

  return (
    <nav className="flex items-center gap-1 select-none">
      {STEPS.map((step, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        const canClick = done;
        return (
          <div key={step.stage} className="flex items-center gap-1">
            <button
              onClick={() => canClick && setStage(step.stage)}
              disabled={!canClick && !active}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                active && 'bg-primary text-primary-foreground',
                done && 'text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer',
                !active && !done && 'text-muted-foreground/40 cursor-default',
              )}
            >
              <span className={cn(
                'w-5 h-5 rounded-full flex items-center justify-center text-xs border shrink-0',
                active && 'bg-primary-foreground text-primary border-primary-foreground',
                done && 'bg-primary text-primary-foreground border-primary',
                !active && !done && 'border-border text-muted-foreground/40',
              )}>
                {done ? <Check className="w-3 h-3" /> : step.num}
              </span>
              {step.label}
            </button>
            {i < STEPS.length - 1 && (
              <span className="text-border text-sm px-0.5">›</span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
