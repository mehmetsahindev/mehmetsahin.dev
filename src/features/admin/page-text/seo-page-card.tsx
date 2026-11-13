"use client"

import { useRef, useState, useTransition } from "react"
import { LOCALE_LABELS, type Locale } from "@/i18n/config"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ON_PAGE_FIELDS } from "@/features/page-text/lib/pages"
import {
  getSeoPage,
  ON_PAGE_LIMITS,
  PAGE_TEXT_FIELDS,
  SEO_LIMITS,
  SEO_VARIABLES,
  type SeoPageId,
  type SeoTemplate,
  type SeoVariables,
} from "@/features/page-text/lib/pages"
import {
  findUnknownVariables,
  renderTemplate,
} from "@/features/page-text/lib/template"

import { saveSeoPageAction } from "./actions"

type Field = keyof SeoTemplate
type Templates = Partial<Record<Locale, SeoTemplate>>

const SEARCH_FIELDS = ["title", "description"] as const satisfies Field[]

export type SeoPageCardProps = {
  pageId: SeoPageId
  initial: Templates
  defaults: Templates
  /** Values the preview fills the variables with, per language. */
  samples: Partial<Record<Locale, SeoVariables>>
  /** Address shown in the preview, per language. */
  urls: Partial<Record<Locale, string>>
  /** Says where the sample values come from, when that is not obvious. */
  sampleNote?: string
  /** Rendered description used when this page's description is empty. */
  descriptionFallback?: string
}

export function SeoPageCard({
  pageId,
  initial,
  defaults,
  samples,
  urls,
  sampleNote,
  descriptionFallback,
}: SeoPageCardProps) {
  const page = getSeoPage(pageId)!
  const locales = page.locales
  const [values, setValues] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [locale, setLocale] = useState<Locale>(locales[0])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()

  // Variable chips insert at the cursor of the field used last.
  const fields = useRef<
    Partial<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>
  >({})
  const lastField = useRef<Field>("title")

  const textFields: readonly Field[] = page.onPage
    ? PAGE_TEXT_FIELDS
    : SEARCH_FIELDS
  const isDirty = locales.some((item) =>
    textFields.some((field) => values[item]?.[field] !== saved[item]?.[field])
  )
  const isDefault = locales.every((item) =>
    textFields.every(
      (field) => values[item]?.[field] === defaults[item]?.[field]
    )
  )

  const setField = (target: Locale, field: Field, value: string) => {
    setValues((current) => ({
      ...current,
      [target]: { ...current[target]!, [field]: value },
    }))
    setErrors((current) => {
      const next = { ...current }
      delete next[`${target}.${field}`]
      return next
    })
  }

  const insertVariable = (key: string) => {
    const field = lastField.current
    const element = fields.current[`${locale}.${field}`]
    const text = values[locale]?.[field] ?? ""
    const token = `{${key}}`
    const start = element?.selectionStart ?? text.length
    const end = element?.selectionEnd ?? text.length
    setField(locale, field, text.slice(0, start) + token + text.slice(end))

    requestAnimationFrame(() => {
      element?.focus()
      element?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  const save = () => {
    // Fields the browser cannot check: unknown variables.
    const found: Record<string, string> = {}
    for (const item of locales) {
      for (const field of textFields) {
        const unknown = findUnknownVariables(
          values[item]?.[field] ?? "",
          page.variables
        )
        if (unknown.length > 0) {
          found[`${item}.${field}`] =
            `Not available on this page: ${unknown.map((key) => `{${key}}`).join(", ")}`
        }
      }
    }
    if (Object.keys(found).length > 0) {
      setErrors(found)
      const first = Object.keys(found)[0]!.split(".")[0] as Locale
      setLocale(first)
      return
    }

    startTransition(async () => {
      // Empty fields fall back to the default, so show that after saving.
      const next: Templates = Object.fromEntries(
        locales.map((item) => [
          item,
          Object.fromEntries(
            PAGE_TEXT_FIELDS.map((field) => [
              field,
              values[item]![field].trim() || defaults[item]![field],
            ])
          ) as SeoTemplate,
        ])
      )
      const result = await saveSeoPageAction({
        page: pageId,
        entries: locales.map((item) => ({ locale: item, ...next[item]! })),
      })

      if (result.ok) {
        setValues(next)
        setSaved(next)
        toast.add({ type: "success", title: "Saved" })
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.add({ type: "error", title: result.error })
      }
    })
  }

  const resetToDefault = () => {
    for (const item of locales) {
      for (const field of textFields) {
        setField(item, field, defaults[item]![field])
      }
    }
  }

  const editor = (item: Locale) => (
    <SeoFields
      locale={item}
      value={values[item]!}
      sample={samples[item] ?? {}}
      url={urls[item] ?? ""}
      descriptionFallback={descriptionFallback}
      onPage={page.onPage}
      errors={errors}
      registerField={(field, element) => {
        fields.current[`${item}.${field}`] = element
      }}
      onFocusField={(field) => {
        lastField.current = field
      }}
      onChange={(field, value) => setField(item, field, value)}
    />
  )

  return (
    <section className="overflow-hidden rounded-xl border border-line">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-base font-medium">{page.label}</h2>
          <code className="truncate font-mono text-xs text-muted-foreground">
            {page.path}
          </code>
        </div>
        {isDirty && !isPending && (
          <span className="text-xs text-muted-foreground">Unsaved changes</span>
        )}
      </header>

      <div className="flex flex-col gap-4 p-4">
        {locales.length > 1 ? (
          <Tabs
            value={locale}
            onValueChange={(value) => setLocale(value as Locale)}
            className="gap-4"
          >
            <TabsList>
              {locales.map((item) => (
                <TabsTrigger key={item} value={item} className="px-3">
                  {item.toUpperCase()}
                  <span className="sr-only">{LOCALE_LABELS[item]}</span>
                  {textFields.some((field) => errors[`${item}.${field}`]) && (
                    <span className="size-1.5 rounded-full bg-destructive" />
                  )}
                </TabsTrigger>
              ))}
              <TabsIndicator />
            </TabsList>
            {locales.map((item) => (
              <TabsContent key={item} value={item}>
                {editor(item)}
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          editor(locale)
        )}

        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            Variables: click to insert at the cursor.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {page.variables.map((key) => (
              <Tooltip key={key}>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="font-mono"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insertVariable(key)}
                    />
                  }
                >
                  {`{${key}}`}
                </TooltipTrigger>
                <TooltipContent className="max-w-72">
                  <span className="font-medium">
                    {SEO_VARIABLES[key].label}
                  </span>
                  {samples[locale]?.[key] && (
                    <span className="mt-0.5 line-clamp-2 block opacity-70">
                      {samples[locale]![key]}
                    </span>
                  )}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
          {sampleNote && (
            <p className="text-xs text-muted-foreground">{sampleNote}</p>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending || isDefault}
          onClick={resetToDefault}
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
}

function SeoFields({
  locale,
  value,
  sample,
  url,
  descriptionFallback,
  onPage,
  errors,
  registerField,
  onFocusField,
  onChange,
}: {
  locale: Locale
  value: SeoTemplate
  sample: SeoVariables
  url: string
  descriptionFallback?: string
  onPage: boolean
  errors: Record<string, string>
  registerField: (
    field: Field,
    element: HTMLInputElement | HTMLTextAreaElement | null
  ) => void
  onFocusField: (field: Field) => void
  onChange: (field: Field, value: string) => void
}) {
  const title = renderTemplate(value.title, sample)
  const description =
    renderTemplate(value.description, sample) || descriptionFallback || ""
  const heading = {
    tagline: renderTemplate(value.tagline, sample),
    heading: renderTemplate(value.heading, sample),
    intro: renderTemplate(value.intro, sample),
  }

  const textField = (
    field: (typeof ON_PAGE_FIELDS)[number],
    label: string,
    multiline = false
  ) => {
    const Control = multiline ? Textarea : Input
    return (
      <SeoField
        id={`${locale}-${field}`}
        label={label}
        length={heading[field].length}
        limit={ON_PAGE_LIMITS[field]}
        error={errors[`${locale}.${field}`]}
      >
        <Control
          id={`${locale}-${field}`}
          ref={(element: HTMLInputElement | HTMLTextAreaElement | null) =>
            registerField(field, element)
          }
          value={value[field]}
          rows={multiline ? 2 : undefined}
          placeholder={field === "intro" ? "Optional" : undefined}
          aria-invalid={Boolean(errors[`${locale}.${field}`])}
          onFocus={() => onFocusField(field)}
          onChange={(
            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
          ) => onChange(field, event.target.value)}
        />
      </SeoField>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {onPage && <GroupLabel>Search & sharing</GroupLabel>}
      <SeoField
        id={`${locale}-title`}
        label="Title"
        length={title.length}
        limit={SEO_LIMITS.title}
        error={errors[`${locale}.title`]}
      >
        <Input
          id={`${locale}-title`}
          ref={(element) => registerField("title", element)}
          value={value.title}
          aria-invalid={Boolean(errors[`${locale}.title`])}
          onFocus={() => onFocusField("title")}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </SeoField>

      <SeoField
        id={`${locale}-description`}
        label="Description"
        length={description.length}
        limit={SEO_LIMITS.description}
        error={errors[`${locale}.description`]}
      >
        <Textarea
          id={`${locale}-description`}
          ref={(element) => registerField("description", element)}
          value={value.description}
          placeholder={
            descriptionFallback
              ? "Empty: uses the home page description"
              : undefined
          }
          rows={3}
          aria-invalid={Boolean(errors[`${locale}.description`])}
          onFocus={() => onFocusField("description")}
          onChange={(event) => onChange("description", event.target.value)}
        />
      </SeoField>

      <SearchPreview title={title} description={description} url={url} />

      {onPage && (
        <>
          <GroupLabel className="mt-4">On the page</GroupLabel>
          {textField("tagline", "Tagline")}
          {textField("heading", "Heading")}
          {textField("intro", "Introduction", true)}
          <HeadingPreview {...heading} />
        </>
      )}
    </div>
  )
}

function GroupLabel({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <h3
      className={cn(
        "border-b border-line pb-2 font-mono text-xs tracking-wider text-muted-foreground uppercase",
        className
      )}
    >
      {children}
    </h3>
  )
}

/** Rough preview of the heading at the top of the page. */
function HeadingPreview({
  tagline,
  heading,
  intro,
}: {
  tagline: string
  heading: string
  intro: string
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-muted/50 p-4">
      <p className="text-xs text-muted-foreground">Page preview</p>
      <p className="font-mono text-xs text-muted-foreground">
        {tagline || "(empty)"}
      </p>
      <p className="font-heading text-2xl font-medium tracking-tight text-balance">
        {heading || "(empty)"}
      </p>
      {intro && (
        <p className="text-sm text-pretty text-muted-foreground">{intro}</p>
      )}
    </div>
  )
}

function SeoField({
  id,
  label,
  length,
  limit,
  error,
  children,
}: {
  id: string
  label: string
  /** Length after the variables are filled in. */
  length: number
  limit: number
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      <div className="flex items-start justify-between gap-4 text-xs">
        <span className="text-destructive">{error}</span>
        <span
          className={cn(
            "shrink-0 font-mono text-muted-foreground tabular-nums",
            length > limit && "text-amber-600 dark:text-amber-400"
          )}
          title="Length with the variables filled in"
        >
          {length} / {limit}
        </span>
      </div>
    </div>
  )
}

/** Approximation of a search result, with the variables filled in. */
function SearchPreview({
  title,
  description,
  url,
}: {
  title: string
  description: string
  url: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted/50 p-4">
      <p className="text-xs text-muted-foreground">Search preview</p>
      <p className="truncate text-xs text-emerald-700 dark:text-emerald-400">
        {url}
      </p>
      <p className="truncate text-lg/snug text-blue-700 dark:text-blue-400">
        {title || "(empty)"}
      </p>
      <p className="line-clamp-2 text-sm text-muted-foreground">
        {description || "(empty)"}
      </p>
    </div>
  )
}
