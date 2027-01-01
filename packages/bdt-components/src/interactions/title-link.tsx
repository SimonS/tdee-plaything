import type { JSX, ReactNode } from "react";
import { titleLink } from "./title-link.module.css";
import { underlineOnHover } from "./underline-on-hover.module.css";

interface TitleLinkProps {
  address: string;
  children: ReactNode;
}

export const TitleLink = ({
  address,
  children,
}: TitleLinkProps): JSX.Element => (
  <a className={titleLink} href={address}>
    <span className={underlineOnHover}>{children}</span>
  </a>
);
