import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFamilies, useFamilyCatalog, useProtocols } from '@/hooks/useRegistryAPI'
import { ModCard } from '@/components/ModCard'
import { ProtocolCard } from '@/components/ProtocolCard'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, Download, Package } from 'lucide-react'
import { isEmbedded } from '@/lib/api'
import { displayLabel, markdownExcerpt } from '@/lib/utils'
import type { ModFamily, Protocol } from '@/lib/types'

function isProtocolSlide(slide: Protocol | ModFamily): slide is Protocol {
  return 'title' in slide
}

export function HomePage() {
  // Newly approved versions bring existing mods back into "Latest Mods".
  const { data: familyData, isLoading: loadingFamilies } = useFamilies({ limit: '12', sort: 'updated_at' })
  const { data: protocolData, isLoading: loadingProtocols } = useProtocols()
  const { data: popularData, isLoading: loadingPopular } = useFamilies({ limit: '10', sort: 'popular' })
  // Featured-flagged protocols drive the hero carousel
  const { data: featuredData, isLoading: loadingFeatured } = useProtocols({ featured: '1', limit: '100' })
  const { data: browseFamilies, isLoading: loadingCatalog, isError: catalogError, refetch: refetchCatalog } = useFamilyCatalog()
  const families = familyData?.families ?? []
  const protocols = protocolData?.protocols ?? []
  const popularMods = popularData?.families ?? []
  const featuredProtocols = featuredData?.protocols ?? []
  const embedded = isEmbedded()

  // Hero slides: featured protocols first; fall back to the latest protocol (or
  // family) so the hero still renders before anything is flagged featured.
  const featuredSettled = !loadingFeatured
  const heroSlides = featuredProtocols?.length
    ? featuredProtocols
    : featuredSettled && protocols?.length
      ? [protocols[0]]
      : featuredSettled && families?.length
        ? [families[0]]
        : null
  const [heroIndex, setHeroIndex] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const heroCount = heroSlides?.length ?? 0
  const safeIndex = heroCount > 0 ? Math.min(heroIndex, heroCount - 1) : 0
  const heroSlide = heroSlides?.[safeIndex] ?? null
  const heroPrev = () => setHeroIndex((i) => (i - 1 + heroCount) % heroCount)
  const heroNext = () => setHeroIndex((i) => (i + 1) % heroCount)

  // Autoplay: advance every 7s and loop. Restarts whenever the slide changes
  // (auto or manual), so arrow/dot interaction resets the timer. Pauses on
  // hover/focus and under prefers-reduced-motion.
  useEffect(() => {
    if (heroCount <= 1 || heroPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setHeroIndex((i) => (i + 1) % heroCount), 7000)
    return () => clearInterval(id)
  }, [heroCount, heroIndex, heroPaused])

  const [homeSort, setHomeSort] = useState<'latest' | 'popular'>('latest')
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const family of browseFamilies ?? []) {
      if (family.category && !['None', 'null'].includes(family.category)) {
        counts.set(family.category, (counts.get(family.category) ?? 0) + 1)
      }
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [browseFamilies])
  const totalConversions = categoryCounts.find(([category]) => category === 'total_conversion')?.[1]
  const visibleMods = homeSort === 'latest' ? families.slice(0, 6) : popularMods.filter(mod => (mod.download_count ?? 0) > 0).slice(0, 6)
  const loadingMods = homeSort === 'latest' ? loadingFamilies : loadingPopular

  const heroThumb = heroSlide?.thumbnail_url && heroSlide.thumbnail_url !== 'None' ? heroSlide.thumbnail_url : null

  return (
    <div className="space-y-0">
      {/* ── Featured Hero carousel ── */}
      {heroSlides && heroSlide ? (
        <section
          className="hero-container px-4 py-8 sm:py-10"
          tabIndex={heroCount > 1 ? 0 : undefined}
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onFocus={() => setHeroPaused(true)}
          onBlur={() => setHeroPaused(false)}
          onKeyDown={(e) => {
            if (heroCount <= 1) return
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              heroPrev()
            }
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              heroNext()
            }
          }}
        >
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 items-center">
            {/* Hero artwork */}
            <div className="w-full lg:w-1/2 order-first lg:order-last aspect-video relative overflow-hidden border border-border bg-card">
              {heroThumb ? (
                <img
                  src={heroThumb}
                  alt={isProtocolSlide(heroSlide) ? heroSlide.title : heroSlide.name}
                  className="absolute inset-0 w-full h-full object-contain"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-hsl(var(--uac-maroon)) to-hsl(var(--background))">
                  <img src="/app-icon.png" alt="" className="size-16 opacity-30 mb-3" />
                  <span className="text-sm font-sans tracking-[0.3em] uppercase text-muted-foreground/40">
                    UAC Registry
                  </span>
                </div>
              )}
              {/* Gradient fade on left side */}
              <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-black/40 to-transparent pointer-events-none" />
            </div>

            {/* Hero text */}
            <div className="w-full lg:w-1/2 space-y-4">
              {isProtocolSlide(heroSlide) ? (
                <HeroProtocolText protocol={heroSlide} />
              ) : (
                <HeroFamilyText family={heroSlide} />
              )}
            </div>
          </div>

          {/* Carousel controls */}
          {heroCount > 1 && (
            <div className="max-w-7xl mx-auto mt-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {heroSlides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setHeroIndex(i)}
                    className="hero-dot"
                    data-active={i === safeIndex}
                    aria-label={`Go to slide ${i + 1}`}
                    aria-current={i === safeIndex}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={heroPrev} className="hero-arrow" aria-label="Previous featured protocol">
                  <ChevronLeft className="size-4" />
                </button>
                <button onClick={heroNext} className="hero-arrow" aria-label="Next featured protocol">
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}

      {!heroSlides && (loadingFeatured || loadingProtocols || loadingFamilies) && <Skeleton className="h-72 w-full" />}
      {/* Empty state after the initial catalogue requests settle. */}
      {!heroSlides && !loadingFeatured && !loadingProtocols && !loadingFamilies && !embedded && (
        <section className="px-4 py-16 text-center">
          <img src="/app-icon.png" alt="" className="size-12 opacity-30 mx-auto mb-4" />
          <h1 className="text-2xl font-sans tracking-[0.25em] uppercase text-foreground">
            UAC Registry
          </h1>
          <p className="mt-3 text-sm text-muted-foreground max-w-md mx-auto">
            No content published yet. Launch protocols and mods will appear here once submitted through UAC Launch Control.
          </p>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
        <nav className="store-browse-paths" aria-label="Ways to browse">
          <Link to="/mods"><span>Browse mods</span><small>{browseFamilies ? `${browseFamilies.length} projects` : 'Explore the catalogue'}</small></Link>
          <Link to="/protocols"><span>Find a protocol</span><small>{protocolData ? `${protocolData.total} curated setups` : 'Curated mod setups'}</small></Link>
          <Link to="/mods?category=total_conversion"><span>Total conversions</span><small>{totalConversions !== undefined ? `${totalConversions} projects` : 'Discover a different world'}</small></Link>
          <Link to="/mods?sort=popular"><span>Most downloaded</span><small>Browse by community downloads</small></Link>
        </nav>

        <section className="space-y-4" aria-labelledby="home-mods-heading">
          <div className="flex items-center flex-wrap gap-3">
            <h2 id="home-mods-heading" className="text-lg mr-auto">{homeSort === 'latest' ? 'Latest Mods' : 'Most Downloaded Mods'}</h2>
            <div className="flex gap-1" role="group" aria-label="Home mod selection">
              <button type="button" className="browse-button" aria-pressed={homeSort === 'latest'} onClick={() => setHomeSort('latest')}>Latest</button>
              <button type="button" className="browse-button" aria-pressed={homeSort === 'popular'} onClick={() => setHomeSort('popular')}>Popular</button>
            </div>
            <Link to={homeSort === 'latest' ? '/mods?sort=updated_at' : '/mods?sort=popular'} className="text-sm text-accent-highlight hover:underline">View all mods</Link>
          </div>
          {loadingMods ? <div className="catalog-grid">{Array.from({ length: 6 }, (_, index) => <Skeleton className="h-64" key={index} />)}</div>
            : visibleMods.length > 0 ? <div className="catalog-grid">{visibleMods.map(mod => <ModCard key={mod.id} mod={mod} />)}</div>
              : <p className="registry-empty">{homeSort === 'popular' ? 'No mod downloads have been tracked yet.' : 'No mods registered yet.'}</p>}
        </section>

        <section className="space-y-4" aria-labelledby="home-protocols-heading">
          <div className="flex items-center flex-wrap gap-3">
            <h2 id="home-protocols-heading" className="text-lg mr-auto">Discover a Protocol</h2>
            <Link to="/protocols" className="text-sm text-accent-highlight hover:underline">View all protocols</Link>
          </div>
          {loadingProtocols ? <Skeleton className="h-48" /> : protocols.length > 0
            ? <div className="catalog-grid">{protocols.slice(0, 3).map(protocol => <ProtocolCard key={protocol.id} protocol={protocol} />)}</div>
            : <p className="registry-empty">No protocols yet.</p>}
        </section>

        <section className="space-y-4" aria-labelledby="home-categories-heading">
          <h2 id="home-categories-heading" className="text-lg">Browse by Category</h2>
          {loadingCatalog ? <Skeleton className="h-12" /> : catalogError ? <p className="registry-empty">Could not load the mod categories. <button type="button" className="text-accent-highlight" onClick={() => void refetchCatalog()}>Try again</button></p>
            : <div className="flex flex-wrap gap-2">{categoryCounts.map(([category, count]) => <Link key={category} to={`/mods?category=${encodeURIComponent(category)}`} className="browse-button">{displayLabel(category)} <span className="text-muted-foreground">({count})</span></Link>)}</div>}
        </section>
      </div>
    </div>
  )
}

function HeroProtocolText({ protocol }: { protocol: Protocol }) {
  return (
    <>
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.2em] text-accent-highlight border border-accent-highlight/30 px-2 py-0.5 bg-accent-highlight/5">
          Featured Protocol
        </span>
      </div>
      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-sans tracking-wide text-foreground">
        {protocol.title}
      </h1>
      {protocol.description ? (
        <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
          {markdownExcerpt(protocol.description, 220)}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
          A curated launch protocol for UAC Launch Control.
        </p>
      )}
      <div className="flex items-center gap-3 pt-2">
        <Link to={`/protocols/${protocol.slug}`} className="hero-cta">
          <Download className="size-4" />
          View Protocol
        </Link>
        <Link to="/protocols" className="hero-cta-secondary">
          Browse All
          <ChevronRight className="size-3.5" />
        </Link>
      </div>
    </>
  )
}

function HeroFamilyText({ family }: { family: ModFamily }) {
  return (
    <>
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.2em] text-accent-highlight border border-accent-highlight/30 px-2 py-0.5 bg-accent-highlight/5">
          Featured Mod
        </span>
        {family.category && (
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {family.category}
          </span>
        )}
      </div>
      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-sans tracking-wide text-foreground">
        {family.name}
      </h1>
      {family.description ? (
        <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
          {markdownExcerpt(family.description, 220)}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
          A community mod for UAC Launch Control.
        </p>
      )}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {family.author && <span>by <Link to={`/mods?author=${encodeURIComponent(family.author)}`} className="hover:text-accent-highlight hover:underline">{family.author}</Link></span>}
        <span>·</span>
        <span className="flex items-center gap-1">
          <Package className="size-3" />
          {family.mod_count ?? 0} mod{(family.mod_count ?? 0) !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="flex items-center gap-3 pt-2">
        <Link to={`/mods/${family.id}`} className="hero-cta">
          <Download className="size-4" />
          View Details
        </Link>
        <Link to="/mods" className="hero-cta-secondary">
          Browse All
          <ChevronRight className="size-3.5" />
        </Link>
      </div>
    </>
  )
}
