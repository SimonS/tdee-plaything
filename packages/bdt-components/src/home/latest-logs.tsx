import type { JSX } from "react";
import type { LifelogItem, Weighin } from "@tdee/types/src/bdt";
import { isActivity, isWeighin } from "@tdee/data-wranglers/src/entry-kinds";
import { row } from "./latest-logs.module.css";
import { LogTile } from "./log-tile";

interface LatestLogsProps {
  latest: LifelogItem[];
  weighins: Weighin[];
}

export const LatestLogs = ({
  latest,
  weighins,
}: LatestLogsProps): JSX.Element | null => {
  const [lead, ...rest] = latest;
  if (!lead) return null;

  const isWide = isWeighin(lead.entry) ? isActivity : isWeighin;
  return (
    <div>
      <LogTile item={lead} weighins={weighins} place="lead" />
      <div className={row}>
        {rest.map((item, i) => (
          <LogTile
            key={i}
            item={item}
            weighins={weighins}
            place={isWide(item.entry) ? "wideOnPhone" : "halfOnPhone"}
          />
        ))}
      </div>
    </div>
  );
};
