import type {
  ComponentPropsWithoutRef,
  CSSProperties,
  ElementType,
  JSX,
} from "react";
import { onSpotColour, spotColour, type Spot } from "../tokens/tokens";
import { block } from "./spot-block.module.css";

type SpotBlockProps<Tag extends ElementType> = {
  as: Tag;
  spot: Spot;
  className: string;
  style?: CSSProperties;
} & Omit<ComponentPropsWithoutRef<Tag>, "as" | "className" | "style">;

export const SpotBlock = <Tag extends ElementType>({
  as,
  spot,
  className,
  style,
  ...rest
}: SpotBlockProps<Tag>): JSX.Element => {
  const Element: ElementType = as;
  const colours = {
    "--block-spot": spotColour(spot),
    "--block-on": onSpotColour(spot),
  };
  return (
    <Element
      {...rest}
      className={`${block} ${className}`}
      style={{ ...style, ...colours }}
    />
  );
};
