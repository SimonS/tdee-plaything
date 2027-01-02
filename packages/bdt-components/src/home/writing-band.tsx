import type { JSX } from "react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { PostBlock } from "./post-block";
import { band } from "./writing-band.module.css";

export const WritingBand = ({
  posts,
}: {
  posts: Post[];
}): JSX.Element | null =>
  posts.length > 0 ? (
    <div className={band}>
      {posts.map((post) => (
        <PostBlock key={post.address} post={post} />
      ))}
    </div>
  ) : null;
