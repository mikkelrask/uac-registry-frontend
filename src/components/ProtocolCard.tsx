import { CatalogCard } from '@/components/CatalogCard'
import type { CatalogView, Protocol } from '@/lib/types'

export function ProtocolCard({ protocol, view = 'grid' }: { protocol: Protocol; view?: CatalogView }) {
  let exported: { ports?: string[]; iwads?: string[]; mods?: unknown[] } = {}
  try { exported = JSON.parse(protocol.protocol_json ?? '{}') ?? {} } catch { /* Older listings can omit the export. */ }
  return <CatalogCard kind="protocol" name={protocol.title} to={`/protocols/${protocol.slug}`} thumbnail={protocol.thumbnail_url}
    description={protocol.description} author={protocol.author} count={protocol.mod_count ?? exported.mods?.length ?? 0}
    downloads={protocol.download_count ?? 0} ports={protocol.ports ?? exported.ports} games={protocol.iwads ?? exported.iwads} view={view} />
}
