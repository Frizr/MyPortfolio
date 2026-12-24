import { type MouseEvent as ReactMouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { profile } from '../data/portfolio'

type LayoutProps = { children: ReactNode }

const navigation = [
  { label: 'Profile', section: 'about' },
  { label: 'Experience', section: 'experience' },
  { label: 'Work', section: 'projects' },
  { label: 'Contact', section: 'contact' },
]

const chapters = [
  { id: 'about', label: 'Profile' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Work' },
  { id: 'skills', label: 'Skills' },
]

function Header({ surface }: { surface: 'light' | 'dark' }) {
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 24)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  const handleSectionClick = (event: ReactMouseEvent<HTMLAnchorElement>, section: string) => {
    setOpen(false)
    if (pathname !== '/') return
    event.preventDefault()
    window.history.replaceState(null, '', `/#${section}`)
    document.getElementById(section)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <header className={`site-header${compact ? ' is-compact' : ''}${surface === 'dark' ? ' on-dark' : ''}`}>
      <Link className="brand" to="/" aria-label="Afrizal Rizky home">
        <span className="brand-mark">AR</span>
        <span className="brand-copy"><strong>Afrizal Rizky</strong><small>Software developer</small></span>
      </Link>

      <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen((value) => !value)}>
        <span>{open ? 'Close' : 'Menu'}</span><i aria-hidden="true" />
      </button>

      <nav id="primary-nav" className={`primary-nav${open ? ' is-open' : ''}`} aria-label="Primary navigation">
        {navigation.map((item) => (
          <Link key={item.label} to={`/#${item.section}`} onClick={(event) => handleSectionClick(event, item.section)}>
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}

function AmbientBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (reduceMotion) {
      video.pause()
      return
    }
    video.play().catch(() => undefined)
  }, [reduceMotion])

  return (
    <div className="ambient-backdrop">
      <video ref={videoRef} className="ambient-video" aria-hidden="true" autoPlay={!reduceMotion} muted loop playsInline preload="metadata" poster="/media/hero-poster.webp">
        <source src="/media/hero-loop.mp4" type="video/mp4" />
      </video>
      <div className="ambient-wash" aria-hidden="true" />
    </div>
  )
}

function ReadingRail() {
  const { pathname } = useLocation()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 150, damping: 28, mass: 0.35 })
  const [active, setActive] = useState('about')
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (pathname !== '/') return
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: '-42% 0px -48% 0px' },
    )
    chapters.forEach(({ id }) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [pathname])

  useEffect(() => {
    if (pathname !== '/') return
    const updateVisibility = () => {
      const hero = document.querySelector<HTMLElement>('.hero')
      setIsVisible(window.scrollY >= Math.max(0, (hero?.offsetTop ?? 0) - 64))
    }
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [pathname])

  if (pathname !== '/' || !isVisible) return null

  return (
    <nav className="reading-rail" aria-label="Page chapters">
      <div className="reading-rail__track" aria-hidden="true"><motion.i style={{ scaleY: progress }} /></div>
      {chapters.map((chapter) => (
        <a key={chapter.id} href={`#${chapter.id}`} className={active === chapter.id ? 'is-active' : ''} aria-current={active === chapter.id ? 'location' : undefined}>
          <span />{chapter.label}
        </a>
      ))}
    </nav>
  )
}

function CinematicIntro() {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()
  const [beat, setBeat] = useState(3)
  const [revealing, setRevealing] = useState(false)
  const openedOnceRef = useRef(false)
  const [open, setOpen] = useState(() => typeof window !== 'undefined' && window.location.pathname === '/')

  const finish = () => {
    openedOnceRef.current = true
    setOpen(false)
  }

  useEffect(() => {
    if (pathname !== '/') {
      openedOnceRef.current = true
      setOpen(false)
      return
    }

    if (openedOnceRef.current) return
    setBeat(3)
    setRevealing(false)
    setOpen(true)
  }, [pathname])

  useEffect(() => {
    if (!open || revealing) return
    const duration = reduceMotion ? 90 : 1335
    const timer = window.setTimeout(() => {
      if (beat === 1) setRevealing(true)
      else setBeat((current) => current - 1)
    }, duration)
    return () => window.clearTimeout(timer)
  }, [beat, open, reduceMotion, revealing])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (pathname !== '/') return null

  const countPose = beat === 3
    ? { x: '-10vw', y: '-7vh', rotate: -4 }
    : beat === 2
      ? { x: '0vw', y: '-2vh', rotate: 1 }
      : { x: '10vw', y: '6vh', rotate: 4 }

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          className="cinematic-intro"
          aria-label="Portfolio opening sequence"
          initial={{ opacity: 0, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }}
          animate={revealing
            ? { opacity: 1, clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 13%)' }
            : { opacity: 1, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }}
          exit={{ opacity: 0 }}
          transition={{ duration: revealing ? (reduceMotion ? 0.14 : 0.98) : 0.22, ease: revealing ? [0.76, 0, 0.24, 1] : 'easeOut' }}
          onAnimationComplete={() => {
            if (revealing) finish()
          }}
        >
          <video className="cinematic-intro__video" aria-hidden="true" autoPlay muted loop playsInline preload="auto" poster="/media/hero-poster.webp">
            <source src="/media/hero-loop.mp4" type="video/mp4" />
          </video>
          <div className="cinematic-intro__wash" aria-hidden="true" />
          <div className="cinematic-intro__frame" aria-hidden="true" />
          <span className="cinematic-intro__mark" aria-hidden="true">AR</span>
          <div className="cinematic-intro__composition" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.span
                key={beat}
                className="cinematic-intro__count-card"
                initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)', scale: 0.88, ...countPose }}
                animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)', scale: 1, ...countPose }}
                exit={{ opacity: 0, clipPath: 'inset(0 0 0 100%)', scale: 0.9 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.48, ease: [0.16, 1, 0.3, 1] }}
              >
                <b>{beat}</b><i aria-hidden="true">{String(beat).padStart(2, '0')}</i>
              </motion.span>
            </AnimatePresence>
          </div>
          <button className="cinematic-intro__skip" type="button" onClick={finish}>Skip opening</button>
          <div className="cinematic-intro__cut" aria-hidden="true" />
        </motion.section>
      )}
    </AnimatePresence>
  )
}

function Footer() {
  return (
    <footer className="site-footer" id="contact" data-surface="dark">
      <div className="footer-main">
        <p>Have a role, project, or difficult product problem?</p>
        <a href={`mailto:${profile.email}`}>Let&apos;s make it work <ArrowUpRight aria-hidden="true" /></a>
      </div>
      <div className="footer-meta">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <div>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="/after-hours/cv/Afrizal-Rizky-Setyawan-en-ats.pdf" target="_blank" rel="noreferrer">Résumé</a>
        </div>
        <span>Gresik / Surabaya, ID</span>
      </div>
    </footer>
  )
}

export function Layout({ children }: LayoutProps) {
  const [surface, setSurface] = useState<'light' | 'dark'>('dark')
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    document.documentElement.dataset.theme = 'paper'
    localStorage.removeItem('portfolio-theme')
  }, [])

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.hash, location.pathname, reduceMotion])

  useEffect(() => {
    const surfaces = Array.from(document.querySelectorAll<HTMLElement>('[data-surface]'))
    if (!surfaces.length) {
      setSurface('light')
      return
    }
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) setSurface((entry.target as HTMLElement).dataset.surface === 'dark' ? 'dark' : 'light')
      }),
      { rootMargin: '-8% 0px -88% 0px' },
    )
    surfaces.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [location.pathname])

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AmbientBackdrop />
      <Header surface={surface} />
      <ReadingRail />
      <main id="main-content">{children}</main>
      <Footer />
      <CinematicIntro />
    </>
  )
}
