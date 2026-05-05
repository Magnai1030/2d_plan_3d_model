'use client';
import { useRef, useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/store/appStore';
import { createCalibration, distanceBetweenPoints } from '@/lib/scaleUtils';
import { Button } from '@/components/ui/button';

interface Props {
  onCalibrated: () => void;
}

export function ScaleCalibration({ onCalibrated }: Props) {
  const { uploadedImage, setCalibration } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [realLength, setRealLength] = useState('5');
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (points.length >= 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
    }
    if (points.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      ctx.lineTo(points[1].x, points[1].y);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(points[1].x, points[1].y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
    }
  }, [points, imgLoaded]);

  useEffect(() => {
    if (!uploadedImage) return;
    const img = new Image();
    img.src = uploadedImage;
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxW = canvas.parentElement?.clientWidth || 800;
      const scale = Math.min(maxW / img.naturalWidth, 500 / img.naturalHeight, 1);
      canvas.width = img.naturalWidth * scale;
      canvas.height = img.naturalHeight * scale;
      setImgLoaded(true);
    };
  }, [uploadedImage]);

  useEffect(() => { drawCanvas(); }, [drawCanvas]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (points.length < 2) {
      setPoints((p) => [...p, { x, y }]);
    } else {
      setPoints([{ x, y }]);
    }
  };

  const pixelDist =
    points.length === 2
      ? distanceBetweenPoints(points[0].x, points[0].y, points[1].x, points[1].y)
      : 0;

  const handleConfirm = () => {
    if (pixelDist === 0 || !realLength) return;
    setCalibration(createCalibration(pixelDist, parseFloat(realLength)));
    onCalibrated();
  };

  const handleSkip = () => {
    // Default: 100px = 1m
    setCalibration(createCalibration(100, 1));
    onCalibrated();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Click two points on the image to draw a line, then enter its real-world length.
      </p>
      <div className="overflow-auto border border-border rounded-lg">
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          className="cursor-crosshair block"
        />
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-muted-foreground text-sm whitespace-nowrap">Line length =</span>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={realLength}
            onChange={(e) => setRealLength(e.target.value)}
            className="w-24 bg-background border border-input rounded px-2 py-1 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <span className="text-muted-foreground text-sm">meters</span>
        </div>
        {pixelDist > 0 && (
          <span className="text-muted-foreground/60 text-xs">{pixelDist.toFixed(0)}px</span>
        )}
        <Button
          disabled={pixelDist === 0}
          onClick={handleConfirm}
        >
          Set Scale
        </Button>
        <Button variant="ghost" size="sm" onClick={handleSkip}>
          Skip (default)
        </Button>
      </div>
    </div>
  );
}
