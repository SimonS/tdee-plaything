import type { JSX, ReactNode } from "react";
import * as layoutStyles from "./stack.module.css";

interface StackProps {
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  compressed?: boolean;
  children: ReactNode;
}

const Stack = ({
  as = "div",
  className,
  // Stryker disable next-line BooleanLiteral: visual only
  compressed = false,
  children,
}: StackProps): JSX.Element => {
  const Tag = as;

  return (
    <Tag
      // Stryker disable next-line StringLiteral: visual only
      className={`${layoutStyles.stack} ${
        // Stryker disable next-line StringLiteral: visual only
        compressed ? layoutStyles.compressed : ""
      } ${className}`}
    >
      {children}
    </Tag>
  );
};

export default Stack;
