"use server"

import { getDb, schema } from "@/db"
import { isLocale } from "@/i18n/config"
import { and, eq } from "drizzle-orm"
import { z } from "zod"

import {
  refreshPortfolio,
  type ActionResult,
} from "@/features/admin/lib/actions"
import { requireAdmin } from "@/features/admin/lib/session"
import {
  getDefaultTemplate,
  getSeoPage,
  type SeoPageId,
} from "@/features/seo/lib/pages"
import {
  SITE_SEO_FIELDS,
  SITE_SEO_VARIABLES,
  type SiteSeoKey,
} from "@/features/seo/lib/site"
import { findUnknownVariables } from "@/features/seo/lib/template"

const entrySchema = z.object({
  locale: z.string().refine(isLocale),
  title: z.string().trim().max(200),
  description: z.string().trim().max(500),
})

const inputSchema = z.object({
  page: z.string(),
  entries: z.array(entrySchema).min(1),
})

export type SaveSeoPageInput = z.input<typeof inputSchema>

/**
 * Saves the templates of one page, for each of its languages. A template
 * equal to the default is stored as no row, so later changes to the
 * defaults still reach it.
 */
export async function saveSeoPageAction(
  input: SaveSeoPageInput
): Promise<ActionResult> {
  await requireAdmin()

  const parsed = inputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid input." }

  const page = getSeoPage(parsed.data.page)
  if (!page) return { ok: false, error: "Unknown page." }

  const fieldErrors: Record<string, string> = {}
  for (const entry of parsed.data.entries) {
    if (!page.locales.includes(entry.locale)) {
      return { ok: false, error: "Unknown language for this page." }
    }
    for (const field of ["title", "description"] as const) {
      const unknown = findUnknownVariables(entry[field], page.variables)
      if (unknown.length > 0) {
        fieldErrors[`${entry.locale}.${field}`] =
          `Not available on this page: ${unknown.map((key) => `{${key}}`).join(", ")}`
      }
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    }
  }

  const db = getDb()
  await db.transaction(async (tx) => {
    for (const entry of parsed.data.entries) {
      const fallback = getDefaultTemplate(page.id as SeoPageId, entry.locale)
      const key = and(
        eq(schema.seoPage.page, page.id),
        eq(schema.seoPage.locale, entry.locale)
      )
      const isDefault =
        (entry.title || fallback.title) === fallback.title &&
        (entry.description || fallback.description) === fallback.description

      if (isDefault) {
        await tx.delete(schema.seoPage).where(key)
        continue
      }

      await tx
        .insert(schema.seoPage)
        .values({
          page: page.id,
          locale: entry.locale,
          title: entry.title,
          description: entry.description,
        })
        .onConflictDoUpdate({
          target: [schema.seoPage.page, schema.seoPage.locale],
          set: { title: entry.title, description: entry.description },
        })
    }
  })

  refreshPortfolio("/admin/seo")
  return { ok: true }
}

const siteSeoSchema = z.partialRecord(
  z.enum(SITE_SEO_FIELDS.map((field) => field.key)),
  z.string().trim().max(2000)
)

/** Saves the site-wide texts; empty fields and defaults are not stored. */
export async function saveSiteSeoAction(
  values: Partial<Record<SiteSeoKey, string>>
): Promise<ActionResult> {
  await requireAdmin()

  const parsed = siteSeoSchema.safeParse(values)
  if (!parsed.success) return { ok: false, error: "Invalid input." }

  const fieldErrors: Record<string, string> = {}
  const stored: Partial<Record<SiteSeoKey, string>> = {}
  for (const field of SITE_SEO_FIELDS) {
    const value = parsed.data[field.key] ?? ""
    const unknown = findUnknownVariables(value, SITE_SEO_VARIABLES)
    if (unknown.length > 0) {
      fieldErrors[field.key] =
        `Not available here: ${unknown.map((key) => `{${key}}`).join(", ")}`
    }
    if (value && value !== field.default) stored[field.key] = value
  }
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    }
  }

  await getDb()
    .update(schema.siteSettings)
    .set({ siteSeo: stored })
    .where(eq(schema.siteSettings.id, 1))

  refreshPortfolio("/admin/seo")
  return { ok: true }
}
