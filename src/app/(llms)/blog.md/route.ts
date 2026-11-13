import { LOCALE_LABELS, LOCALES } from "@/i18n/config"

import { SITE_URL } from "@/config/site"
import { markdownResponse } from "@/lib/markdown-response"
import { getPublishedPosts } from "@/features/blog/data/queries"
import { postPath } from "@/features/blog/lib/paths"
import { getSiteSeo } from "@/features/page-text/data/queries"

export const dynamic = "force-dynamic"

export async function GET() {
  const [site, ...sections] = await Promise.all([
    getSiteSeo(),
    ...LOCALES.map(async (locale) => ({
      locale,
      posts: await getPublishedPosts(locale),
    })),
  ])

  return markdownResponse(`# Blog

> ${site.blogMdIntro}

Each link below returns the full post as Markdown. Drop the \`.md\` extension for the web page.

${sections
  .filter(({ posts }) => posts.length > 0)
  .map(
    ({ locale, posts }) => `## ${LOCALE_LABELS[locale]} (${posts.length})

${posts
  .map(
    (item) =>
      `- [${item.title}](${SITE_URL}${postPath(locale, item.slug)}.md) (${item.publishedAt}): ${item.summary}`
  )
  .join("\n")}`
  )
  .join("\n\n")}
`)
}
