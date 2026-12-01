import { CatalogCard } from '@/components/CatalogCard'
import type { CatalogView, ModFamily } from '@/lib/types'

export function ModCard({ mod, view = 'grid' }: { mod: ModFamily; view?: CatalogView }) {
  return <CatalogCard kind="mod" name={mod.name} to={`/mods/${mod.id}`} thumbnail={mod.thumbnail_url}
    category={mod.category} description={mod.description} author={mod.author}
    count={mod.mod_count ?? 0} downloads={mod.download_count ?? 0} view={view} />
}
