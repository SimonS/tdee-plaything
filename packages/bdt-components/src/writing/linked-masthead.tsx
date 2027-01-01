import type { JSX } from "react";
import { CreditLinks, type CreditLink } from "../credits/credit-links";
import { Masthead } from "../masthead/masthead";
import { linkedMasthead } from "./linked-masthead.module.css";

interface LinkedMastheadProps {
  title: string;
  label: string;
  links: CreditLink[];
}

export const allTags: CreditLink = { name: "All tags", address: "/tags/" };

export const LinkedMasthead = ({
  title,
  label,
  links,
}: LinkedMastheadProps): JSX.Element => (
  <div className={linkedMasthead}>
    <Masthead title={title} />
    <CreditLinks label={label} links={links} />
  </div>
);
