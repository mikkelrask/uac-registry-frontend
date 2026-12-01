import { useSearchParams } from 'react-router-dom'
import { useSearch } from '@/hooks/useRegistryAPI'
import { ModCard } from '@/components/ModCard'
import { ProtocolCard } from '@/components/ProtocolCard'
import { SearchBar } from '@/components/SearchBar'
import { Layers, Loader2, Package } from 'lucide-react'

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const { data, isLoading } = useSearch(query)
  const mods = data?.flatMap((result) => result.type === 'family' && result.family ? [result.family] : []) ?? []
  const protocols = data?.flatMap((result) => result.type === 'protocol' && result.protocol ? [result.protocol] : []) ?? []

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <h1 className="font-sans text-lg tracking-widest uppercase flex items-center gap-3">
        <span className="inline-block w-1 h-[1.1em] bg-accent-highlight rounded-sm" />
        Search
      </h1>
      <SearchBar />

      {query && isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {!query && (
        <div className="text-center py-16 border border-border bg-card/30">
          <p className="text-sm text-muted-foreground">
            Enter a search term to find mods and protocols.
          </p>
        </div>
      )}

      {data && data.length === 0 && query && !isLoading && (
        <div className="text-center py-16 border border-border bg-card/30">
          <p className="text-sm text-muted-foreground">
            No results for &ldquo;{query}&rdquo;.
          </p>
        </div>
      )}

      {(mods.length > 0 || protocols.length > 0) && (
        <div className="space-y-10">
          {mods.length > 0 && (
            <section aria-labelledby="mod-results-heading" className="space-y-4">
              <h2 id="mod-results-heading" className="flex items-center gap-2 text-lg">
                <Package className="size-5" aria-hidden="true" />
                Mods
                <span className="text-sm text-muted-foreground">({mods.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mods.map((mod) => <ModCard key={mod.id} mod={mod} />)}
              </div>
            </section>
          )}
          {protocols.length > 0 && (
            <section aria-labelledby="protocol-results-heading" className="space-y-4">
              <h2 id="protocol-results-heading" className="flex items-center gap-2 text-lg text-accent-highlight">
                <Layers className="size-5" aria-hidden="true" />
                Protocols
                <span className="text-sm text-muted-foreground">({protocols.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {protocols.map((protocol) => <ProtocolCard key={protocol.id} protocol={protocol} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
