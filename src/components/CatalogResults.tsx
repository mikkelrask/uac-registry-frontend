import { Pagination } from '@/components/Pagination'
import { Skeleton } from '@/components/ui/skeleton'
import type { CatalogView } from '@/lib/types'

export function CatalogResults({ children, view, loading, error, retry, total, limit, offset, onPageChange, onPageSizeChange, emptyMessage }: {
  children: React.ReactNode; view: CatalogView; loading: boolean; error: boolean; retry: () => void
  total: number; limit: number; offset: number; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void; emptyMessage: string
}) {
  if (loading) return <div className="catalog-grid">{Array.from({ length: 6 }, (_, index) => <Skeleton className="h-64" key={index} />)}</div>
  if (error) return <div className="registry-empty"><p>Could not load the catalogue.</p><button className="browse-button" type="button" onClick={retry}>Try again</button></div>
  if (!total) return <div className="registry-empty"><p>{emptyMessage}</p></div>
  return <>
    <div className={view === 'grid' ? 'catalog-grid' : 'catalog-list'}>{children}</div>
    <Pagination page={Math.floor(offset / limit) + 1} pageSize={limit} total={total} pageSizeOptions={[6, 12, 24, 48, 96]} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
  </>
}
