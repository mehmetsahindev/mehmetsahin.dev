import type { MetadataRoute } from "next"

import { getSiteSeo } from "@/features/page-text/data/queries"

export const dynamic = "force-dynamic"

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = await getSiteSeo()

  return {
    short_name: site.manifestShortName,
    name: site.manifestName,
    description: site.manifestDescription,
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon", type: "image/png", sizes: "180x180" },
    ],
    id: "/?utm_source=pwa",
    start_url: "/?utm_source=pwa",
    display: "standalone",
    scope: "/",
  }
}
