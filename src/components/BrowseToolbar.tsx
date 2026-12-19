import { useState } from 'react'
import { LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react'
import { useBrowseFilters } from '@/hooks/useRegistryAPI'
import type { useBrowseParams } from '@/hooks/useBrowseParams'
import { displayLabel } from '@/lib/utils'

export function BrowseToolbar({ browse, kind }: { browse: ReturnType<typeof useBrowseParams>; kind: 'mod' | 'protocol' | 'all' }) {
  const { data: filters, isError } = useBrowseFilters()
  const [open, setOpen] = useState(false)
  const fields = [
    ...(kind !== 'protocol' ? [{ key: 'category' as const, label: kind === 'all' ? 'Mod category' : 'Category', values: filters?.categories ?? [] }] : []),
    ...(kind !== 'mod' ? [
      { key: 'port' as const, label: kind === 'all' ? 'Protocol source port' : 'Source port', values: filters?.ports ?? [] },
      { key: 'iwad' as const, label: kind === 'all' ? 'Protocol game' : 'Game', values: filters?.iwads ?? [] },
      { key: 'tag' as const, label: kind === 'all' ? 'Protocol tag' : 'Tag', values: filters?.tags ?? [] },
    ] : []),
  ]
  const active = fields.filter(field => browse[field.key])
  return (
    <div className="space-y-4">
      <div className="browse-toolbar">
        <button type="button" className="browse-button" aria-expanded={open} aria-controls="browse-filters" onClick={() => setOpen(!open)}>
          <SlidersHorizontal className="size-4" aria-hidden="true" />Filters{active.length > 0 && ` (${active.length})`}
        </button>
        <label className="browse-sort">Sort<select value={browse.sort} onChange={event => browse.update({ sort: event.target.value })}>
          <option value="updated_at">Recently updated</option><option value="created_at">Recent first</option><option value="popular">Most downloaded</option><option value="name">Name A–Z</option>
        </select></label>
        <div className="flex gap-1" role="group" aria-label="Result view">
          <button type="button" className="browse-button" aria-label="Grid view" aria-pressed={browse.view === 'grid'} onClick={() => browse.update({ view: 'grid' }, false)}><LayoutGrid className="size-4" aria-hidden="true" />Grid</button>
          <button type="button" className="browse-button" aria-label="List view" aria-pressed={browse.view === 'list'} onClick={() => browse.update({ view: 'list' }, false)}><List className="size-4" aria-hidden="true" />List</button>
        </div>
      </div>
      {open && <div id="browse-filters" className="browse-filters">
        {fields.map(field => <label key={field.key} className="space-y-2 min-w-0"><span>{field.label}</span>
          <select value={browse[field.key]} onChange={event => browse.update({ [field.key]: event.target.value })}>
            <option value="">{field.key === 'category' ? 'All categories' : field.key === 'port' ? 'Any source port' : field.key === 'iwad' ? 'Any game' : 'Any tag'}</option>
            {[...new Set([...field.values, ...(browse[field.key] ? [browse[field.key]] : [])])].map(value => <option key={value} value={value}>{displayLabel(value)}</option>)}
          </select>
        </label>)}
        {isError && <p className="text-sm text-muted-foreground">Filter options could not be loaded. Your selected filters still apply.</p>}
      </div>}
      {(browse.q || active.length > 0) && <div className="flex flex-wrap gap-2 items-center">
        {browse.q && <button className="filter-chip" type="button" onClick={() => browse.update({ q: null })} aria-label="Remove search term">“{browse.q}”<X className="size-3" aria-hidden="true" /></button>}
        {active.map(field => <button key={field.key} className="filter-chip" type="button" onClick={() => browse.update({ [field.key]: null })} aria-label={`Remove ${displayLabel(browse[field.key])} filter`}>{displayLabel(browse[field.key])}<X className="size-3" aria-hidden="true" /></button>)}
        {active.length > 0 && <button type="button" className="text-sm text-muted-foreground hover:text-foreground" onClick={() => browse.update(Object.fromEntries(fields.map(field => [field.key, null])))}>Clear filters</button>}
      </div>}
    </div>
  )
}
