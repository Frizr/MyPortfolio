import { type ReactNode, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight, Moon, Pause, Play, Sun } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { profile } from '../data/portfolio'

type LayoutProps = { children: ReactNode }

const navigation = [
  { label: 'About', href: '/#about' },
  { label: 'Experience', href: '/#experience' },
  { label: 'Projects', href: '/projects' },
  { label: 'Contact', href: '/#contact' },
]

function Header({ theme, onToggleTheme }: { theme: 'paper' | 'night'; onToggleTheme: () => void }) {
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 28)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  return (
    <header className={`site-header${compact ? ' is-compact' : ''}`}>
      <Link className="brand" to="/" aria-label="Afrizal Rizky home">
        <span className="brand-mark">AR</span>
        <span className="brand-copy">
          <strong>Afrizal Rizky</strong>
          <small>Software Developer / 開発者</small>
        </span>
      </Link>

      <button
        className="menu-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="primary-nav"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? 'Close' : 'Menu'}</span>
        <i />
      </button>

      <nav id="primary-nav" className={`primary-nav${open ? ' is-open' : ''}`} aria-label="Primary navigation">
        {navigation.map((item, index) => (
          <a key={item.label} href={item.href} onClick={() => setOpen(false)}>
            <span>0{index + 1}</span>
            {item.label}
          </a>
        ))}
        <button className="theme-toggle" type="button" onClick={onToggleTheme} aria-label={`Use ${theme === 'paper' ? 'night' : 'paper'} theme`}>
          {theme === 'paper' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
      </nav>
    </header>
  )
}

function AmbientBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = useReducedMotion()
  const [playing, setPlaying] = useState(!reduceMotion)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (reduceMotion) {
      video.pause()
      setPlaying(false)
      return
    }

    video.play().catch(() => setPlaying(false))
  }, [reduceMotion])

  const togglePlayback = () => {
    const video = videoRef.current
    if (!video) return

    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      video.pause()
      setPlaying(false)
    }
  }

  return (
    <div className="ambient-backdrop">
      <video
        ref={videoRef}
        className="ambient-video"
        aria-hidden="true"
        autoPlay={!reduceMotion}
        muted
        loop
        playsInline
        preload="metadata"
        poster="/media/hero-poster.webp"
      >
        <source src="/media/hero-loop.mp4" type="video/mp4" />
      </video>
      <div className="ambient-wash" aria-hidden="true" />
      <div className="paper-grain" aria-hidden="true" />
      <button
        className="motion-control"
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? 'Pause background motion' : 'Play background motion'}
      >
        {playing ? <Pause size={14} /> : <Play size={14} />}
        <span>{playing ? 'Pause motion' : 'Play motion'}</span>
      </button>
    </div>
  )
}

function Footer() {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-kicker">
        <span>Available for conversations</span>
        <span>連絡しましょう</span>
      </div>
      <div className="footer-main">
        <p>Have a role, project, or difficult product problem?</p>
        <a href={`mailto:${profile.email}`}>
          Let&apos;s build something useful
          <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <div className="footer-meta">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <div>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="/Mohammad-Afrizal-Rizky-Setyawan-CV.pdf" target="_blank" rel="noreferrer">Résumé</a>
        </div>
        <span>Gresik / Surabaya · ID</span>
      </div>
    </footer>
  )
}

export function Layout({ children }: LayoutProps) {
  const [theme, setTheme] = useState<'paper' | 'night'>(() => {
    const saved = localStorage.getItem('portfolio-theme')
    return saved === 'night' ? 'night' : 'paper'
  })
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, mass: 0.4 })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('portfolio-theme', theme)
  }, [theme])

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <motion.div className="scroll-progress" style={{ scaleX }} />
      <AmbientBackdrop />
      <Header theme={theme} onToggleTheme={() => setTheme((value) => (value === 'paper' ? 'night' : 'paper'))} />
      <main id="main-content">{children}</main>
      <Footer />
    </>
  )
}
