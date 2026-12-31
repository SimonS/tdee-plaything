import type { JSX } from "react";
import type { Subject } from "@tdee/data-wranglers/src/writing";
import { Masthead } from "../masthead/masthead";
import { SubjectLinks } from "./subject-links";
import { writingMasthead } from "./writing-masthead.module.css";

interface WritingMastheadProps {
  title: string;
  subjects: Subject[];
}

export const WritingMasthead = ({
  title,
  subjects,
}: WritingMastheadProps): JSX.Element => (
  <div className={writingMasthead}>
    <Masthead title={title} />
    <SubjectLinks subjects={subjects} />
  </div>
);
