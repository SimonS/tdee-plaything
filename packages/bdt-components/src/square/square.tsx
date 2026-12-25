import type { JSX } from "react";
import { square } from "./square.module.css";

export const Square = ({ colour }: { colour: string }): JSX.Element => (
  <span
    className={square}
    style={{ backgroundColor: colour }}
    aria-hidden="true"
  />
);
