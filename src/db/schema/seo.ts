import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core"

/**
 * Title and description templates edited in the admin, one row per page and
 * language. Pages without a row use the defaults in
 * `src/features/seo/lib/pages.ts`; an empty field falls back the same way.
 */
export const seoPage = pgTable(
  "seo_page",
  {
    page: text("page").notNull(),
    locale: text("locale").notNull(),
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.page, table.locale] })]
)
