import { redirect } from "next/navigation"

import { requireAdmin } from "@/features/admin/lib/session"

/** The section was renamed; keep old links working. */
export default async function AdminSeoRedirect() {
  await requireAdmin()
  redirect("/admin/page-text")
}
