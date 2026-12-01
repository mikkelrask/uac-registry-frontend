import { Link } from 'react-router-dom'

const linkClassName = 'text-accent-highlight underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring'

export function AboutPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-10">
      <header className="space-y-4">
        <h1 className="storefront-section-title text-2xl">About UAC Registry</h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          UAC Registry brings community-made Doom mods and curated mod setups together
          in one place. It helps you discover something to play, find its files and
          sources, and use it with{' '}
          <a href="https://uac-soft.online" target="_blank" rel="noopener noreferrer" className={linkClassName}>
            UAC Launch Control
          </a>.
        </p>
      </header>

      <section aria-labelledby="using-the-registry">
        <h2 id="using-the-registry" className="text-lg mb-5">What you can find here</h2>
        <dl className="grid gap-6 sm:grid-cols-2 text-base leading-relaxed">
          <div className="space-y-2">
            <dt><Link to="/mods" className={linkClassName}>Mods</Link></dt>
            <dd className="text-muted-foreground">
              Individual projects, from maps and gameplay changes to total conversions.
              Each listing brings together project information, registered versions,
              and download links.
            </dd>
          </div>
          <div className="space-y-2">
            <dt><Link to="/protocols" className={linkClassName}>Protocols</Link></dt>
            <dd className="text-muted-foreground">
              Curated mod setups for UAC Launch Control, with an ordered mod list and
              information about supported games and source ports. A protocol helps
              you put the pieces together for a particular way to play.
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="sources-and-credits" className="border-t border-border pt-8 space-y-5">
        <h2 id="sources-and-credits" className="text-lg">Sources &amp; credits</h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          The registry builds on the work of mod authors and the Doom community.
          Project information and download links come from sources including:
        </p>
        <ul className="list-disc pl-5 space-y-4 text-base leading-relaxed text-muted-foreground marker:text-accent-highlight">
          <li>
            <a href="https://www.moddb.com/" target="_blank" rel="noopener noreferrer" className={linkClassName}>ModDB</a>
            {' '}&mdash; project descriptions, author information, thumbnails, and screenshots for some listings.
          </li>
          <li>
            <a href="https://www.doomworld.com/idgames/" target="_blank" rel="noopener noreferrer" className={linkClassName}>Doomworld / idgames</a>
            {' '}&mdash; mod releases and download links, alongside author websites and other community mirrors.
          </li>
          <li>
            <a href="https://www.doomworld.com/cacowards/2024/" target="_blank" rel="noopener noreferrer" className={linkClassName}>The Cacowards</a>
            {' '}&mdash; a source for curated discoveries, including the registry&apos;s Cacoward 2024 selection.
          </li>
        </ul>
        <p className="text-base leading-relaxed text-muted-foreground">
          Mod downloads link to external sources. Visit the project website and
          download links on each listing for the original release, full credits,
          and updates. All credit for the mods and their artwork belongs to their
          respective creators.
        </p>
      </section>
    </article>
  )
}
