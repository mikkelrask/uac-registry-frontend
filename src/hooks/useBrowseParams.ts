import { useSearchParams } from 'react-router-dom'
import type { CatalogView } from '@/lib/types'

export function useBrowseParams(defaultLimit = 12) {
  const [params, setParams] = useSearchParams()
  const number = (key: string, fallback: number) => {
    const value = Number(params.get(key))
    return Number.isSafeInteger(value) && value >= 0 ? value : fallback
  }
  const requestedLimit = number('limit', defaultLimit)
  const limit = [6, 12, 24, 48, 96].includes(requestedLimit) ? requestedLimit : defaultLimit
  const sort = ['updated_at', 'created_at', 'popular', 'name'].includes(params.get('sort') ?? '') ? params.get('sort')! : 'created_at'
  const view: CatalogView = params.get('view') === 'list' ? 'list' : 'grid'
  const update = (changes: Record<string, string | null>, resetPages = true) => {
    const next = new URLSearchParams(params)
    if (resetPages) ['offset', 'mod_offset', 'protocol_offset'].forEach(key => next.delete(key))
    Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
    setParams(next)
  }
  return {
    author: params.get('author') ?? '', q: params.get('q') ?? '', category: params.get('category') ?? '', port: params.get('port') ?? '',
    iwad: params.get('iwad') ?? '', tag: params.get('tag') ?? '', sort, view, limit,
    offset: number('offset', 0), modOffset: number('mod_offset', 0), protocolOffset: number('protocol_offset', 0), update,
  }
}
