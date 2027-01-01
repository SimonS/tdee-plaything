import type { JSX } from "react";
import type { Tag } from "@tdee/data-wranglers/src/writing";
import { spotSectionLink } from "../nav/nav";
import { allTags } from "./all-tags";
import { LinkedMasthead } from "./linked-masthead";

const sectionLinks = new Map([["running", spotSectionLink("activities")]]);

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
