import type { JSX, ReactElement } from "react";
import * as layoutStyles from "./sidebar.module.css";

export type Side = "left" | "right";

const Sidebar = ({
  as = "div",
  children,
  // Stryker disable next-line StringLiteral: visual only
  side = "left",
  sideWidth,
}: {
  children: ReactElement[];
  side?: Side;
  sideWidth?: string;
  as?: keyof JSX.IntrinsicElements;
}): JSX.Element => {
  const Tag = as;
  return (
    <Tag
      // Stryker disable next-line StringLiteral: visual only
      className={`${layoutStyles.sidebar} ${
        // Stryker disable next-line ConditionalExpression,EqualityOperator,StringLiteral: visual only
        side === "left" ? layoutStyles.left : layoutStyles.right
      }`}
    >
      <div>
        {children.map((child, i) => (
          <div
            // Stryker disable next-line StringLiteral: React key; the list renders the same
            key={`sidebar-item-${i}`}
            style={
              // Stryker disable next-line ConditionalExpression,LogicalOperator: visual only
              sideWidth && ((side === "left" && i === 0) || i === 1)
                ? { maxWidth: sideWidth }
                : undefined
            }
          >
            {child}
          </div>
        ))}
      </div>
    </Tag>
  );
};

export default Sidebar;
