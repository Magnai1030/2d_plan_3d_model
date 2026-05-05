'use client';
import { useRef, useState, useCallback } from 'react';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';

export function UploadZone() {
  const { setUploadedImage, setImageNaturalSize } = useAppStore();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.type.match(/image\/(png|jpeg|jpg)/) && file.type !== 'application/pdf') return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        setImageNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
        setUploadedImage(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [setUploadedImage, setImageNaturalSize]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={`
        flex flex-col items-center justify-center gap-4 cursor-pointer
        border-2 border-dashed rounded-xl p-16 transition-colors
        ${dragging ? 'border-primary bg-primary/10' : 'border-border hover:border-muted-foreground hover:bg-muted/40'}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.pdf"
        className="hidden"
        onChange={onInputChange}
      />
      <div className="text-5xl text-muted-foreground">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="8" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2"/>
          <path d="M32 22v20M22 32h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="text-center">
        <p className="text-foreground font-medium">Drop a floor plan here</p>
        <p className="text-muted-foreground text-sm mt-1">or click to browse</p>
        <p className="text-muted-foreground/60 text-xs mt-2">PNG, JPG, PDF supported</p>
      </div>
      <Button variant="outline" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}>
        Choose File
      </Button>
    </div>
  );
}
