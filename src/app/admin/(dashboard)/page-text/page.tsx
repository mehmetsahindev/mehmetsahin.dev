import type { Metadata } from "next"
import type { Locale } from "@/i18n/config"

import { SITE_URL } from "@/config/site"
import {
  AdminPage,
  AdminPageHeader,
} from "@/features/admin/components/admin-page"
import { requireAdmin } from "@/features/admin/lib/session"
import { SeoPageCard } from "@/features/admin/page-text/seo-page-card"
import { SiteSeoCard } from "@/features/admin/page-text/site-seo-card"
import { getPublishedPosts } from "@/features/blog/data/queries"
import { blogPath, postPath } from "@/features/blog/lib/paths"
import {
  effectiveTemplate,
  formatPostDate,
  getPageSeo,
  getSeoOverrides,
  profileVariables,
} from "@/features/page-text/data/queries"
import {
  getDefaultTemplate,
  SEO_PAGES,
  type SeoPageId,
  type SeoVariables,
} from "@/features/page-text/lib/pages"
import { SITE_SEO_FIELDS, type SiteSeoKey } from "@/features/page-text/lib/site"
import { getProfile, getSiteSettings } from "@/features/portfolio/data/queries"

export const metadata: Metadata = { title: "Page text" }

const HOST = new URL(SITE_URL).host

function pathFor(page: SeoPageId, locale: Locale, slug?: string) {
  switch (page) {
    case "home":
      return "/"
    case "blog":
      return blogPath(locale)
    case "blogPost":
      return slug ? postPath(locale, slug) : `${blogPath(locale)}/example-post`
    case "bookmarks":
      return "/bookmarks"
    case "notFound":
      return "/a-missing-page"
  }
}

export default async function AdminPageTextPage() {
  await requireAdmin()

  const [overrides, profile, settings, home, blog, bookmarks] =
    await Promise.all([
      getSeoOverrides(),
      getProfile(),
      getSiteSettings(),
      getPageSeo("home", "en"),
      getPageSeo("blog", "en"),
      getPageSeo("bookmarks", "en"),
    ])
  const latestPosts = Object.fromEntries(
    await Promise.all(
      (["en", "tr"] as const).map(
        async (locale) =>
          [locale, (await getPublishedPosts(locale))[0]] as const
      )
    )
  )
  const base = profileVariables(profile)

  return (
    <AdminPage className="max-w-3xl">
      <AdminPageHeader
        title="Page text"
        description="Titles and descriptions for search and sharing, page headings, and the texts read by apps and AI tools."
      />

      {SEO_PAGES.map((page) => {
        const byLocale = <T,>(fn: (locale: Locale) => T) =>
          Object.fromEntries(page.locales.map((locale) => [locale, fn(locale)]))

        const samples = byLocale<SeoVariables>((locale) => {
          if (page.id !== "blogPost") return base
          const post = latestPosts[locale]
          return {
            ...base,
            postTitle: post?.title ?? "Example post title",
            postSummary:
              post?.summary ?? "A short summary of the post goes here.",
            postDate: formatPostDate(
              post?.publishedAt ?? new Date().toISOString(),
              locale
            ),
          }
        })

        return (
          <SeoPageCard
            key={page.id}
            pageId={page.id}
            initial={byLocale((locale) =>
              effectiveTemplate(overrides, page.id, locale)
            )}
            defaults={byLocale((locale) => getDefaultTemplate(page.id, locale))}
            samples={samples}
            urls={byLocale(
              (locale) =>
                HOST +
                pathFor(page.id, locale, latestPosts[locale]?.slug).replace(
                  /\/$/,
                  ""
                )
            )}
            sampleNote={
              page.id === "blogPost"
                ? "The preview uses the latest published post in each language."
                : undefined
            }
            descriptionFallback={
              page.id === "home" ? undefined : home.description
            }
          />
        )
      })}

      <SiteSeoCard
        initial={
          Object.fromEntries(
            SITE_SEO_FIELDS.map((field) => [
              field.key,
              settings.siteSeo[field.key] ?? "",
            ])
          ) as Record<SiteSeoKey, string>
        }
        sample={base}
        descriptions={{
          home: home.description,
          blog: blog.description,
          bookmarks: bookmarks.description,
        }}
      />
    </AdminPage>
  )
}
