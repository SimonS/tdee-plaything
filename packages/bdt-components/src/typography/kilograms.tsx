import type { JSX } from "react";
import { unit } from "./kilograms.module.css";

export const Kilograms = ({ weight }: { weight: number }): JSX.Element => (
  <>
    {weight.toFixed(1)} <span className={unit}>kg</span>
  </>
);
