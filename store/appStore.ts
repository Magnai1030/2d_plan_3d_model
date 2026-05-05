import { create } from 'zustand';
import { AppStage, ScaleCalibration } from '@/types';

interface AppStore {
  stage: AppStage;
  uploadedImage: string | null; // base64 or object URL
  imageNaturalSize: { width: number; height: number } | null;
  detectedLines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  calibration: ScaleCalibration | null;
  setStage: (stage: AppStage) => void;
  setUploadedImage: (image: string) => void;
  setImageNaturalSize: (size: { width: number; height: number }) => void;
  setDetectedLines: (lines: Array<{ x1: number; y1: number; x2: number; y2: number }>) => void;
  setCalibration: (calibration: ScaleCalibration) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  stage: 'upload',
  uploadedImage: null,
  imageNaturalSize: null,
  detectedLines: [],
  calibration: null,
  setStage: (stage) => set({ stage }),
  setUploadedImage: (image) => set({ uploadedImage: image }),
  setImageNaturalSize: (size) => set({ imageNaturalSize: size }),
  setDetectedLines: (lines) => set({ detectedLines: lines }),
  setCalibration: (calibration) => set({ calibration }),
}));
