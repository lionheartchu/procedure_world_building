import { useState } from 'react'
import donor from './exchange-g5-101.webp'
import newborn from './exchange-g5-7.webp'
import { ASSETS } from './assets'
import { CHAPTERS } from './content'
import { AtlasHeader, Caption, ChapterIndex, DocRef, Figure, Link, Picture } from './parts'

/**
 * One chapter, from its entry in content.js: its number, title and a short introduction beside one annotated image;
 * a few curated sections of the project's own images; two observations and two open questions; further reading; an
 * archive of dense sheets and boards, closed until asked for; the neighbouring chapters.
 */

/** The chapter's image, with its numbered notes pinned to what they describe. */
function Hero({ chapter }) {
  const { hero, id } = chapter
  const asset = ASSETS[hero.asset]
  return (
    <figure className="chapter-hero">
      <div className="hero-frame" style={{ viewTransitionName: `atlas-hero-${id}` }}>
        <Picture asset={asset} eager />
        {hero.notes.map((note, k) => (
          <div
            key={note.title}
            className={`hero-note${(note.side ?? (note.x > 0.6 ? 'left' : 'right')) === 'left' ? ' to-left' : ''}`}
            style={{ left: `${note.x * 100}%`, top: `${note.y * 100}%`, '--dy': `${note.dy ?? 0}rem` }}
          >
            <span className="hero-dot" aria-hidden="true">
              {k + 1}
            </span>
            <span className="hero-note-label">
              <span className="hero-note-title">{note.title}</span>
              <span className="hero-note-text">{note.text}</span>
            </span>
          </div>
        ))}
      </div>
      <Caption asset={asset} />
      {hero.notes.length > 0 && (
        // The notes again, as a list, for narrow screens and for reading.
        <ol className="hero-notes-list">
          {hero.notes.map((note) => (
            <li key={note.title}>
              <strong>{note.title}.</strong> {note.text}
            </li>
          ))}
        </ol>
      )}
    </figure>
  )
}

/** A section's heading; research after the Final Review says so, quietly. */
function Head({ title, extended }) {
  return (
    <header className="block-head">
      <h2>{title}</h2>
      {extended && <span className="atlas-extended">Extended research · {extended === true ? 'ahab12' : extended}</span>}
    </header>
  )
}

/** A section's opening lines. */
function Lede({ text }) {
  if (!text) return null
  return [].concat(text).map((t) => (
    <p key={t} className="block-lede">
      {t}
    </p>
  ))
}

/** Steps in one direction, joined by a single line. */
function Chain({ block }) {
  return (
    <>
      <ol className="chain" style={{ '--n': block.items.length }}>
        {block.items.map((item, k) => (
          <li key={item.title}>
            <span className="chain-number">{String(k + 1).padStart(2, '0')}</span>
            <span className="chain-title">{item.title}</span>
            <span className="chain-text">{item.text}</span>
          </li>
        ))}
      </ol>
      {block.note && <p className="block-note">{block.note}</p>}
    </>
  )
}

/** Moments of one process, in order, each with its own line; one line of provenance beneath. */
function Sequence({ block }) {
  return (
    <>
      <ol className={`sequence layout-${block.layout ?? 'row'}`} style={{ '--n': block.frames.length }}>
        {block.frames.map((id, k) => (
          <li key={id}>
            <Picture asset={ASSETS[id]} enlarge={block.enlarge} />
            <span className="sequence-step">{block.steps?.[k] ?? String(k + 1).padStart(2, '0')}</span>
            <span className="sequence-text">{ASSETS[id].caption}</span>
          </li>
        ))}
      </ol>
      <p className="sequence-source">
        <span className="atlas-prov">{block.prov ?? ASSETS[block.frames[0]].prov}</span>
        <DocRef doc={block.doc ?? ASSETS[block.frames[0]].doc} />
      </p>
    </>
  )
}

/** Images at different scales on one grid: a composition, not a row of cards. */
function Mosaic({ block }) {
  return (
    <div className="mosaic">
      {block.items.map((item) => (
        <Figure key={item.asset} id={item.asset} name={item.name} className="mosaic-item" style={{ '--span': item.span, '--lift': item.lift ?? 0 }} />
      ))}
    </div>
  )
}

/** Two ways of meeting one thing, side by side. */
function Pair({ block }) {
  return (
    <div className="pair">
      {block.items.map((item) => (
        <article key={item.asset} className="pair-item">
          <Figure id={item.asset} />
          {item.title && <h3>{item.title}</h3>}
          {item.text && <p>{item.text}</p>}
        </article>
      ))}
    </div>
  )
}

/** Forms set out as on a specimen plate: families, one rule at three seeds, the form against its material. */
function Specimens({ block }) {
  return (
    <div className="specimens">
      <div className="specimen-families">
        {block.families.map((id) => (
          <Figure key={id} id={id} className="specimen" />
        ))}
      </div>
      <div className="specimen-seeds">
        <h3>{block.seeds.title}</h3>
        <div className="specimen-row">
          {block.seeds.items.map((id) => (
            <figure key={id} className="specimen-seed">
              <Picture asset={ASSETS[id]} />
              <figcaption>{ASSETS[id].caption}</figcaption>
            </figure>
          ))}
        </div>
        <p className="specimen-note">{block.seeds.note} <DocRef doc={block.doc} /></p>
      </div>
      <div className="specimen-detail">
        {block.detail.map((id) => (
          <figure key={id} className="specimen-close">
            <Picture asset={ASSETS[id]} />
            <figcaption>{ASSETS[id].caption}</figcaption>
          </figure>
        ))}
        <p className="specimen-note">
          {block.detailNote} <DocRef doc={block.doc} />
        </p>
      </div>
    </div>
  )
}

/** Two images of one moment, one over the other; a handle moves the boundary between them. */
function Compare({ block }) {
  const [at, setAt] = useState(50)
  const a = ASSETS[block.before]
  const b = ASSETS[block.after]
  return (
    <figure className="compare">
      <div className="compare-frame" style={{ aspectRatio: `${b.size[0]} / ${b.size[1]}` }}>
        <img src={b.src} alt={b.alt} loading="lazy" decoding="async" />
        <img className="compare-top" src={a.src} alt={a.alt} loading="lazy" decoding="async" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
        <span className="compare-rule" style={{ left: `${at}%` }} aria-hidden="true" />
        <span className="compare-label is-before">{block.labels[0]}</span>
        <span className="compare-label is-after">{block.labels[1]}</span>
        <input
          className="compare-range"
          type="range"
          min="0"
          max="100"
          value={at}
          onChange={(event) => setAt(Number(event.target.value))}
          aria-label={`${block.labels[0]} and ${block.labels[1]}: move to compare`}
        />
      </div>
      <figcaption>
        <span className="atlas-caption">{block.caption}</span>
        <span className="atlas-prov">{b.prov}</span>
        <DocRef doc={b.doc} />
      </figcaption>
    </figure>
  )
}

/** Short texts side by side. */
function Columns({ block }) {
  return (
    <div className="columns">
      {block.columns.map((c) => (
        <div key={c.title} className="column">
          <h3>{c.title}</h3>
          <p>{c.text}</p>
        </div>
      ))}
    </div>
  )
}

/** One image, given room. */
function Feature({ block }) {
  return <Figure id={block.asset} enlarge={block.enlarge} className={`feature${block.wide ? ' is-wide' : ''}`} />
}

function Threads({ block }) {
  return (
    <ol className="threads">
      {block.items.map((item) => (
        <li key={item.title} className="thread">
          <div className="thread-works">
            <h3>{item.title}</h3>
            {item.works.map((work) => (
              <a key={work.title} href={work.href} target="_blank" rel="noreferrer">
                <cite>{work.title}</cite> <span aria-hidden="true">↗</span>
                <small>{work.by}</small>
              </a>
            ))}
          </div>
          {item.video && (
            <figure>
              <iframe title={item.credit} loading="lazy" src={item.video} allowFullScreen />
              <figcaption>{item.credit}</figcaption>
            </figure>
          )}
          {item.plates && (
            <div className={`thread-plates plates-${item.plates}`}>
              {item.works.map((work) => (
                <figure key={work.plate}>
                  <a href={work.href} target="_blank" rel="noreferrer">
                    <img src={`/atlas-references/${work.plate}`} alt={work.alt} />
                  </a>
                  <figcaption>
                    {work.by} · <a href={work.href} target="_blank" rel="noreferrer"><cite>{work.title}</cite></a>
                    <br />{work.source}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          {item.image && (
            <figure>
              <img src={item.image} alt={item.alt} />
              <figcaption>
                <a href={item.source} target="_blank" rel="noreferrer">{item.credit}</a> ·{' '}
                {item.terms ? <a href={item.terms} target="_blank" rel="noreferrer">{item.license}</a> : item.license}
                {' · '}{item.detail ?? 'Resized'}
              </figcaption>
            </figure>
          )}
          <div className="thread-note">
            <p>{item.note}</p>
            {item.supplement && (
              <a className="atlas-docref" href={item.supplement.href} target="_blank" rel="noreferrer">
                {item.supplement.label} ↗
              </a>
            )}
            {item.doc && <DocRef doc={item.doc} />}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** The research journey as turning points: what changed in the thinking, with its evidence and its studies. */
function Notes({ block }) {
  return (
    <ol className="turns">
      {block.items.map((item, k) => (
        <li key={item.title} className={`turn${item.extended ? ' is-extended' : ''}`}>
          <div className="turn-text">
            <span className="turn-number">{String(k + 1).padStart(2, '0')}</span>
            <h3>{item.title}</h3>
            <p className="turn-studies">
              Studies
              {item.docs.map((doc) => (
                <DocRef key={doc} doc={doc} label={doc.slice(5).toUpperCase()} />
              ))}
              {item.extended && <span className="atlas-extended">Extended research</span>}
            </p>
            <p>{item.text}</p>
            <p className="turn-decision">{item.decision}</p>
          </div>
          <div className={`turn-images count-${item.assets.length}`}>
            {item.assets.map((id) => (
              <Figure key={id} id={id} enlarge />
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Labelled images of one kind. */
function Collection({ block }) {
  return (
    <div className="collection">
      {block.items.map((id) => (
        <Figure key={id} id={id} />
      ))}
    </div>
  )
}

/** Passes that were tried and left, each with what it redirected. */
function SetAside({ block }) {
  return (
    <ul className="set-aside">
      {block.items.map((item) => (
        <li key={item.asset}>
          <Picture asset={ASSETS[item.asset]} enlarge />
          <p>{item.text}</p>
          <p className="set-aside-source">
            <span className="atlas-prov">{ASSETS[item.asset].prov}</span>
            {(item.docs ?? [ASSETS[item.asset].doc]).map((d) => (
              <DocRef key={d} doc={d} />
            ))}
          </p>
        </li>
      ))}
    </ul>
  )
}

/** The complete record, elsewhere. */
function Links({ block }) {
  return (
    <ul className="record-links">
      {block.items.map((d) => (
        <li key={d}>
          <DocRef doc={d} />
        </li>
      ))}
    </ul>
  )
}

/** Study 43, colony 6. The paths show relationships, not sampled coordinates. */
function Exchange({ block }) {
  return (
    <div className="exchange">
      <figure className="exchange-drawing">
        <svg viewBox="0 0 960 365" role="img" aria-label="A donor releases films into the air. They settle to the east and form a newborn. Later the donor sends support through a vein to that same newborn.">
          <defs>
            <linearGradient id="fold" x1="0" y1="0" x2="0.8" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".48" stopColor="#afa9db" stopOpacity=".48" />
              <stop offset="1" stopColor="#574c8c" stopOpacity=".12" />
            </linearGradient>
            <radialGradient id="deposit">
              <stop stopColor="#8476b9" stopOpacity=".62" />
              <stop offset="1" stopColor="#bab1df" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g fill="none" stroke="#a19ac3" strokeWidth=".8">
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d={`M15 ${226+i*2} Q150 ${209+i*4} 294 ${222+i} T610 ${225+i*3} T945 ${219+i*2}`} opacity={1-i/10} />
            ))}
          </g>
          <ellipse cx="758" cy="225" rx="138" ry="26" fill="url(#deposit)" />
          <image href={donor} x="85" y="80" width="264" height="147" />
          <image href={newborn} x="744" y="143" width="149" height="83" />
          <path d="M309 101 C453 -20 641 63 754 219" fill="none" stroke="#8075b3" strokeDasharray="3 6" strokeWidth="1.5" />
          <g fill="url(#fold)" stroke="#7566a1" strokeWidth=".9">
            <path d="M339 69 Q356 80 379 53 L385 65 Q361 82 346 86Z" />
            <path d="M416 47 C436 57 443 28 463 47 L455 56 C442 40 434 67 414 54Z" />
            <path d="M502 43 C516 54 528 41 547 60 L543 69 Q519 49 501 58Z" />
            <path d="M607 84 Q613 105 643 107 L639 122 Q613 111 607 84Z" />
            <path d="M673 130 Q706 146 694 162 L684 155 Q695 146 673 130Z" />
            <path d="M717 178 Q739 174 735 202 L724 195 Q732 184 717 178Z" />
          </g>
          <path d="M566 61 l14 13 -19 -2" fill="none" stroke="#655892" strokeWidth="2" />
          <g fill="none" stroke="#9b7643">
            <path d="M112 221 C261 364 370 261 472 286 S679 325 758 221" strokeWidth="9" opacity=".18" />
            <path d="M112 221 C261 364 370 261 472 286 S679 325 758 221" strokeWidth="1.5" />
            <path d="M678 278 l16 -5 -10 14" strokeWidth="2" />
            <circle cx="472" cy="286" r="7" fill="#f4dfad" />
          </g>
          <g textAnchor="middle" fill="currentColor" fontSize="28" fontStyle="italic">
            <text x="457" y="28">Airborne films</text>
            <text x="465" y="342">Support through a vein</text>
            <text x="90" y="279">Donor</text>
            <text x="824" y="271">Newborn</text>
          </g>
        </svg>
        <figcaption>Conceptual drawing · <DocRef doc="study43" label="Colony 6, Study 43" /> · Forms from{' '}
          <DocRef doc="study28k" label="Study 28K, G5 seeds 101 and 7" /></figcaption>
      </figure>
      <div className="exchange-evidence">
        <article>
          <h3>Carried east</h3>
          <p>{block.air}</p>
          <Figure id="matter-a-4" enlarge />
        </article>
        <article>
          <h3>Sent in reply</h3>
          <p>{block.ground}</p>
          <Figure id="matter-b-gift" enlarge />
        </article>
      </div>
    </div>
  )
}

function Lifeline({ block }) {
  return (
    <ol className="lifeline">
      {block.items.map(({ asset, title, text }) => (
        <li key={asset}>
          <Picture asset={ASSETS[asset]} ratio={1} />
          <h3>{title}</h3>
          <p>{text}</p>
          <DocRef doc={ASSETS[asset].doc} label={ASSETS[asset].prov} />
        </li>
      ))}
    </ol>
  )
}

function Growth() {
  const asset = ASSETS['life-growth']
  const stages = ['Foot', 'Bud', 'Cup', 'Opening', 'Arch', 'Tail']
  return (
    <figure className="atlas-figure">
      <div className="growth-frames">
        {stages.map((alt, i) => (
          <Picture key={alt} asset={{ ...asset, alt, crop: [(i % 3) * 500, Math.floor(i / 3) * 250, 500, 250] }} />
        ))}
      </div>
      <Caption asset={asset} />
    </figure>
  )
}

/** Still frames from a single viewpoint. Only the recorded moments are selectable. */
function Moments({ block }) {
  const [current, setCurrent] = useState(block.initial ?? 0)
  const asset = ASSETS[block.frames[current]]
  return (
    <figure className="moments atlas-figure">
      <Picture asset={asset} enlarge />
      <div className="moment-strip" role="group" aria-label={block.label ?? block.prov}>
        {block.frames.map((id, index) => (
          <button type="button" key={id} aria-pressed={index === current} onClick={() => setCurrent(index)}>
            <Picture asset={{ ...ASSETS[id], alt: '' }} />
            {block.steps[index]}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">
        <span className="atlas-caption">{asset.caption}</span>
        <span className="atlas-prov">{block.prov}</span>
        <DocRef doc={block.doc ?? asset.doc} />
      </figcaption>
    </figure>
  )
}

const PARTS = {
  exchange: Exchange,
  lifeline: Lifeline,
  growth: Growth,
  moments: Moments,
  chain: Chain,
  sequence: Sequence,
  mosaic: Mosaic,
  pair: Pair,
  specimens: Specimens,
  compare: Compare,
  columns: Columns,
  feature: Feature,
  threads: Threads,
  notes: Notes,
  collection: Collection,
  setAside: SetAside,
  links: Links,
}

/** A section: a heading, its lines, and one or more parts, each with an optional label and lines of its own. */
function Section({ block }) {
  const parts = block.parts ?? [block]
  return (
    <section className={`block block-${block.type ?? 'section'}`}>
      <Head title={block.title} extended={block.extended} />
      <Lede text={block.text} />
      {parts.map((part, k) => {
        const Part = PARTS[part.type]
        if (!Part) return null
        return (
          <div key={k} className={`part part-${part.type}`}>
            {part.label && <h3 className="part-label">{part.label}</h3>}
            {part !== block && <Lede text={part.text} />}
            <Part block={part} />
          </div>
        )
      })}
    </section>
  )
}

export default function Chapter({ chapter }) {
  const at = CHAPTERS.indexOf(chapter)
  const previous = CHAPTERS[at - 1]
  const next = CHAPTERS[at + 1]
  return (
    <main className={`atlas-page atlas-chapter chapter-${chapter.id}`}>
      <AtlasHeader
        right={
          <Link to="/atlas/portal" className="atlas-quiet">
            All chapters
          </Link>
        }
      />

      <section className="chapter-head">
        <div className="chapter-intro">
          <p className="chapter-number">{chapter.number}</p>
          <h1 className="chapter-title">{chapter.title}</h1>
          <p className="atlas-kicker">{chapter.kicker}</p>
          <span className="chapter-rule" aria-hidden="true" />
          <p className="chapter-lede">{chapter.intro}</p>
          <ChapterIndex current={chapter.id} />
        </div>
        <Hero chapter={chapter} />
      </section>

      <div className="chapter-blocks">
        {chapter.blocks.map((block) => (
          <Section key={block.title} block={block} />
        ))}
      </div>

      <section className="chapter-notes">
        <div>
          <h2>Observations</h2>
          <ul className="fine-list">
            {chapter.observations.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Open questions</h2>
          <ul className="fine-list">
            {chapter.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="chapter-further">
        <div className="further-sources">
          <h2>Read further</h2>
          <ul>
            {chapter.sources.map((doc) => (
              <li key={doc}>
                <DocRef doc={doc} />
              </li>
            ))}
          </ul>
        </div>
        {chapter.archive?.length > 0 && (
          <details className="further-archive">
            <summary>
              <span>{chapter.archiveTitle ?? 'More from the archive'}</span>
              <span className="archive-count">{chapter.archive.length}</span>
            </summary>
            <div className="archive-grid">
              {chapter.archive.map((id) => (
                <Figure key={id} id={id} enlarge />
              ))}
            </div>
          </details>
        )}
      </section>

      <nav className="chapter-pager" aria-label="Chapters">
        {previous ? (
          <Link to={`/atlas/${previous.id}`} className="pager-link is-previous">
            <span className="pager-dir">← Previous</span>
            <span className="pager-title">
              {previous.number} {previous.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        <Link to="/atlas/portal" className="pager-portal">
          All chapters
        </Link>
        {next ? (
          <Link to={`/atlas/${next.id}`} className="pager-link is-next">
            <span className="pager-dir">Next →</span>
            <span className="pager-title">
              {next.number} {next.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </main>
  )
}
