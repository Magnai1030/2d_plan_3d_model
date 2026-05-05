'use client';
import { useState } from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { FURNITURE_LIBRARY } from '@/types';
import { FurnitureItem, FurnitureType } from '@/types';
import { generateId } from '@/lib/fabricHelpers';

interface Props {
  canvasCenter: { x: number; y: number };
  onPlaceFurniture: (item: FurnitureItem) => void;
}

export function FurniturePanel({ canvasCenter, onPlaceFurniture }: Props) {
  const [open, setOpen] = useState(false);
  const { addFurniture } = useEditorStore();

  const place = (type: FurnitureType) => {
    const lib = FURNITURE_LIBRARY.find((f) => f.type === type)!;
    const item: FurnitureItem = {
      id: generateId(),
      type,
      x: canvasCenter.x,
      y: canvasCenter.y,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      widthM: lib.widthM,
      depthM: lib.depthM,
      heightM: lib.heightM,
    };
    addFurniture(item);
    onPlaceFurniture(item);
  };

  return (
    <div className="border-t border-border bg-card">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
      >
        <span className="font-medium">Furniture Library</span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="p-3 grid grid-cols-5 gap-2 border-t border-border max-h-40 overflow-y-auto">
          {FURNITURE_LIBRARY.map((item) => (
            <button
              key={item.type}
              onClick={() => place(item.type)}
              title={item.label}
              className="flex flex-col items-center gap-1 p-2 rounded hover:bg-muted transition-colors group"
            >
              <div className="w-12 h-12 flex items-center justify-center bg-muted rounded">
                <Image
                  src={`/furniture/${item.type}.svg`}
                  alt={item.label}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
              <span className="text-[10px] text-muted-foreground group-hover:text-foreground text-center leading-tight">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
