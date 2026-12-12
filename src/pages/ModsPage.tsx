import { Link } from 'react-router-dom'
import { useFamilies } from '@/hooks/useRegistryAPI'
import { useBrowseParams } from '@/hooks/useBrowseParams'
import { BrowseToolbar } from '@/components/BrowseToolbar'
import { CatalogResults } from '@/components/CatalogResults'
import { ModCard } from '@/components/ModCard'

export function ModsPage() {
  const browse = useBrowseParams()
  const { data, isLoading, isError, refetch } = useFamilies({ q: browse.q, author: browse.author, category: browse.category, sort: browse.sort, limit: String(browse.limit), offset: String(browse.offset) })
  return <div className="registry-page">
    <h1 className="registry-page-title">{browse.author ? `Mods by ${browse.author}` : 'Mods'}</h1>
    {browse.author && <p className="text-sm text-muted-foreground">Showing mods credited to this author or team. <button className="text-accent-highlight underline" onClick={() => browse.update({ author: null })}>Show all authors</button></p>}
    {browse.author && <Link to={`/protocols?author=${encodeURIComponent(browse.author)}`} className="text-sm text-accent-highlight hover:underline">View protocols by {browse.author}</Link>}
    <BrowseToolbar browse={browse} kind="mod" />
    {data && !isError && <p className="registry-result-count" role="status">{data.total} mod{data.total === 1 ? '' : 's'}</p>}
    <CatalogResults view={browse.view} loading={isLoading} error={isError} retry={() => void refetch()} total={data?.total ?? 0} limit={browse.limit} offset={browse.offset}
      onPageChange={page => browse.update({ offset: String((page - 1) * browse.limit) }, false)} onPageSizeChange={size => browse.update({ limit: String(size) })}
      emptyMessage={browse.q || browse.category || browse.author ? 'No mods match this search and filters.' : 'No mods registered yet.'}>
      {data?.families.map(mod => <ModCard key={mod.id} mod={mod} view={browse.view} />)}
    </CatalogResults>
  </div>
}
