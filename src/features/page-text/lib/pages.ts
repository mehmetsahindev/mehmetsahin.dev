import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config"
import { getMessages } from "@/i18n/messages"

/** Placeholders usable in page text templates. */
export const SEO_VARIABLES = {
  name: { label: "Display name from the profile" },
  jobTitle: { label: "Job title from the profile" },
  postTitle: { label: "Title of the post" },
  postSummary: { label: "Summary of the post" },
  postDate: { label: "Publish date of the post" },
} as const

export type SeoVariable = keyof typeof SEO_VARIABLES
export type SeoVariables = Partial<Record<SeoVariable, string>>

/** Search and sharing texts, then the heading shown on the page. */
export const PAGE_TEXT_FIELDS = [
  "title",
  "description",
  "tagline",
  "heading",
  "intro",
] as const

export type PageTextField = (typeof PAGE_TEXT_FIELDS)[number]
export type SeoTemplate = Record<PageTextField, string>

/** The fields shown on the page itself, for pages that have a heading. */
export const ON_PAGE_FIELDS = ["tagline", "heading", "intro"] as const

function texts(values: Partial<SeoTemplate>): SeoTemplate {
  return {
    title: "",
    description: "",
    tagline: "",
    heading: "",
    intro: "",
    ...values,
  }
}

export type SeoPageConfig = {
  id: string
  label: string
  /** Shown in the admin next to the label. */
  path: string
  locales: readonly Locale[]
  variables: readonly SeoVariable[]
  /** Whether the page heading (tagline, heading, intro) is editable. */
  onPage: boolean
  defaults: Partial<Record<Locale, SeoTemplate>>
}

const PROFILE_VARIABLES = ["name", "jobTitle"] as const

function blogDefaults(locale: Locale): SeoTemplate {
  const t = getMessages(locale).blog
  return texts({
    title: "Blog – {name}",
    description: t.description,
    tagline: t.tagline,
    heading: t.description,
  })
}

const POST_DEFAULT = texts({
  title: "{postTitle} – {name}",
  description: "{postSummary}",
})

const BOOKMARKS_DESCRIPTION =
  "Hand-picked articles, courses, books, and references worth your time."

/**
 * Pages whose texts can be edited in the admin, in the order they are
 * listed there. The defaults reproduce the original texts.
 */
export const SEO_PAGES = [
  {
    id: "home",
    label: "Home",
    path: "/",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    onPage: false,
    defaults: {
      en: texts({ title: "{name} – {jobTitle}", description: "{jobTitle}" }),
    },
  },
  {
    id: "blog",
    label: "Blog",
    path: "/blog",
    locales: LOCALES,
    variables: PROFILE_VARIABLES,
    onPage: true,
    defaults: { en: blogDefaults("en"), tr: blogDefaults("tr") },
  },
  {
    id: "blogPost",
    label: "Blog post",
    path: "/blog/[slug]",
    locales: LOCALES,
    variables: [...PROFILE_VARIABLES, "postTitle", "postSummary", "postDate"],
    onPage: false,
    defaults: { en: POST_DEFAULT, tr: POST_DEFAULT },
  },
  {
    id: "bookmarks",
    label: "Bookmarks",
    path: "/bookmarks",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    onPage: true,
    defaults: {
      en: texts({
        title: "Bookmarks – {name}",
        description: BOOKMARKS_DESCRIPTION,
        tagline: "Bookmarks",
        heading: "Things worth your time.",
        intro: "Hand-picked articles, courses, books, and references.",
      }),
    },
  },
  {
    id: "notFound",
    label: "Not found",
    path: "404",
    locales: [DEFAULT_LOCALE],
    variables: PROFILE_VARIABLES,
    onPage: false,
    defaults: {
      en: texts({ title: "Page Not Found – {name}" }),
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

/** Suggested lengths for the page heading, to keep the layout tidy. */
export const ON_PAGE_LIMITS = { tagline: 30, heading: 80, intro: 200 } as const
