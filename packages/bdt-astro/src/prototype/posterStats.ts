// PROTOTYPE (#303 poster tint), throwaway. Simulates build-time brightness
// normalisation: measure each poster's luminance, then derive per-poster
// filter parameters (levels stretch + gamma that centres the mean).
import sharp from "sharp";

export interface PosterStats {
  lo: number;
  hi: number;
  mean: number;
  exponent: number;
  ms: number;
  failed?: string;
}

const cache = new Map<string, Promise<PosterStats>>();

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const measure = async (url: string): Promise<PosterStats> => {
  const started = performance.now();
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const pixels = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize(64, 64, { fit: "fill" })
      .greyscale()
      .raw()
      .toBuffer();
    const sorted = [...pixels].sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.02)] / 255;
    const hi = sorted[Math.floor(sorted.length * 0.98)] / 255;
    const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length / 255;
    const range = Math.max(hi - lo, 0.05);
    const stretchedMean = clamp((mean - lo) / range, 0.01, 0.99);
    const exponent = clamp(Math.log(0.5) / Math.log(stretchedMean), 0.4, 2.5);
    return { lo, hi, mean, exponent, ms: performance.now() - started };
  } catch (error) {
    return {
      lo: 0,
      hi: 1,
      mean: 0.5,
      exponent: 1,
      ms: performance.now() - started,
      failed: String(error),
    };
  }
};

export const posterStats = (url: string): Promise<PosterStats> => {
  if (!cache.has(url)) cache.set(url, measure(url));
  return cache.get(url)!;
};
