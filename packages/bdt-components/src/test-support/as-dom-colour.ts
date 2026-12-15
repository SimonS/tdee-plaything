export const asDomColour = (colour: string): string => {
  const probe = document.createElement("span");
  probe.style.color = colour;
  return probe.style.color;
};
