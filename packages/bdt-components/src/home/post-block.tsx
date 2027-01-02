import type { JSX } from "react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { LinkedBlock } from "./linked-block";
import { block, text } from "./post-block.module.css";
import { titleStyle } from "./title-style";

const verbs: Record<Post["kind"], string> = {
  article: "Wrote",
  link: "Linked",
  note: "Noted",
};

export const PostBlock = ({
  post: { kind, name, address, date },
}: {
  post: Post;
}): JSX.Element => (
  <LinkedBlock
    spot="writing"
    href={address}
    type={verbs[kind]}
    date={date}
    title={name}
    titleStyle={titleStyle}
    className={block}
    textClassName={text}
  />
);
