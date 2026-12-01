import { useFamilies } from '@/hooks/useRegistryAPI'
import { useBrowseParams } from '@/hooks/useBrowseParams'
import { BrowseToolbar } from '@/components/BrowseToolbar'
import { CatalogResults } from '@/components/CatalogResults'
import { ModCard } from '@/components/ModCard'

export function ModsPage() {
  const browse = useBrowseParams()
  const { data, isLoading, isError, refetch } = useFamilies({ q: browse.q, category: browse.category, sort: browse.sort, limit: String(browse.limit), offset: String(browse.offset) })
  return <div className="registry-page">
    <h1 className="registry-page-title">Mods</h1>
    <BrowseToolbar browse={browse} kind="mod" />
    {data && !isError && <p className="registry-result-count" role="status">{data.total} mod{data.total === 1 ? '' : 's'}</p>}
    <CatalogResults view={browse.view} loading={isLoading} error={isError} retry={() => void refetch()} total={data?.total ?? 0} limit={browse.limit} offset={browse.offset}
      onPageChange={page => browse.update({ offset: String((page - 1) * browse.limit) }, false)} onPageSizeChange={size => browse.update({ limit: String(size) })}
      emptyMessage={browse.q || browse.category ? 'No mods match this search and filters.' : 'No mods registered yet.'}>
      {data?.families.map(mod => <ModCard key={mod.id} mod={mod} view={browse.view} />)}
    </CatalogResults>
  </div>
}
