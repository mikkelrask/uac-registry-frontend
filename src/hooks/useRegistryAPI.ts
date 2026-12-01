import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import type {
  ModFamily,
  FamilyDetail,
  ModFileDetail,
  PaginatedFamilies,
  PaginatedMods,
  PaginatedProtocols,
  Protocol,
  ProtocolDetail,
  Screenshot,
  SearchResult,
} from '@/lib/types'

// ---- Mod families ----

export function useFamilies(params?: { category?: string; limit?: string; offset?: string; sort?: string }) {
  return useQuery<PaginatedFamilies>({
    queryKey: ['families', params],
    queryFn: () => apiGet('/api/families', params),
  })
}

// Category rails need the complete catalog, beyond the API's 100-item page cap.
export function useFamilyCatalog() {
  return useQuery<ModFamily[]>({
    queryKey: ['families', 'catalog'],
    queryFn: async () => {
      const families: ModFamily[] = []
      let offset = 0
      while (true) {
        const page = await apiGet<PaginatedFamilies>('/api/families', {
          limit: '100', offset: String(offset),
        })
        families.push(...page.families)
        offset += page.families.length
        if (offset >= page.total) return families
        if (page.families.length === 0) {
          throw new Error('The registry returned an incomplete mod catalog')
        }
      }
    },
  })
}

export function useFamilyDetail(id: string) {
  return useQuery<FamilyDetail>({
    queryKey: ['family', id],
    queryFn: () => apiGet(`/api/families/${id}`),
    enabled: !!id,
  })
}

export function useFamilyScreenshots(familyId: string) {
  return useQuery<Screenshot[]>({
    queryKey: ['screenshots', familyId],
    queryFn: () => apiGet(`/api/families/${familyId}/screenshots`),
    enabled: !!familyId,
  })
}

// ---- Mods ----

export function useMods(params?: { q?: string; category?: string; limit?: string; offset?: string }) {
  return useQuery<PaginatedMods>({
    queryKey: ['mods', params],
    queryFn: () => apiGet('/api/mods', params),
  })
}

export function useModDetail(hash: string) {
  return useQuery<ModFileDetail>({
    queryKey: ['mod', hash],
    queryFn: () => apiGet(`/mod/${hash}`),
    enabled: !!hash,
  })
}

// ---- Protocols ----

export function useProtocols(params?: {
  tag?: string
  port?: string
  iwad?: string
  featured?: string
  limit?: string
  offset?: string
}) {
  return useQuery<PaginatedProtocols>({
    queryKey: ['protocols', params],
    queryFn: () => apiGet('/api/protocols', params),
  })
}

export function useProtocolDetail(slug: string) {
  return useQuery<ProtocolDetail>({
    queryKey: ['protocol', slug],
    queryFn: () => apiGet(`/api/protocols/${slug}`),
    enabled: !!slug,
  })
}

// ---- Search ----

export function useSearch(q: string) {
  return useQuery<SearchResult[]>({
    queryKey: ['search', q],
    queryFn: async () => {
      const data = await apiGet<{
        families: (ModFamily & { type: 'family' })[]
        protocols: (Protocol & { type: 'protocol' })[]
        total_families: number
        total_protocols: number
      }>('/api/search', { q })
      return [
        ...data.families.map((f) => ({ type: 'family' as const, family: f })),
        ...data.protocols.map((p) => ({ type: 'protocol' as const, protocol: p })),
      ]
    },
    enabled: q.length > 0,
  })
}

// ---- Categories & tags ----

export function useCategories() {
  return useQuery<string[]>({
    queryKey: ['categories'],
    queryFn: () => apiGet('/api/categories'),
    staleTime: 5 * 60_000,
  })
}

export function useTags() {
  return useQuery<string[]>({
    queryKey: ['tags'],
    queryFn: () => apiGet('/api/tags'),
    staleTime: 5 * 60_000,
  })
}
