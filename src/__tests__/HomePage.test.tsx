import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HomePage } from '@/pages/HomePage'
import type { ModFamily, Protocol } from '@/lib/types'

const newest: ModFamily = { id: 'newest', name: 'Newest approval', category: 'gameplay' }
const secondNewest: ModFamily = { id: 'second-newest', name: 'Previous approval', category: 'mapset' }
const catalog: ModFamily[] = [
  ...Array.from({ length: 4 }, (_, i) => ({ id: `tc-${i}`, name: `Conversion ${i}`, category: 'total_conversion' })),
  ...Array.from({ length: 96 }, (_, i) => ({ id: `mod-${i}`, name: `Mod ${i}`, category: 'gameplay' })),
  ...Array.from({ length: 3 }, (_, i) => ({ id: `tc-later-${i}`, name: `Later conversion ${i}`, category: 'total_conversion' })),
]

function renderHome(protocols: Protocol[] = [], failCatalogPage = false) {
  const json = (body: unknown) => new Response(JSON.stringify(body), {
    status: 200, headers: { 'Content-Type': 'application/json' },
  })
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/families') {
      const limit = Number(url.searchParams.get('limit') ?? 20)
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const sort = url.searchParams.get('sort')
      if (!sort && offset > 0 && failCatalogPage) return new Response(null, { status: 500 })
      const families = sort === 'created_at' ? [newest, secondNewest] : sort === 'popular' ? [] : catalog
      return json({ families: families.slice(offset, offset + limit), total: families.length, limit, offset })
    }
    if (url.pathname === '/api/protocols') return json({ protocols, total: protocols.length })
    if (url.pathname === '/api/categories') return json(['gameplay', 'total_conversion'])
    throw new Error(`Unexpected request: ${url}`)
  }))

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><HomePage /></MemoryRouter></QueryClientProvider>)
  return client
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('storefront listings', () => {
  it('counts categories across the complete catalog and links to the filtered browse page', async () => {
    renderHome()
    const category = await screen.findByRole('link', { name: /Total conversion \(7\)/i })
    expect(category).toHaveAttribute('href', '/mods?category=total_conversion')
  })

  it('shows both newest approvals in Latest Mods when a protocol occupies the hero', async () => {
    renderHome([{
      id: 'featured', title: 'Featured protocol', slug: 'featured', description: null,
      author: null, protocol_json: '{}', thumbnail_url: null, youtube_video_id: null,
      featured: 1, download_count: 0, created_at: 1, updated_at: 1,
    }])
    await screen.findByText('Featured protocol', { selector: 'h1' })
    const section = screen.getByText('Latest Mods').closest('section')!
    expect(within(section).getByRole('heading', { name: newest.name })).toBeInTheDocument()
    expect(within(section).getByRole('heading', { name: secondNewest.name })).toBeInTheDocument()
  })

  it('shows a retry option instead of incomplete category counts when a later page fails', async () => {
    renderHome([], true)
    expect(await screen.findByText(/Could not load the mod categories/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /total conversion/i })).not.toBeInTheDocument()
  })

  it('keeps the newest approval in Latest Mods when it is also the fallback hero', async () => {
    renderHome()
    await screen.findByText(newest.name, { selector: 'h1' })
    const section = screen.getByText('Latest Mods').closest('section')!
    expect(within(section).getByRole('heading', { name: newest.name })).toBeInTheDocument()
    expect(within(section).getByRole('heading', { name: secondNewest.name })).toBeInTheDocument()
  })
})


describe('protocol spotlight carousel', () => {
  it('cycles with its controls, timer, and keyboard, and pauses on hover', async () => {
    const interval = vi.spyOn(globalThis, 'setInterval')
    const clear = vi.spyOn(globalThis, 'clearInterval')
    const protocol = (id: string, title: string): Protocol => ({
      id, title, slug: id, description: null, author: null, protocol_json: '{}', thumbnail_url: null,
      youtube_video_id: null, featured: 1, download_count: 0, created_at: 1, updated_at: 1,
    })
    renderHome([protocol('first', 'First spotlight'), protocol('second', 'Second spotlight')])
    const first = await screen.findByRole('heading', { name: 'First spotlight', level: 1 })
    const hero = first.closest('section')!
    expect(interval).toHaveBeenCalledWith(expect.any(Function), 7000)
    fireEvent.click(screen.getByRole('button', { name: 'Next featured protocol' }))
    expect(screen.getByRole('heading', { name: 'Second spotlight', level: 1 })).toBeInTheDocument()
    fireEvent.keyDown(hero, { key: 'ArrowLeft' })
    expect(screen.getByRole('heading', { name: 'First spotlight', level: 1 })).toBeInTheDocument()
    const timer = interval.mock.calls.filter(([, delay]) => delay === 7000).slice(-1)[0]?.[0]
    expect(typeof timer).toBe('function')
    if (typeof timer === 'function') act(() => timer())
    expect(screen.getByRole('heading', { name: 'Second spotlight', level: 1 })).toBeInTheDocument()
    const intervalsBeforeHover = interval.mock.calls.length
    fireEvent.mouseEnter(hero)
    expect(clear).toHaveBeenCalled()
    expect(interval.mock.calls.length).toBe(intervalsBeforeHover)
    fireEvent.mouseLeave(hero)
    expect(interval.mock.calls.length).toBeGreaterThan(intervalsBeforeHover)
  })
})
