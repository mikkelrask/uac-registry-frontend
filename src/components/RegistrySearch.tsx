import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

function SearchForm({ initialQuery, scope, onSearch }: { initialQuery: string; scope: string; onSearch: (q: string) => void }) {
  const [query, setQuery] = useState(initialQuery)
  return (
    <form className="registry-search" role="search" onSubmit={event => { event.preventDefault(); onSearch(query.trim()) }}>
      <label className="flex-1 min-w-0">
        <span className="sr-only">Search {scope}</span>
        <input type="search" placeholder={`Search ${scope}…`} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <button type="submit" className="registry-search-submit"><Search className="size-4" aria-hidden="true" /><span>Search</span></button>
    </form>
  )
}

export function RegistrySearch({ className }: { className?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const query = params.get('q') ?? ''
  const path = location.pathname === '/mods' || location.pathname === '/protocols' ? location.pathname : '/search'
  const scope = path === '/mods' ? 'mods' : path === '/protocols' ? 'protocols' : 'mods & protocols'
  return <div className={cn('min-w-0', className)}><SearchForm key={`${path}:${query}`} initialQuery={query} scope={scope} onSearch={q => {
    const next = location.pathname === path ? new URLSearchParams(params) : new URLSearchParams()
    if (q) next.set('q', q)
    else next.delete('q')
    for (const key of ['offset', 'mod_offset', 'protocol_offset']) next.delete(key)
    navigate(`${path}${next.size ? `?${next}` : ''}`)
  }} /></div>
}
