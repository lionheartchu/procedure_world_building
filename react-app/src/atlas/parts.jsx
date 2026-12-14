import QuietNav from '../components/QuietNav'
import { ASSETS } from './assets'
import { CHAPTERS } from './content'
import { DOCS, docUrl } from './docs'
import { atlasNavigate, leaveFor } from './navigation'
import { HABITAT_PATH, softLink } from '../lib/route'

/** A link within the Atlas: a real href (so it can be opened in a new tab), with soft navigation. */
export function Link({ to, children, ...rest }) {
  const onClick = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    atlasNavigate(to)
  }
  return (
    <a href={to} onClick={onClick} {...rest}>
      {children}
    </a>
  )
}

/** A link out to Explore or the Studies. */
export function AppLink({ studies = false, children, ...rest }) {
  const onClick = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    leaveFor(studies)
  }
  return (
    <a href="/" onClick={onClick} {...rest}>
      {children}
    </a>
  )
}

/**
 * An image, or one panel of a labelled sheet (its crop), at its own
 * proportions, or trimmed (centred, never beyond its crop) to `ratio`.
 * Lazy unless asked otherwise.
 */
export function Picture({ asset, className = '', eager = false, name, fill = false, ratio, enlarge = false }) {
  const [W, H] = asset.size
  let [x, y, w, h] = asset.crop ?? [0, 0, W, H]
  if (ratio) {
    if (w / h > ratio) {
      x += (w - h * ratio) / 2
      w = h * ratio
    } else {
      y += (h - w / ratio) / 2
      h = w / ratio
    }
  }
  const cropped = !!asset.crop || !!ratio
  // A crop's height is set too, not left to load: an unloaded image of no height, offset outside its frame, never
  // reaches the viewport through the frame's clip, so a lazy one would never load.
  const style = cropped
    ? { width: `${(W / w) * 100}%`, height: `${(H / h) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }
    : undefined
  const picture = (
    <div className={`atlas-pic${cropped ? ' is-crop' : ''}${fill ? ' is-fill' : ''} ${className}`} style={{ aspectRatio: fill ? undefined : `${w} / ${h}`, viewTransitionName: name }}>
      <img src={asset.src} alt={asset.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" style={style} />
    </div>
  )
  if (!enlarge) return picture
  return (
    <a className="plate-zoom" href={asset.src} target="_blank" rel="noreferrer"
      aria-label={`Open full-size image in a new tab: ${asset.caption}`}>
      {picture}
      <span aria-hidden="true">↗</span>
    </a>
  )
}

/** Where a statement or an image comes from: the document on the repository. */
export function DocRef({ doc, label }) {
  const url = docUrl(doc)
  if (!url) return null
  return (
    <a className="atlas-docref" href={url} target="_blank" rel="noreferrer">
      {label ?? DOCS[doc].title}
    </a>
  )
}

/** An image's caption, then quietly what it is and where it comes from. */
export function Caption({ asset, caption = true, name }) {
  const ai = asset.prov?.startsWith('AI-generated')
  return (
    <figcaption>
      {caption && (
        <span className="atlas-caption">
          {name && <strong className="element-name">{name}</strong>}
          {asset.caption}
        </span>
      )}
      <span className={`atlas-prov${ai ? ' is-ai' : ''}`}>{asset.prov}</span>
      <DocRef doc={asset.doc} />
    </figcaption>
  )
}

/** An image with its caption, what it is, and its source. */
export function Figure({ id, name, enlarge, className = '', eager = false, caption = true, style }) {
  const asset = ASSETS[id]
  return (
    <figure className={`atlas-figure ${className}`} style={style}>
      <Picture asset={asset} eager={eager} enlarge={enlarge} />
      <Caption asset={asset} caption={caption} name={name} />
    </figure>
  )
}

/**
 * The global navigation, as on every Atlas page: quiet until it is wanted
 * (QuietNav). `right` stays shown: a light way back.
 */
export function AtlasHeader({ tone = 'light', right, always = false }) {
  return (
    <header className={`atlas-top tone-${tone}`}>
      <QuietNav label="Residual Ecology: menu" always={always}>
        <Link to="/atlas" className="atlas-brand">
          Residual Ecology
        </Link>
        <nav className="atlas-nav" aria-label="Main">
          <AppLink>Explore</AppLink>
          <a href={HABITAT_PATH} onClick={softLink(HABITAT_PATH)}>
            Habitat
          </a>
          <Link to="/atlas/portal" aria-current="page">
            Atlas
          </Link>
          <AppLink studies>Studies</AppLink>
        </nav>
      </QuietNav>
      {right}
    </header>
  )
}

/** The five chapters, as a quiet numbered index. */
export function ChapterIndex({ current }) {
  return (
    <ol className="atlas-index" aria-label="Chapters">
      {CHAPTERS.map((c) => (
        <li key={c.id} className={c.id === current ? 'is-current' : ''}>
          <Link to={`/atlas/${c.id}`} aria-current={c.id === current ? 'page' : undefined}>
            <span>{c.number}</span> {c.title}
          </Link>
        </li>
      ))}
    </ol>
  )
}
