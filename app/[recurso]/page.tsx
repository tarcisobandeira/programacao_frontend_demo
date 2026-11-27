import { redirect } from 'next/navigation'

export default async function RecursoRedirect({
  params,
}: {
  params: Promise<{ recurso: string }>
}) {
  const { recurso } = await params
  redirect(`/?r=${encodeURIComponent(recurso)}`)
}
