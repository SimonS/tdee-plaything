import type { JSX } from "react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { SpotBlock } from "../spot-block/spot-block";
import { display } from "../typography/display.module.css";
import { title } from "./title-style.module.css";
import { band, block } from "./writing-band.module.css";

const verbs: Record<Post["kind"], string> = {
  article: "Wrote",
  link: "Linked",
  note: "Noted",
};

export const WritingBand = ({
  posts,
}: {
  posts: Post[];
}): JSX.Element | null =>
  posts.length > 0 ? (
    <div className={band}>
      {posts.map(({ kind, name, address, date }) => (
        <SpotBlock
          key={address}
          as="a"
          spot="writing"
          href={address}
          className={block}
        >
          <Credits items={[verbs[kind], dateCredit(date)]} />
          <h2 className={`${display} ${title} ${underlineOnHover}`}>{name}</h2>
        </SpotBlock>
      ))}
    </div>
  ) : null;
