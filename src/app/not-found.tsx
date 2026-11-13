import type { Metadata } from "next"

import { NotFound as PageNotFound } from "@/components/not-found"
import { getPageSeo } from "@/features/page-text/data/queries"

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("notFound", "en")
  return {
    title: { absolute: seo.title },
    description: seo.description,
  }
}

export default function NotFound() {
  return <PageNotFound />
}
