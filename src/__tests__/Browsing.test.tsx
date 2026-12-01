import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '@/App'
import type { ModFamily, Protocol } from '@/lib/types'

function LocationProbe() {
  const location = useLocation()
  return <output aria-label="Current route">{location.pathname}{location.search}</output>
}

function renderBrowse(route: string) {
  const calls: URL[] = []
  const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
  const families = (offset: number, limit: number): ModFamily[] => Array.from({ length: Math.min(limit, 25 - offset) }, (_, index) => ({
    id: `family-${offset + index}`, name: `Mod ${offset + index}`, category: 'total_conversion', mod_count: 2, download_count: 3,
  }))
  const protocols = (offset: number, limit: number): Protocol[] => Array.from({ length: Math.min(limit, 14 - offset) }, (_, index) => ({
    id: `protocol-${offset + index}`, slug: `protocol-${offset + index}`, title: `Protocol ${offset + index}`, author: 'Creator',
    description: 'A protocol', thumbnail_url: null, youtube_video_id: null, featured: 0, download_count: 4, created_at: 1, updated_at: 2,
    mod_count: 5, ports: ['gzdoom'], iwads: ['doom2'],
  }))
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = new URL(String(input))
    calls.push(url)
    const limit = Number(url.searchParams.get('limit') ?? 12)
    const offset = Number(url.searchParams.get('offset') ?? 0)
    if (url.pathname === '/api/filters') return json({ categories: ['total_conversion', 'gameplay'], ports: ['gzdoom', 'uzdoom'], iwads: ['doom2'], tags: ['coop'] })
    if (url.pathname === '/api/families') return json({ families: families(offset, limit), total: 25, limit, offset })
    if (url.pathname.startsWith('/api/families/')) {
      const id = url.pathname.split('/').pop()!
      return json({ id, name: `Mod ${id.replace('family-', '')}`, category: 'total_conversion', versions: [], screenshots: [], is_sidecar: 0 })
    }
    if (url.pathname === '/api/protocols') return json({ protocols: protocols(offset, limit), total: 14, limit, offset })
    if (url.pathname === '/api/search') {
      const modOffset = Number(url.searchParams.get('mod_offset') ?? 0)
      const protocolOffset = Number(url.searchParams.get('protocol_offset') ?? 0)
      return json({ families: families(modOffset, limit), protocols: protocols(protocolOffset, limit), total_families: 25, total_protocols: 14, limit, mod_offset: modOffset, protocol_offset: protocolOffset })
    }
    throw new Error(`Unexpected request: ${url}`)
  }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}><App /><LocationProbe /></MemoryRouter></QueryClientProvider>)
  return calls
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('catalogue browsing', () => {
  it('keeps filters while changing sort and searching, and resets pagination', async () => {
    const calls = renderBrowse('/mods?category=total_conversion&sort=popular&offset=12&view=list&q=ashes')
    await screen.findByRole('heading', { name: 'Mod 12' })
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort' }), { target: { value: 'name' } })
    await screen.findByRole('heading', { name: 'Mod 0' })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search mods' }), { target: { value: 'Space Cats' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(calls[calls.length - 1]?.searchParams.get('q')).toBe('Space Cats'))
    const request = calls.filter(url => url.pathname === '/api/families').slice(-1)[0]!
    expect(request.searchParams.get('category')).toBe('total_conversion')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('offset')).toBe('0')
    expect(screen.getByLabelText('Current route').textContent).toContain('view=list')
  })

  it('paginates search groups independently and preserves their pages when changing view', async () => {
    const calls = renderBrowse('/search?q=doom&limit=6')
    const mods = await screen.findByRole('region', { name: /Mods \(25\)/ })
    fireEvent.click(within(mods).getByRole('button', { name: 'Next page' }))
    await screen.findByRole('heading', { name: 'Mod 6' })
    expect(screen.getByRole('heading', { name: 'Protocol 0' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'List view' }))
    expect(document.querySelectorAll('.catalog-card-list')).toHaveLength(12)
    const request = calls.filter(url => url.pathname === '/api/search').slice(-1)[0]!
    expect(request.searchParams.get('mod_offset')).toBe('6')
    expect(request.searchParams.get('protocol_offset')).toBe('0')
    const route = screen.getByLabelText('Current route').textContent ?? ''
    expect(route).toContain('mod_offset=6')
    expect(route).toContain('view=list')
  })

  it('uses the registry facets and removes only the selected filter', async () => {
    renderBrowse('/protocols?port=gzdoom&iwad=doom2&tag=coop')
    await screen.findByRole('heading', { name: 'Protocol 0' })
    fireEvent.click(screen.getByRole('button', { name: 'Filters (3)' }))
    expect(await screen.findByRole('option', { name: 'UZDoom' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove GZDoom filter' }))
    const route = screen.getByLabelText('Current route').textContent ?? ''
    expect(route).not.toContain('port=')
    expect(route).toContain('iwad=doom2')
    expect(route).toContain('tag=coop')
  })

  it('restores search, filters, sort, view, and page after returning from a detail', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2)
    renderBrowse('/mods?q=ashes&category=total_conversion&sort=popular&offset=12&view=list')
    fireEvent.click(await screen.findByRole('heading', { name: 'Mod 12' }))
    await screen.findByRole('heading', { name: 'Mod 12', level: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Back to mods' }))
    await screen.findByRole('heading', { name: 'Mods', level: 1 })
    const route = screen.getByLabelText('Current route').textContent ?? ''
    for (const param of ['q=ashes', 'category=total_conversion', 'sort=popular', 'offset=12', 'view=list']) expect(route).toContain(param)
  })
})
