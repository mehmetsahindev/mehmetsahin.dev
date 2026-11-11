import type { SeoVariable } from "./pages"

/** Placeholders usable in the site-wide texts. */
export const SITE_SEO_VARIABLES = [
  "name",
  "jobTitle",
] as const satisfies readonly SeoVariable[]

/**
 * Site-wide texts edited in the admin SEO section. An empty field uses
 * `default`; when that renders empty too, the home page description.
 */
export const SITE_SEO_FIELDS = [
  {
    key: "manifestName",
    label: "App name",
    description: "Shown when the site is installed on a phone or desktop.",
    default: "{name}",
    limit: 45,
    multiline: false,
    keepParagraphs: false,
  },
  {
    key: "manifestShortName",
    label: "Short app name",
    description: "Shown under the home screen icon.",
    default: "{name}",
    limit: 12,
    multiline: false,
    keepParagraphs: false,
  },
  {
    key: "manifestDescription",
    label: "App description",
    description: "Shown in install prompts and app stores.",
    default: "",
    limit: 300,
    multiline: true,
    keepParagraphs: false,
  },
  {
    key: "llmsIntro",
    label: "llms.txt introduction",
    description:
      "The summary AI tools read first at /llms.txt. A few sentences about who you are and what you do.",
    default: "",
    limit: 1000,
    multiline: true,
    keepParagraphs: true,
  },
] as const

export type SiteSeoKey = (typeof SITE_SEO_FIELDS)[number]["key"]
