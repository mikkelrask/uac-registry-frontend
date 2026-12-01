import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Package } from 'lucide-react'
import { cn, displayLabel, markdownExcerpt } from '@/lib/utils'
import type { CatalogView } from '@/lib/types'

interface CatalogCardProps {
  kind: 'mod' | 'protocol'; name: string; to: string; thumbnail?: string | null; category?: string | null
  description?: string | null; author?: string | null; count: number; downloads: number
  ports?: string[]; games?: string[]; view?: CatalogView
}

export function CatalogCard({ kind, name, to, thumbnail, category, description, author, count, downloads, ports = [], games = [], view = 'grid' }: CatalogCardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const hasImage = thumbnail && !['None', 'null'].includes(thumbnail) && failedUrl !== thumbnail
  const requirements = [...ports.slice(0, 3), ...games.slice(0, 2)].map(displayLabel)
  return (
    <Link to={to} className={cn('catalog-card', view === 'list' && 'catalog-card-list')}>
      <div className="catalog-art">
        {hasImage ? <img src={thumbnail} alt="" loading="lazy" onError={() => setFailedUrl(thumbnail)} /> : <span className="catalog-monogram" aria-hidden="true">{name.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase()}</span>}
        {category && !['None', 'null'].includes(category) && <span className="catalog-category">{displayLabel(category)}</span>}
      </div>
      <div className="catalog-body">
        <h3 className="catalog-title">{name}</h3>
        {author && <p className="catalog-author">{author}</p>}
        {description && <p className="catalog-description">{markdownExcerpt(description, 240)}</p>}
        <div className="catalog-meta">
          <span><Package className="size-3.5" aria-hidden="true" />{count} {kind === 'mod' ? 'file' : 'mod'}{count === 1 ? '' : 's'}</span>
          <span><Download className="size-3.5" aria-hidden="true" />{downloads} download{downloads === 1 ? '' : 's'}</span>
        </div>
        {requirements.length > 0 && <p className="catalog-requirements">{requirements.join(' · ')}</p>}
        <span className="catalog-action">View {kind}</span>
      </div>
    </Link>
  )
}
