import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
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
})

describe('storefront listings', () => {
  it('includes category entries beyond the first catalog page in both the count and rail', async () => {
    renderHome()
    const heading = await screen.findByRole('heading', { name: /total conversion/i })
    expect(await within(heading).findByText('(7)')).toBeInTheDocument()
    const rail = heading.parentElement!
    expect(within(rail).getAllByRole('link')).toHaveLength(7)
    expect(within(rail).getByText('Later conversion 2')).toBeInTheDocument()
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
