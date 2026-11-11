import "server-only"

import { unstable_cache } from "next/cache"
import { getDb, schema } from "@/db"
import { DEFAULT_LOCALE, LOCALE_TAGS, type Locale } from "@/i18n/config"

import {
  getProfile,
  getSiteSettings,
  PORTFOLIO_TAG,
} from "@/features/portfolio/data/queries"
import type { ProfileData } from "@/features/portfolio/data/types"

import {
  DESCRIPTION_FALLBACK_PAGE,
  getDefaultTemplate,
  type SeoPageId,
  type SeoTemplate,
  type SeoVariables,
} from "../lib/pages"
import { SITE_SEO_FIELDS, type SiteSeoKey } from "../lib/site"
import { renderTemplate } from "../lib/template"

/** Saved templates keyed by `${page}:${locale}`. */
export const getSeoOverrides = unstable_cache(
  async (): Promise<Record<string, SeoTemplate>> => {
    const rows = await getDb().select().from(schema.seoPage)
    return Object.fromEntries(
      rows.map((row) => [
        `${row.page}:${row.locale}`,
        { title: row.title, description: row.description },
      ])
    )
  },
  ["seo-pages"],
  { tags: [PORTFOLIO_TAG] }
)

/** The template in use: the saved one, with empty fields from the default. */
export function effectiveTemplate(
  overrides: Record<string, SeoTemplate>,
  page: SeoPageId,
  locale: Locale
): SeoTemplate {
  const fallback = getDefaultTemplate(page, locale)
  const saved = overrides[`${page}:${locale}`]
  return {
    title: saved?.title.trim() || fallback.title,
    description: saved?.description.trim() || fallback.description,
  }
}

export function profileVariables(profile: ProfileData): SeoVariables {
  return {
    name: profile.displayName,
    jobTitle: profile.jobTitle,
  }
}

export function formatPostDate(publishedAt: string, locale: Locale) {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(publishedAt))
}

/** Rendered title and description of a page. */
export async function getPageSeo(
  page: SeoPageId,
  locale: Locale,
  variables: SeoVariables = {}
): Promise<SeoTemplate> {
  const [overrides, profile] = await Promise.all([
    getSeoOverrides(),
    getProfile(),
  ])
  const template = effectiveTemplate(overrides, page, locale)
  const values = { ...profileVariables(profile), ...variables }
  const title = renderTemplate(template.title, values)
  const description = renderTemplate(template.description, values)

  if (!description && page !== DESCRIPTION_FALLBACK_PAGE) {
    const home = await getPageSeo(DESCRIPTION_FALLBACK_PAGE, DEFAULT_LOCALE)
    return { title, description: home.description }
  }

  return { title, description }
}

/** Manifest and llms.txt texts, with the defaults filled in. */
export async function getSiteSeo(): Promise<Record<SiteSeoKey, string>> {
  const [settings, profile, home] = await Promise.all([
    getSiteSettings(),
    getProfile(),
    getPageSeo(DESCRIPTION_FALLBACK_PAGE, DEFAULT_LOCALE),
  ])
  const values = profileVariables(profile)

  return Object.fromEntries(
    SITE_SEO_FIELDS.map((field) => [
      field.key,
      renderTemplate(
        settings.siteSeo[field.key]?.trim() || field.default,
        values,
        { multiline: field.keepParagraphs }
      ) || home.description,
    ])
  ) as Record<SiteSeoKey, string>
}
