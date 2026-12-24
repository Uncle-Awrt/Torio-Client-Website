'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import SiteHeader from './components/SiteHeader'
import styles from './page.module.css'
import downloadsData from '../data/downloads.json'

const FALLBACK_DOWNLOADS = 1414
const REPO_RELEASES_URL = 'https://github.com/Uncle-Awrt/Torio-Client/releases/latest'
const DISCORD_URL = 'https://discord.gg/xq8sWQhuXG'
const GITHUB_URL = 'https://github.com/Uncle-Awrt/Torio-Client'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const asset = (path: string) => `${BASE}${path.startsWith('/') ? path : `/${path}`}`

const DOCS_ENABLED = !!process.env.NEXT_PUBLIC_DOCS_ENABLED

const TOTAL_MODULES = '100+'

// features shown two by two, screenshot above text
const FEATURES = [
  {
    title: 'HUD Editor',
    body: 'Move and resize every HUD element on screen.',
    img: { src: 'images/hud_editor.webp', w: 1920, h: 1080, alt: 'HUD editor with a named box around each HUD element, such as Armor HUD, Radar, Target HUD, Inventory View and Potion HUD, and the Array List with a minus button on each entry' },
  },
  {
    title: 'Emotes',
    body: '30 emotes from one wheel.',
    img: { src: 'images/emote_wheel.webp', w: 1920, h: 1080, alt: 'Emote wheel open over the game, on the Dance page' },
  },
  {
    title: 'Cosmetics',
    body: 'Hats, wings, pets and capes, or draw a cape of your own. Only you see them.',
    img: { src: 'images/cosmetics.webp', w: 1920, h: 1080, alt: 'Player seen from behind with a headband, a cape with the Torio chick, a small round pet at the shoulder, a purple magic circle at the feet and a white cat in glasses' },
  },
  {
    title: 'Version Switcher',
    body: 'Install any supported Minecraft version from the connect screen.',
    img: { src: 'images/version_switcher.webp', w: 758, h: 598, alt: 'Switch Minecraft Version screen with a Download button for each version, from 26.71 down' },
  },
]

type Shot = { src: string; w: number; h: number; alt: string }

// solid is shown first; glass is the same gui with the blur turned on
const GUI_MODES: { id: string; label: string; title: string; glass: Shot; solid?: Shot }[] = [
  {
    id: 'window',
    label: 'Window',
    title: 'One window, every module',
    glass: { src: 'images/gui_glass_window.webp', w: 1920, h: 1080, alt: 'Glass-mode GUI window over Minecraft, showing Combat modules' },
    solid: { src: 'images/gui_window.webp', w: 1920, h: 1080, alt: 'Solid-mode GUI window over Minecraft, showing Combat modules' },
  },
  {
    id: 'clickgui',
    label: 'Click GUI',
    title: 'Every category open at once',
    glass: { src: 'images/gui_glass_clickgui.webp', w: 1920, h: 1080, alt: 'Glass-mode click GUI with Combat, Movement, Visual, HUD and Utility panels' },
    solid: { src: 'images/gui_ingame.webp', w: 1920, h: 1080, alt: 'Solid-mode click GUI with Combat, Movement, Visual, HUD and Utility panels' },
  },
  {
    id: 'external',
    label: 'External',
    title: 'Or keep it out of the game',
    glass: { src: 'images/gui_external_side_glass.webp', w: 1770, h: 774, alt: 'Glass-mode GUI window next to the Minecraft window, showing Utility modules' },
    solid: { src: 'images/gui_external_side.webp', w: 1770, h: 774, alt: 'Solid-mode GUI window next to the Minecraft window, showing Combat modules' },
  },
]

function DownloadButton({ large, exeUrl, zipUrl, latestUrl }: { large?: boolean; exeUrl: string | null; zipUrl: string | null; latestUrl: string }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const cls = `${styles.button} ${styles.downloadButton} ${large ? styles.buttonLarge : ''}`

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  if (!(exeUrl && zipUrl)) return <a href={latestUrl} className={cls}>Download</a>

  return (
    <div className={styles.downloadWrapper} ref={wrapRef}>
      <button ref={btnRef} type="button" className={cls} onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open}>
        Download
        <svg className={`${styles.downloadCaret} ${open ? styles.caretOpen : ''}`} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path d="M4.5 7.5l5.5 5.5 5.5-5.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className={styles.downloadMenu}>
          <a href={exeUrl} download className={styles.downloadMenuItem} onClick={() => setOpen(false)}>
            <span className={styles.downloadMenuLabel}>.exe</span>
            <span className={styles.downloadMenuHint}>windows standalone</span>
          </a>
          <a href={zipUrl} download className={styles.downloadMenuItem} onClick={() => setOpen(false)}>
            <span className={styles.downloadMenuLabel}>.zip</span>
            <span className={styles.downloadMenuHint}>portable archive</span>
          </a>
        </div>
      )}
    </div>
  )
}

// the mascot waddles along the footer line once, the first time the footer comes into view, then sits
function WalkingChick() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'waiting' | 'walking' | 'sat'>('waiting')
  const [squish, setSquish] = useState(0)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setState('sat'); return }
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      // ~110px per second, whatever the screen width
      const ms = Math.min(8000, Math.max(2500, (track.offsetWidth * 0.8 / 110) * 1000))
      track.style.setProperty('--walk-ms', `${Math.round(ms)}ms`)
      setState('walking')
      io.disconnect()
    }, { rootMargin: '0px 0px -60px 0px' }) // start once the footer line is a little way into view
    io.observe(track.parentElement ?? track)
    return () => io.disconnect()
  }, [])

  const stateClass = state === 'walking' ? styles.chickWalking : state === 'sat' ? styles.chickSat : ''

  return (
    <div className={styles.chickTrack} ref={trackRef} aria-hidden="true">
      <button
        type="button"
        tabIndex={-1}
        className={`${styles.chick} ${stateClass}`}
        onAnimationEnd={(e) => { if (e.target === e.currentTarget) setState('sat') }}
        onClick={() => { if (state === 'sat') setSquish((n) => n + 1) }}
      >
        <img key={squish} src={asset('images/torio-chick.png')} alt="" width={218} height={218} className={squish ? styles.chickSquish : ''} />
      </button>
    </div>
  )
}

// every screenshot of the showcase, solid and glass, so all of them load with the page
const GUI_SHOTS = GUI_MODES.flatMap((m) => (m.solid ? [m.solid, m.glass] : [m.glass]))

function GuiShowcase() {
  const [modeId, setModeId] = useState(GUI_MODES[0].id)
  const [glass, setGlass] = useState(false)
  const mode = GUI_MODES.find((m) => m.id === modeId) ?? GUI_MODES[0]
  const shot = !glass && mode.solid ? mode.solid : mode.glass

  return (
    <div className={styles.showcase}>
      <div className={styles.showcaseBar}>
        <div className={styles.tabs} role="tablist" aria-label="GUI modes">
          {GUI_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === modeId}
              className={`${styles.tab} ${m.id === modeId ? styles.tabActive : ''}`}
              onClick={() => setModeId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* all screenshots are in the page from the start and stacked; switching only changes which one
          is visible, so there is no download or decode when you click a tab */}
      <div className={styles.showcaseFrame} role="tabpanel">
        {GUI_SHOTS.map((s) => {
          const active = s === shot
          return (
            <div key={s.src} className={`${styles.showcaseLayer} ${active ? styles.showcaseLayerActive : ''}`} aria-hidden={!active}>
              {/* blurred copy fills the letterbox when the screenshot isn't 16:9 */}
              {Math.abs(s.w / s.h - 16 / 9) > 0.01 && (
                <div className={styles.showcaseBackdrop} style={{ backgroundImage: `url(${asset(s.src)})` }} />
              )}
              <img src={asset(s.src)} alt={active ? s.alt : ''} width={s.w} height={s.h} className={styles.showcaseImage} decoding="async" />
            </div>
          )
        })}
      </div>

      <div className={styles.showcaseCaption}>
        <div className={styles.showcaseText}>
          <h3>{mode.title}</h3>
        </div>
        {/* under the image so it reads as "change this picture" */}
        {mode.solid && (
          <div className={styles.themeSwitch} role="group" aria-label="GUI style">
            {[false, true].map((g) => (
              <button
                key={String(g)}
                type="button"
                aria-pressed={glass === g}
                className={`${styles.themeOption} ${glass === g ? styles.themeOptionActive : ''}`}
                onClick={() => setGlass(g)}
              >
                {g ? 'glass' : 'solid'}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Home() {
  const downloads = downloadsData.downloads ?? FALLBACK_DOWNLOADS
  const latestUrl = downloadsData.latestUrl || REPO_RELEASES_URL
  const exeUrl = downloadsData.exeUrl ?? null
  const zipUrl = downloadsData.zipUrl ?? null

  const onMascotClick = () => {
    if (Math.random() < 0.01) new Audio(asset('sounds/easteregg.wav')).play().catch(() => {})
  }

  return (
    <div className={styles.container}>
      <div className={styles.background} aria-hidden="true" />
      <div className={styles.noise} aria-hidden="true" />
      <SiteHeader />

      <main className={styles.main}>
        <section className={styles.hero}>
          {/* the app icon; like in the client, clicking it has a 1% chance of the easter-egg sound */}
          <button type="button" className={styles.mascot} onClick={onMascotClick} aria-label="Torio">
            <img src={asset('images/icon.png')} alt="" width={256} height={256} />
          </button>
          <div className={styles.heroText}>
            <h1 className={styles.title}>TorioGhost</h1>
            <p className={styles.subtitle}>A free external ghost client for Minecraft Bedrock</p>
            <div className={styles.actions}>
              <DownloadButton large exeUrl={exeUrl} zipUrl={zipUrl} latestUrl={latestUrl} />
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={`${styles.button} ${styles.ghostButton}`}>GitHub</a>
              <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={`${styles.button} ${styles.ghostButton}`}>Discord</a>
            </div>
            <ul className={styles.heroMeta}>
              <li>
                <img src={asset('download.svg')} alt="" className={styles.downloadsIcon} width={16} height={16} aria-hidden="true" />
                {downloads.toLocaleString()} downloads
              </li>
              <li>Bedrock 26.30 – 26.71</li>
              <li>Windows 10 &amp; 11</li>
              <li>Written in C++</li>
            </ul>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="modules-heading">
          <header className={styles.sectionHead}>
            <h2 id="modules-heading" className={styles.sectionTitle}>{TOTAL_MODULES} modules</h2>
          </header>
          <GuiShowcase />
        </section>

        <section className={styles.section} aria-labelledby="features-heading">
          <header className={styles.sectionHead}>
            <h2 id="features-heading" className={styles.sectionTitle}>Also in the client</h2>
          </header>
          <div className={styles.features}>
            {FEATURES.map((f) => (
              <article key={f.title} className={styles.feature}>
                <div className={styles.featureMedia}>
                  <img src={asset(f.img.src)} alt={f.img.alt} width={f.img.w} height={f.img.h} loading="lazy" />
                </div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.cta}`} aria-labelledby="cta-heading">
          <h2 id="cta-heading" className={styles.sectionTitle}>Download TorioGhost</h2>
          <div className={`${styles.actions} ${styles.ctaActions}`}>
            <DownloadButton large exeUrl={exeUrl} zipUrl={zipUrl} latestUrl={latestUrl} />
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={`${styles.button} ${styles.ghostButton}`}>Join the Discord</a>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <WalkingChick />
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <img src={asset('images/icon.png')} alt="" width={22} height={22} />
            <span>TorioGhost External</span>
          </div>
          <p className={styles.footerLinks}>
            <a href="https://github.com/Uncle-Awrt/Torio-Client/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>License</a>
            {DOCS_ENABLED && <Link href="/docs" className={styles.footerLink}>Docs</Link>}
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>GitHub</a>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>Discord</a>
          </p>
        </div>
        <p className={styles.footerNote}>&copy; 2025 - 2026 TorioGhost External. not affiliated with mojang or microsoft. use at your own risk.</p>
      </footer>
    </div>
  )
}
