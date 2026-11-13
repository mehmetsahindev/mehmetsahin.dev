"use client"

import { useState, useTransition } from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import type { SeoPageId, SeoVariables } from "@/features/page-text/lib/pages"
import {
  SITE_SEO_FIELDS,
  SITE_SEO_GROUPS,
  SITE_SEO_VARIABLES,
  type SiteSeoKey,
} from "@/features/page-text/lib/site"
import { renderTemplate } from "@/features/page-text/lib/template"

import { saveSiteSeoAction } from "./actions"

type Values = Record<SiteSeoKey, string>

/**
 * Manifest, llms.txt and Markdown page texts. Fields start empty when they
 * use the default, which is shown as the placeholder.
 */
export function SiteSeoCard({
  initial,
  sample,
  descriptions,
}: {
  initial: Values
  sample: SeoVariables
  /** Page descriptions used when a field and its default are both empty. */
  descriptions: Partial<Record<SeoPageId, string>>
}) {
  const [values, setValues] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()

  const isDirty = SITE_SEO_FIELDS.some(
    (field) => values[field.key] !== saved[field.key]
  )
  const isEmpty = SITE_SEO_FIELDS.every((field) => !values[field.key])

  const save = () => {
    startTransition(async () => {
      const result = await saveSiteSeoAction(values)
      if (result.ok) {
        // Values equal to the default are not stored; show them as empty.
        const next = Object.fromEntries(
          SITE_SEO_FIELDS.map((field) => {
            const value = values[field.key].trim()
            return [field.key, value === field.default ? "" : value]
          })
        ) as Values
        setValues(next)
        setSaved(next)
        setErrors({})
        toast.add({ type: "success", title: "Saved" })
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.add({ type: "error", title: result.error })
      }
    })
  }

  return (
    <section className="overflow-hidden rounded-xl border border-line">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-base font-medium">Site-wide</h2>
          <code className="truncate font-mono text-xs text-muted-foreground">
            manifest · /llms.txt
          </code>
        </div>
        {isDirty && !isPending && (
          <span className="text-xs text-muted-foreground">Unsaved changes</span>
        )}
      </header>

      <div className="flex flex-col gap-5 p-4">
        {SITE_SEO_GROUPS.map((group, groupIndex) => (
          <div key={group.id} className="flex flex-col gap-5">
            <div
              className={cn(
                "flex flex-col gap-0.5 border-b border-line pb-2",
                groupIndex > 0 && "mt-4"
              )}
            >
              <h3 className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                {group.label}
              </h3>
              <p className="text-xs text-muted-foreground">
                {group.description}
              </p>
            </div>
            {SITE_SEO_FIELDS.filter((field) => field.group === group.id).map(
              (field) => renderField(field)
            )}
          </div>
        ))}

        <p className="text-xs text-pretty text-muted-foreground">
          Empty fields use the text shown in grey. Variables:{" "}
          {SITE_SEO_VARIABLES.map((key, index) => (
            <span key={key}>
              {index > 0 && ", "}
              <code className="font-mono">{`{${key}}`}</code>
            </span>
          ))}
          .
        </p>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending || isEmpty}
          onClick={() =>
            setValues(
              Object.fromEntries(
                SITE_SEO_FIELDS.map((field) => [field.key, ""])
              ) as Values
            )
          }
        >
          Reset to default
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isPending || !isDirty}
          onClick={save}
        >
          {isPending && <Spinner />}
          Save
        </Button>
      </footer>
    </section>
  )

  function renderField(field: (typeof SITE_SEO_FIELDS)[number]) {
    const fallback =
      renderTemplate(field.default, sample) ||
      descriptions[field.fallback] ||
      ""
    const rendered =
      renderTemplate(values[field.key], sample, {
        multiline: field.keepParagraphs,
      }) || fallback
    const error = errors[field.key]
    const Control = field.multiline ? Textarea : Input

    return (
      <div key={field.key} className="flex flex-col gap-1.5">
        <label htmlFor={field.key} className="text-sm font-medium">
          {field.label}
        </label>
        <Control
          id={field.key}
          value={values[field.key]}
          placeholder={fallback}
          rows={field.key === "llmsIntro" ? 5 : 3}
          aria-invalid={Boolean(error)}
          onChange={(
            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
          ) => {
            const value = event.target.value
            setValues((current) => ({ ...current, [field.key]: value }))
          }}
        />
        <div className="flex items-start justify-between gap-4 text-xs">
          <span
            className={cn(
              "text-pretty",
              error ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {error ?? field.description}
          </span>
          <span
            className={cn(
              "shrink-0 font-mono text-muted-foreground tabular-nums",
              rendered.length > field.limit &&
                "text-amber-600 dark:text-amber-400"
            )}
            title="Length with the variables filled in"
          >
            {rendered.length} / {field.limit}
          </span>
        </div>
      </div>
    )
  }
}
