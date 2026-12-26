import type { LatLng } from "./decodePolyline";

export type Point = [x: number, y: number];

interface Size {
  width: number;
  height: number;
}

export const normalisePolyline = (
  points: LatLng[],
  { width, height }: Size,
): Point[] => {
  const lats = points.map(([lat]) => lat);
  const lngs = points.map(([, lng]) => lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const across = (Math.max(...lngs) - minLng) * cosLat;
  const up = maxLat - minLat;
  const fit = Math.min(width / across, height / up);
  const scale = Number.isFinite(fit) ? fit : 1;
  const left = (width - across * scale) / 2;
  const top = (height - up * scale) / 2;

  return points.map(([lat, lng]) => [
    left + (lng - minLng) * cosLat * scale,
    top + (maxLat - lat) * scale,
  ]);
};
