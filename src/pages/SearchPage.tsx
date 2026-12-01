import { Layers, Package } from 'lucide-react'
import { useSearch } from '@/hooks/useRegistryAPI'
import { useBrowseParams } from '@/hooks/useBrowseParams'
import { BrowseToolbar } from '@/components/BrowseToolbar'
import { CatalogResults } from '@/components/CatalogResults'
import { ModCard } from '@/components/ModCard'
import { ProtocolCard } from '@/components/ProtocolCard'

export function SearchPage() {
  const browse = useBrowseParams()
  const { data, isLoading, isError, refetch } = useSearch(browse.q, {
    category: browse.category, port: browse.port, iwad: browse.iwad, tag: browse.tag, sort: browse.sort,
    limit: String(browse.limit), mod_offset: String(browse.modOffset), protocol_offset: String(browse.protocolOffset),
  })
  const changeSize = (size: number) => browse.update({ limit: String(size) })
  return <div className="registry-page">
    <h1 className="registry-page-title">Search</h1>
    <BrowseToolbar browse={browse} kind="all" />
    {!browse.q ? <div className="registry-empty">Enter a search term to find mods and protocols.</div> : <>
      {data && !isError && <p className="registry-result-count" role="status">{data.total_families} mods · {data.total_protocols} protocols</p>}
      {(isLoading || isError) && <CatalogResults view={browse.view} loading={isLoading} error={isError} retry={() => void refetch()} total={0} limit={browse.limit} offset={0} onPageChange={() => {}} onPageSizeChange={changeSize} emptyMessage="">{null}</CatalogResults>}
      {data && !isError && data.total_families === 0 && data.total_protocols === 0 && <div className="registry-empty">No results for “{browse.q}” with these filters.</div>}
      {data && !isError && data.total_families > 0 && <section aria-labelledby="mod-results-heading" className="space-y-4">
        <h2 id="mod-results-heading" className="registry-results-title"><Package className="size-5" aria-hidden="true" />Mods <span>({data.total_families})</span></h2>
        <CatalogResults view={browse.view} loading={false} error={false} retry={() => void refetch()} total={data.total_families} limit={browse.limit} offset={browse.modOffset}
          onPageChange={page => browse.update({ mod_offset: String((page - 1) * browse.limit) }, false)} onPageSizeChange={changeSize} emptyMessage="">
          {data.families.map(mod => <ModCard key={mod.id} mod={mod} view={browse.view} />)}
        </CatalogResults>
      </section>}
      {data && !isError && data.total_protocols > 0 && <section aria-labelledby="protocol-results-heading" className="space-y-4">
        <h2 id="protocol-results-heading" className="registry-results-title text-accent-highlight"><Layers className="size-5" aria-hidden="true" />Protocols <span>({data.total_protocols})</span></h2>
        <CatalogResults view={browse.view} loading={false} error={false} retry={() => void refetch()} total={data.total_protocols} limit={browse.limit} offset={browse.protocolOffset}
          onPageChange={page => browse.update({ protocol_offset: String((page - 1) * browse.limit) }, false)} onPageSizeChange={changeSize} emptyMessage="">
          {data.protocols.map(protocol => <ProtocolCard key={protocol.id} protocol={protocol} view={browse.view} />)}
        </CatalogResults>
      </section>}
    </>}
  </div>
}
