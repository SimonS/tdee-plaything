import type { Activity } from "@tdee/types/src/bdt";

interface Amount {
  number: string;
  unit: string;
}

interface Figure {
  name: string;
  amounts: Amount[];
}

interface ActivityFigures {
  distance?: Figure;
  time?: Figure;
  pace?: Figure;
}

const METRES_PER_MILE = 1609.344;

const amount = (number: number | string, unit: string): Amount => ({
  number: String(number),
  unit,
});

const lengthOf = (seconds: number): Amount[] => {
  if (seconds < 3600)
    return [amount(Math.floor(seconds / 60), "m"), amount(seconds % 60, "s")];
  const minutes = Math.round(seconds / 60);
  return [amount(Math.floor(minutes / 60), "h"), amount(minutes % 60, "m")];
};

const minutesAndSeconds = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export const activityFigures = ({
  distanceMeters,
  movingTimeSeconds,
}: Activity): ActivityFigures => {
  const miles = distanceMeters && distanceMeters / METRES_PER_MILE;
  return {
    distance: miles
      ? { name: "Distance", amounts: [amount(miles.toFixed(2), " mi")] }
      : undefined,
    time: movingTimeSeconds
      ? { name: "Time", amounts: lengthOf(movingTimeSeconds) }
      : undefined,
    pace:
      miles && movingTimeSeconds
        ? {
            name: "Pace",
            amounts: [
              amount(
                minutesAndSeconds(Math.round(movingTimeSeconds / miles)),
                " /mi",
              ),
            ],
          }
        : undefined,
  };
};

export const writtenFigure = ({ amounts }: Figure): string =>
  amounts.map(({ number, unit }) => number + unit).join(" ");

export const activitySummary = (activity: Activity): string => {
  const { distance, time } = activityFigures(activity);
  return [distance, time]
    .filter((figure) => figure !== undefined)
    .map(writtenFigure)
    .join(" · ");
};

export const activityTypeName = ({ activityType }: Activity): string =>
  activityType.replace(/(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/g, " ");
