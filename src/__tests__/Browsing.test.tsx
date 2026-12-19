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
    id: `family-${offset + index}`, name: `Mod ${offset + index}`, author: 'Team & Co', category: 'total_conversion', mod_count: 2, download_count: 3,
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
      return json({ id, name: `Mod ${id.replace('family-', '')}`, author: 'Team & Co', category: 'total_conversion', versions: [], screenshots: [], is_sidecar: 0 })
    }
    if (url.pathname === '/api/protocols') return json({ protocols: protocols(offset, limit), total: 14, limit, offset })
    if (url.pathname === '/api/protocols/protocol-0') return json({
      ...protocols(0, 1)[0], author: 'Team & Co', protocol_json: '{}', iwads: [], ports: [], tags: [],
      mods: [{ id: 'mod-1', display_name: 'Included mod', author: 'Mod Creator', download_url: 'https://example.com/mod.wad' }],
    })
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
  it('keeps latest-update ordering through pagination and filtering', async () => {
    const calls = renderBrowse('/mods?sort=updated_at')
    await screen.findByRole('heading', { name: 'Mod 0' })
    expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('updated_at')
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByRole('heading', { name: 'Mod 12' })
    expect(calls.filter(url => url.pathname === '/api/families').slice(-1)[0]?.searchParams.get('sort')).toBe('updated_at')
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'gameplay' } })
    await waitFor(() => {
      const page = calls.filter(url => url.pathname === '/api/families').slice(-1)[0]!
      expect(page.searchParams.get('sort')).toBe('updated_at')
      expect(page.searchParams.get('category')).toBe('gameplay')
      expect(page.searchParams.get('offset')).toBe('0')
    })
  })

  it.each([
    ['/mods/family-0', 'Mods', '/api/families'],
    ['/protocols/protocol-0', 'Protocols', '/api/protocols'],
  ])('links the author on %s to their catalogue', async (route, kind, endpoint) => {
    const calls = renderBrowse(route)
    fireEvent.click(await screen.findByRole('link', { name: 'Team & Co' }))
    expect(await screen.findByRole('heading', { name: `${kind} by Team & Co` })).toBeVisible()
    await waitFor(() => expect(calls.some(url => url.pathname === endpoint && url.searchParams.get('author') === 'Team & Co')).toBe(true))
  })

  it('links included mod credits to mods rather than protocols', async () => {
    renderBrowse('/protocols/protocol-0')
    expect(await screen.findByRole('link', { name: 'Mod Creator' })).toHaveAttribute('href', '/mods?author=Mod%20Creator')
  })

  it('links protocol card credits and preserves the author through pagination, filters, and switching catalogues', async () => {
    const calls = renderBrowse('/protocols')
    fireEvent.click((await screen.findAllByRole('link', { name: 'Creator' }))[0]!)
    expect(await screen.findByRole('heading', { name: 'Protocols by Creator' })).toBeVisible()
    fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
    await screen.findByRole('heading', { name: 'Protocol 12' })
    const page = calls.filter(url => url.pathname === '/api/protocols').slice(-1)[0]!
    expect(page.searchParams.get('author')).toBe('Creator')
    expect(page.searchParams.get('offset')).toBe('12')
    fireEvent.click(screen.getByRole('link', { name: 'View mods by Creator' }))
    expect(await screen.findByRole('heading', { name: 'Mods by Creator' })).toBeVisible()
    fireEvent.click(screen.getByRole('link', { name: 'View protocols by Creator' }))
    expect(await screen.findByRole('heading', { name: 'Protocols by Creator' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Source port' }), { target: { value: 'gzdoom' } })
    await waitFor(() => expect(calls.filter(url => url.pathname === '/api/protocols').slice(-1)[0]?.searchParams.get('port')).toBe('gzdoom'))
    fireEvent.click(screen.getByRole('button', { name: 'Show all authors' }))
    expect(await screen.findByRole('heading', { name: 'Protocols', level: 1 })).toBeVisible()
    await waitFor(() => expect(calls.filter(url => url.pathname === '/api/protocols').slice(-1)[0]?.searchParams.has('author')).toBe(false))
    expect(screen.getByLabelText('Current route').textContent).toContain('port=gzdoom')
  })

  it('links author credits to an exact paginated author filter and can clear it', async () => {
    const calls = renderBrowse('/mods')
    const author = (await screen.findAllByRole('link', { name: 'Team & Co' }))[0]!
    fireEvent.click(author)
    expect(await screen.findByRole('heading', { name: 'Mods by Team & Co' })).toBeVisible()
    await waitFor(() => expect(calls.filter(url => url.pathname === '/api/families').slice(-1)[0]?.searchParams.get('author')).toBe('Team & Co'))
    const request = calls.filter(url => url.pathname === '/api/families').slice(-1)[0]!
    expect(request.searchParams.get('limit')).toBe('12')
    fireEvent.click(screen.getByRole('button', { name: 'Show all authors' }))
    expect(await screen.findByRole('heading', { name: 'Mods', level: 1 })).toBeVisible()
    await waitFor(() => expect(calls.filter(url => url.pathname === '/api/families').slice(-1)[0]?.searchParams.has('author')).toBe(false))
  })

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
    fireEvent.click(await screen.findByRole('link', { name: 'Mod 12' }))
    await screen.findByRole('heading', { name: 'Mod 12', level: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Back to mods' }))
    await screen.findByRole('heading', { name: 'Mods', level: 1 })
    const route = screen.getByLabelText('Current route').textContent ?? ''
    for (const param of ['q=ashes', 'category=total_conversion', 'sort=popular', 'offset=12', 'view=list']) expect(route).toContain(param)
  })
})
