import { Link } from 'react-router-dom'
import { useProtocols } from '@/hooks/useRegistryAPI'
import { useBrowseParams } from '@/hooks/useBrowseParams'
import { BrowseToolbar } from '@/components/BrowseToolbar'
import { CatalogResults } from '@/components/CatalogResults'
import { ProtocolCard } from '@/components/ProtocolCard'

export function ProtocolsPage() {
  const browse = useBrowseParams()
  const { data, isLoading, isError, refetch } = useProtocols({ q: browse.q, author: browse.author, port: browse.port, iwad: browse.iwad, tag: browse.tag, sort: browse.sort, limit: String(browse.limit), offset: String(browse.offset) })
  return <div className="registry-page">
    <h1 className="registry-page-title">{browse.author ? `Protocols by ${browse.author}` : 'Protocols'}</h1>
    {browse.author && <p className="text-sm text-muted-foreground">Showing protocols credited to this author or team. <button className="text-accent-highlight underline" onClick={() => browse.update({ author: null })}>Show all authors</button></p>}
    {browse.author && <Link to={`/mods?author=${encodeURIComponent(browse.author)}`} className="text-sm text-accent-highlight hover:underline">View mods by {browse.author}</Link>}
    <BrowseToolbar browse={browse} kind="protocol" />
    {data && !isError && <p className="registry-result-count" role="status">{data.total} protocol{data.total === 1 ? '' : 's'}</p>}
    <CatalogResults view={browse.view} loading={isLoading} error={isError} retry={() => void refetch()} total={data?.total ?? 0} limit={browse.limit} offset={browse.offset}
      onPageChange={page => browse.update({ offset: String((page - 1) * browse.limit) }, false)} onPageSizeChange={size => browse.update({ limit: String(size) })}
      emptyMessage={browse.q || browse.port || browse.iwad || browse.tag || browse.author ? 'No protocols match this search and filters.' : 'No protocols yet.'}>
      {data?.protocols.map(protocol => <ProtocolCard key={protocol.id} protocol={protocol} view={browse.view} />)}
    </CatalogResults>
  </div>
}
