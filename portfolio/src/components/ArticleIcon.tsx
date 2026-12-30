import { ProjectIcon } from "./ProjectIcon";
import type { Doc } from "@/lib/content";

/** An article's pixel icon, the size of an emoji in the text around it: the same
 *  on its card as on the map, so one can be found from the other. */
export function ArticleIcon({ post }: { post: Pick<Doc, "icon"> }) {
  if (!post.icon) return null;
  return (
    <span aria-hidden className="inline-block h-[1.25em] w-[1.25em] shrink-0 align-[-0.25em] [&_img]:block [&_img]:h-full [&_img]:w-full">
      <ProjectIcon project={{ icon: post.icon, emoji: "" }} size={48} />
    </span>
  );
}
