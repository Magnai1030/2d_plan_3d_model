'use client';
import { useEditorStore } from '@/store/editorStore';
import { WallType } from '@/types';
import { Button } from '@/components/ui/button';

const WALL_TYPES: { value: WallType; label: string; color: string }[] = [
  { value: 'exterior', label: 'Exterior', color: '#4F8EF7' },
  { value: 'interior', label: 'Interior', color: '#7BB3F7' },
  { value: 'window', label: 'Window', color: '#AED6F1' },
  { value: 'door', label: 'Door', color: '#8B6347' },
];

export function LineProperties() {
  const { walls, furniture, selectedId, updateWall, removeFurniture, removeWall } = useEditorStore();
  const wall = walls.find((w) => w.id === selectedId);
  const item = furniture.find((f) => f.id === selectedId);

  if (!selectedId) {
    return (
      <div className="p-3 text-muted-foreground text-xs">
        Select a wall or furniture item to edit its properties.
      </div>
    );
  }

  if (wall) {
    return (
      <div className="p-3 flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Wall Properties</h3>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Type</label>
          <div className="grid grid-cols-2 gap-1">
            {WALL_TYPES.map((wt) => (
              <button
                key={wt.value}
                onClick={() => updateWall(wall.id, { type: wt.value })}
                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs border transition-colors
                  ${wall.type === wt.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-muted-foreground'}`}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: wt.color }} />
                {wt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Thickness (m)</label>
          <input
            type="number"
            min="0.05"
            max="1"
            step="0.05"
            value={wall.thickness}
            onChange={(e) => updateWall(wall.id, { thickness: parseFloat(e.target.value) || 0.2 })}
            className="bg-background border border-input rounded px-2 py-1 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring w-full"
          />
        </div>

        <Button variant="destructive" size="sm" onClick={() => removeWall(wall.id)}>
          Delete Wall
        </Button>
      </div>
    );
  }

  if (item) {
    return (
      <div className="p-3 flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Furniture</h3>
        <p className="text-foreground text-sm capitalize">{item.type.replace(/-/g, ' ')}</p>
        <Button variant="destructive" size="sm" onClick={() => removeFurniture(item.id)}>
          Remove Item
        </Button>
      </div>
    );
  }

  return null;
}
