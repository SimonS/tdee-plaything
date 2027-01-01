import type { JSX } from "react";
import type { Tag } from "@tdee/data-wranglers/src/writing";
import type { CreditLink } from "../credits/credit-links";
import { sectionHref } from "../nav/nav";
import { LinkedMasthead, allTags } from "./linked-masthead";

const sectionLinks = new Map<string, CreditLink>([
  [
    "running",
    {
      name: "Runs in Activities",
      address: sectionHref("activities"),
      spot: "activities",
    },
  ],
]);

export const TagMasthead = ({ tag }: { tag: Tag }): JSX.Element => {
  const sectionLink = sectionLinks.get(tag.slug);
  return (
    <LinkedMasthead
      title={tag.name}
      label="Related pages"
      links={sectionLink ? [allTags, sectionLink] : [allTags]}
    />
  );
};
