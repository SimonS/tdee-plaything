import type { JSX } from "react";
import type { LifelogItem, Weighin } from "@tdee/types/src/bdt";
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

  const wideKind = lead.kind === "weighin" ? "activity" : "weighin";
  return (
    <div>
      <LogTile item={lead} weighins={weighins} place="lead" />
      <div className={row}>
        {rest.map((item, i) => (
          <LogTile
            key={i}
            item={item}
            weighins={weighins}
            place={item.kind === wideKind ? "wideOnPhone" : "halfOnPhone"}
          />
        ))}
      </div>
    </div>
  );
};
