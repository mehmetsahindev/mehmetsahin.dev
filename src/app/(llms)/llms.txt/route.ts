import { LOCALE_LABELS, LOCALES } from "@/i18n/config"

import { SITE_URL } from "@/config/site"
import { markdownResponse } from "@/lib/markdown-response"
import { getPublishedPosts } from "@/features/blog/data/queries"
import { postPath } from "@/features/blog/lib/paths"
import { getSiteSeo } from "@/features/page-text/data/queries"
import { getProfile } from "@/features/portfolio/data/queries"

export const dynamic = "force-dynamic"

export async function GET() {
  const [profile, site, ...sections] = await Promise.all([
    getProfile(),
    getSiteSeo(),
    ...LOCALES.map(async (locale) => ({
      locale,
      posts: await getPublishedPosts(locale),
    })),
  ])

  const blogSections = sections
    .filter(({ posts }) => posts.length > 0)
    .map(({ locale, posts }) => {
      const lines = posts.map(
        (item) =>
          `- [${item.title}](${SITE_URL}${postPath(locale, item.slug)}.md): ${item.summary}`
      )
      return `## Blog (${LOCALE_LABELS[locale]})\n\n${lines.join("\n")}`
    })
    .join("\n\n")

  return markdownResponse(`# ${profile.displayName}

${toBlockquote(site.llmsIntro)}

- [About](${SITE_URL}/about.md): ${site.llmsAbout}
- [Experience](${SITE_URL}/experience.md): ${site.llmsExperience}
- [Education](${SITE_URL}/education.md): ${site.llmsEducation}
- [Projects](${SITE_URL}/projects.md): ${site.llmsProjects}
- [Blog](${SITE_URL}/blog.md): ${site.llmsBlog}
- [Bookmarks](${SITE_URL}/bookmarks.md): ${site.llmsBookmarks}

${blogSections}
`)
}

/** Markdown blockquote; blank lines separate paragraphs inside it. */
function toBlockquote(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => `> ${paragraph.trim().replace(/\n/g, "\n> ")}`)
    .join("\n>\n")
}
