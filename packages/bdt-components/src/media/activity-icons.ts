import { barbell, bike, run, stretching, walk } from "./tabler-icons";

const icons = new Map([
  ["WeightTraining", barbell],
  ["Ride", bike],
  ["Run", run],
  ["Walk", walk],
]);

export const activityIcon = (activityType: string): string =>
  icons.get(activityType) ?? stretching;
