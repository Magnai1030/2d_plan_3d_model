import { ScaleCalibration } from '@/types';

export function pixelsToMeters(pixels: number, calibration: ScaleCalibration): number {
  return pixels * calibration.ratio;
}

export function metersToPixels(meters: number, calibration: ScaleCalibration): number {
  return meters / calibration.ratio;
}

export function distanceBetweenPoints(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

export function createCalibration(
  pixelDistance: number,
  realWorldMeters: number
): ScaleCalibration {
  return {
    pixelDistance,
    realWorldMeters,
    ratio: realWorldMeters / pixelDistance,
  };
}
