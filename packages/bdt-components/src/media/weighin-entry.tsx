import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { formatDate } from "../dates/format-date";
import { Weighin } from "@tdee/types/src/bdt";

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
                <time
                  key="date"
                  className="dt-published"
                  dateTime={weighin.weighinTime}
                >
                  {formatDate(weighin.weighinTime)}
                </time>,
                `${weighin.bodyFatPercentage}% body fat`,
              ]}
            />
          </div>
        </div>
        <div style={{ maxWidth: "154px" }} />
      </div>
    </article>
  );
};
