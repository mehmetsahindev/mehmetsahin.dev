import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config"
import { getMessages } from "@/i18n/messages"

/** Placeholders usable in title and description templates. */
export const SEO_VARIABLES = {
  name: { label: "Display name from the profile" },
  jobTitle: { label: "Job title from the profile" },
  postTitle: { label: "Title of the post" },
  postSummary: { label: "Summary of the post" },
  postDate: { label: "Publish date of the post" },
} as const

export type SeoVariable = keyof typeof SEO_VARIABLES
export type SeoVariables = Partial<Record<SeoVariable, string>>

export type SeoTemplate = { title: string; description: string }

export type SeoPageConfig = {
  id: string
  label: string
  /** Shown in the admin next to the label. */
  path: string
  locales: readonly Locale[]
  variables: readonly SeoVariable[]
  defaults: Partial<Record<Locale, SeoTemplate>>
}

const PROFILE_VARIABLES = ["name", "jobTitle"] as const

function blogDefaults(locale: Locale): SeoTemplate {
  return {
    title: "Blog – {name}",
    description: getMessages(locale).blog.description,
  }
}

const POST_DEFAULT: SeoTemplate = {
  title: "{postTitle} – {name}",
  description: "{postSummary}",
}

/**
 * Pages whose title and description can be edited in the admin, in the
 * order they are listed there. The defaults reproduce the original texts.
 */
export const SEO_PAGES = [
  {
    id: "home",
    label: "Home",
    path: "/",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    defaults: {
      en: { title: "{name} – {jobTitle}", description: "{jobTitle}" },
    },
  },
  {
    id: "blog",
    label: "Blog",
    path: "/blog",
    locales: LOCALES,
    variables: PROFILE_VARIABLES,
    defaults: { en: blogDefaults("en"), tr: blogDefaults("tr") },
  },
  {
    id: "blogPost",
    label: "Blog post",
    path: "/blog/[slug]",
    locales: LOCALES,
    variables: [...PROFILE_VARIABLES, "postTitle", "postSummary", "postDate"],
    defaults: { en: POST_DEFAULT, tr: POST_DEFAULT },
  },
  {
    id: "bookmarks",
    label: "Bookmarks",
    path: "/bookmarks",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    defaults: {
      en: {
        title: "Bookmarks – {name}",
        description:
          "Hand-picked articles, courses, books, and references worth your time.",
      },
    },
  },
  {
    id: "notFound",
    label: "Not found",
    path: "404",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    defaults: {
      en: { title: "Page Not Found – {name}", description: "" },
    },
  },
] as const satisfies readonly SeoPageConfig[]

export type SeoPageId = (typeof SEO_PAGES)[number]["id"]

export function getSeoPage(id: string): SeoPageConfig | undefined {
  return SEO_PAGES.find((page) => page.id === id)
}

export function getDefaultTemplate(id: SeoPageId, locale: Locale): SeoTemplate {
  const page = getSeoPage(id)!
  return page.defaults[locale] ?? page.defaults[DEFAULT_LOCALE]!
}

/** Pages other than home use the home description when theirs is empty. */
export const DESCRIPTION_FALLBACK_PAGE: SeoPageId = "home"

/** Recommended maximum lengths before search engines truncate. */
export const SEO_LIMITS = { title: 60, description: 160 } as const
