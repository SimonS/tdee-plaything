import type { JSX } from "react";
import type { Subject } from "@tdee/data-wranglers/src/writing";
import { allTags } from "./all-tags";
import { LinkedMasthead } from "./linked-masthead";

interface WritingMastheadProps {
  title: string;
  subjects: Subject[];
}

export const WritingMasthead = ({
  title,
  subjects,
}: WritingMastheadProps): JSX.Element => (
  <LinkedMasthead
    title={title}
    label="Subjects and tags"
    links={[...subjects, allTags]}
  />
);
