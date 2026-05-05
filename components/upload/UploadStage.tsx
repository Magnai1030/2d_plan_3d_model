'use client';
import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { useEditorStore } from '@/store/editorStore';
import { UploadZone } from './UploadZone';
import { ScaleCalibration } from './ScaleCalibration';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { detectWalls } from '@/lib/edgeDetection';
import { WallLine } from '@/types';
import { generateId } from '@/lib/fabricHelpers';

type UploadSubStage = 'drop' | 'calibrate' | 'ready';

export function UploadStage() {
  const { uploadedImage, setDetectedLines, setImageNaturalSize, setStage } = useAppStore();
  const { resetToDetected } = useEditorStore();
  const [subStage, setSubStage] = useState<UploadSubStage>('drop');
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (uploadedImage && subStage === 'drop') setSubStage('calibrate');
  }, [uploadedImage, subStage]);

  const handleCalibrated = () => setSubStage('ready');

  const handleDetect = async () => {
    if (!uploadedImage || !imgRef.current) return;
    setDetecting(true);
    setDetectError(null);
    try {
      const img = imgRef.current;
      setImageNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
      const detected = await detectWalls(img, img.naturalWidth, img.naturalHeight);
      const walls: WallLine[] = detected.map((l) => ({
        id: generateId(),
        x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2,
        thickness: 0.2,
        type: 'exterior',
      }));
      setDetectedLines(detected);
      resetToDetected(walls);
    } catch (e) {
      console.error(e);
      setDetectError('Detection failed — you can draw walls manually in the editor.');
    }
    setDetecting(false);
  };

  return (
    <div className="flex flex-col items-center gap-8 max-w-3xl mx-auto py-12 px-6 w-full">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-foreground">Upload Floor Plan</h1>
        <p className="text-muted-foreground text-sm mt-1">Import a floor plan image to start editing</p>
      </div>

      {subStage === 'drop' && <UploadZone />}

      {subStage !== 'drop' && uploadedImage && (
        <>
          {subStage === 'calibrate' && (
            <div className="w-full">
              <h2 className="text-lg font-medium text-foreground mb-3">Scale Calibration</h2>
              <ScaleCalibration onCalibrated={handleCalibrated} />
            </div>
          )}

          {subStage === 'ready' && (
            <div className="w-full flex flex-col gap-4">
              <div className="relative border border-border rounded-lg overflow-hidden bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={uploadedImage}
                  alt="Floor plan"
                  className="w-full max-h-[500px] object-contain opacity-80"
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1">
                  {detectError && <span className="text-sm text-destructive">{detectError}</span>}
                </div>
                <Button variant="outline" onClick={handleDetect} disabled={detecting}>
                  {detecting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Detecting...
                    </>
                  ) : 'Detect Walls'}
                </Button>
                <Button onClick={() => setStage('editor')}>
                  Open Editor
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {uploadedImage && subStage === 'ready' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={imgRef} src={uploadedImage} alt="" className="hidden" crossOrigin="anonymous" />
      )}
    </div>
  );
}
