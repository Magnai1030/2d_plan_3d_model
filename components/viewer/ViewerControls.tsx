'use client';
import { useEditorStore } from '@/store/editorStore';
import { Slider } from '@/components/ui/Slider';
import { Button } from '@/components/ui/button';

interface Props {
  onTopView: () => void;
  onPerspectiveView: () => void;
  showCeiling: boolean;
  onToggleCeiling: () => void;
}

export function ViewerControls({ onTopView, onPerspectiveView, showCeiling, onToggleCeiling }: Props) {
  const { wallHeight, setWallHeight, showFurniture, setShowFurniture, showFloor, setShowFloor } = useEditorStore();

  return (
    <div className="p-3 flex flex-col gap-4">
      <div>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Camera</h3>
        <div className="flex flex-col gap-1.5">
          <Button variant="outline" size="sm" onClick={onPerspectiveView}>Perspective View</Button>
          <Button variant="outline" size="sm" onClick={onTopView}>Top-Down View</Button>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Dimensions</h3>
        <Slider
          label="Wall Height"
          value={wallHeight}
          min={2.0}
          max={4.0}
          step={0.1}
          unit="m"
          onChange={setWallHeight}
        />
      </div>

      <div>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Visibility</h3>
        <div className="flex flex-col gap-2">
          {[
            { label: 'Furniture', value: showFurniture, set: setShowFurniture },
            { label: 'Floor', value: showFloor, set: setShowFloor },
            { label: 'Ceiling', value: showCeiling, set: onToggleCeiling },
          ].map(({ label, value, set }) => (
            <label key={label} className="flex items-center gap-2 cursor-pointer">
              <div
                onClick={() => (set as (v: boolean) => void)(!value)}
                className={`w-8 h-4 rounded-full transition-colors flex-shrink-0 flex items-center
                  ${value ? 'bg-primary' : 'bg-muted-foreground/40'}`}
              >
                <span className={`w-3 h-3 bg-background rounded-full transition-transform mx-0.5 ${value ? 'translate-x-4' : ''}`} />
              </div>
              <span className="text-sm text-foreground">{label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
