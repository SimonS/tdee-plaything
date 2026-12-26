import type { Activity } from "@tdee/types/src/bdt";

interface Figure {
  name: string;
  value: string;
  unit?: string;
}

const twoDigits = (n: number): string => String(n).padStart(2, "0");

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = twoDigits(seconds % 60);
  return h > 0 ? `${h}:${twoDigits(m)}:${s}` : `${m}:${s}`;
};

export const activityFigures = ({
  distanceMeters,
  movingTimeSeconds,
}: Activity): Figure[] => {
  const kilometres = distanceMeters && distanceMeters / 1000;
  const figures: Figure[] = [];
  if (kilometres)
    figures.push({
      name: "Distance",
      value: kilometres.toFixed(2),
      unit: "km",
    });
  if (movingTimeSeconds)
    figures.push({ name: "Time", value: formatDuration(movingTimeSeconds) });
  if (kilometres && movingTimeSeconds)
    figures.push({
      name: "Pace",
      value: formatDuration(Math.round(movingTimeSeconds / kilometres)),
      unit: "/km",
    });
  return figures;
};
