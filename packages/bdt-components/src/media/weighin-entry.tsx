import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { Weighin } from "@tdee/types/src/bdt";

interface WeighinProps {
  weighin: Weighin;
}

export const WeighinEntry = ({ weighin }: WeighinProps): JSX.Element => {
  return (
    <article className="sidebar right">
      <div>
        <div>
          <div className="h-entry stack compressed">
            <header>
              <h2>Weighed in at {weighin.weight} kg</h2>
            </header>
            <Credits
              items={[
                dateCredit(weighin.weighinTime),
                `${weighin.bodyFatPercentage}% body fat`,
              ]}
            />
          </div>
        </div>
        <div
          // Stryker disable next-line ObjectLiteral,StringLiteral: visual only
          style={{ maxWidth: "154px" }}
        />
      </div>
    </article>
  );
};
