export type Spot =
  "films" | "podcasts" | "activities" | "weigh-ins" | "spare-one" | "spare-two";

export const spotColour = (spot: Spot): string => `var(--spot-${spot})`;

export const deepSpotColour = (spot: Spot): string =>
  `var(--spot-${spot}-deep)`;

export const onSpotColour = (spot: Spot): string => `var(--spot-${spot}-on)`;

const ink = "#0B0B0B";

export const colours = {
  ground: "#FFFFFF",
  ink,
  muted: "#55555A",
  wash: "#EEEEEE",

  spotFilms: "#FFCC00",
  spotFilmsDeep: "#A38300",
  spotFilmsOn: ink,
  spotPodcasts: "#00A3E0",
  spotPodcastsDeep: "#0090C6",
  spotPodcastsOn: ink,
  spotActivities: "#FF3D9A",
  spotActivitiesDeep: "#FF1E8A",
  spotActivitiesOn: ink,
  spotWeighIns: "#7AB800",
  spotWeighInsDeep: "#629400",
  spotWeighInsOn: ink,
  spotSpareOne: "#FF6A13",
  spotSpareOneDeep: "#E95600",
  spotSpareOneOn: ink,
  spotSpareTwo: "#9B8CFF",
  spotSpareTwoDeep: "#806DFF",
  spotSpareTwoOn: ink,
} as const;

const spotHexes: Record<Spot, string> = {
  films: colours.spotFilms,
  podcasts: colours.spotPodcasts,
  activities: colours.spotActivities,
  "weigh-ins": colours.spotWeighIns,
  "spare-one": colours.spotSpareOne,
  "spare-two": colours.spotSpareTwo,
};

export const spotHex = (spot: Spot): string => spotHexes[spot];
