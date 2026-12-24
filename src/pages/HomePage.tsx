import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, Download, GitBranch, MapPin } from 'lucide-react'
import { type RefObject, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProjectCard } from '../components/ProjectCard'
import { experience, featuredProjects, profile, skillGroups } from '../data/portfolio'

function useScrollStep(ref: RefObject<HTMLElement | null>, count: number) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [step, setStep] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setStep(Math.min(count - 1, Math.floor(value * count)))
  })
  return { step, scrollYProgress }
}

function PanelWipe({ token, dark = false }: { token: number; dark?: boolean }) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null

  return (
    <motion.div
      key={token}
      className={`panel-wipe${dark ? ' panel-wipe--dark' : ''}`}
      initial={{ scaleX: 1 }}
      animate={{ scaleX: 0 }}
      transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
      style={{ transformOrigin: token % 2 ? '0 50%' : '100% 50%' }}
      aria-hidden="true"
    />
  )
}

function Hero() {
  const heroRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 88])
  const typeY = useTransform(scrollYProgress, [0, 1], [0, 34])

  return (
    <section className="hero" ref={heroRef} aria-labelledby="hero-title" data-surface="light">
      <div className="hero__rule" aria-hidden="true" />
      <div className="hero__speedlines" aria-hidden="true" />
      <div className="hero__masthead" aria-label="Portfolio masthead">
        <span>DEVELOPER&apos;S PORTFOLIO / 2026</span>
        <p lang="ja">ポートフォリオ</p>
      </div>
      <motion.div className="hero__copy" style={{ y: reduceMotion ? 0 : typeY }}>
        <div className="hero__chapter"><span>第01話</span><strong>Developer origin story</strong></div>
        <p className="hero__role"><span /> IT App Developer Intern at DBKlik</p>
        <h1 id="hero-title"><span>Mohammad Afrizal</span><strong><b>Rizky</b><b>Setyawan</b></strong></h1>
      </motion.div>
      <div className="hero__sidebar">
        <p className="hero__statement">
          I build practical mobile and web products, then trace the details until the interface, state, API, and data agree.
        </p>
        <div className="hero__actions">
          <Link className="button button--solid" to="/projects">View the work <ArrowRight size={18} aria-hidden="true" /></Link>
          <a className="button button--line" href="/after-hours/cv/Afrizal-Rizky-Setyawan-en-ats.pdf" target="_blank" rel="noreferrer">
            Résumé <Download size={18} aria-hidden="true" />
          </a>
        </div>
      </div>

      <motion.figure className="hero__portrait" style={{ y: reduceMotion ? 0 : portraitY }}>
        <img src="/media/profile.jpg" alt="Mohammad Afrizal Rizky Setyawan" fetchPriority="high" />
        <span className="hero__portrait-tag">Main character / 主人公</span>
        <figcaption><span><MapPin size={14} aria-hidden="true" /> Gresik / Surabaya</span><span>Indonesia</span></figcaption>
      </motion.figure>

      <aside className="hero__side-strip" aria-label="Portfolio edition">
        <span>Portfolio</span><strong>001</strong><small>2026 edition</small>
      </aside>
      <div className="hero__vertical" lang="ja">開発記録</div>
      <div className="hero__edition" aria-hidden="true">AR / 26</div>
    </section>
  )
}

function StoryProgress({ labels, active }: { labels: string[]; active: number }) {
  return (
    <ol className="story-progress" aria-label="Section progress">
      {labels.map((label, index) => (
        <li key={label} className={active === index ? 'is-active' : ''} aria-current={active === index ? 'step' : undefined}>
          <span aria-hidden="true" />{label}
        </li>
      ))}
    </ol>
  )
}

function AboutStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { step } = useScrollStep(sectionRef, 2)
  const facts = [
    ['Based in', profile.location],
    ['Study', `${profile.studyProgram}, ${profile.university}`],
    ['Faculty', profile.faculty],
    ['Student ID', profile.studentId],
    ['Class', profile.className],
    ['GPA', profile.gpa],
  ]

  return (
    <section className={`scroll-story scroll-story--about${reduceMotion ? ' is-reduced' : ''}`} id="about" ref={sectionRef} data-surface="light">
      <div className="story-stage">
        <header className="story-stage__header"><p>Profile <span lang="ja">/ 人物</span></p><StoryProgress labels={['Point of view', 'Coordinates']} active={step} /></header>
        <div className="story-stage__body">
          <article className={`story-panel story-panel--statement${step === 0 ? ' is-active' : ''}`} aria-hidden={!reduceMotion && step !== 0}>
            <div className="manga-panel manga-panel--headline">
              <h2>Curiosity matters when it survives contact with a real system.</h2>
            </div>
            <div className="story-panel__copy manga-panel manga-panel--copy">
              <p>I am an Information Technology undergraduate at Telkom University Surabaya and an IT App Developer Intern at DBKlik.</p>
              <p>My work spans Flutter applications, full-stack web systems, backend integration, applied AI, and connected-device prototypes.</p>
              <a href={profile.github} target="_blank" rel="noreferrer" className="text-link">
                <GitBranch size={18} aria-hidden="true" /> Explore {profile.repositories} public repositories <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </article>

          <article className={`story-panel story-panel--ledger${step === 1 ? ' is-active' : ''}`} aria-hidden={!reduceMotion && step !== 1}>
            <div className="manga-panel manga-panel--title">
              <h2>Student.<br />Developer.<br />System thinker.</h2>
            </div>
            <dl className="profile-ledger manga-panel manga-panel--ledger">
              {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </article>
          <PanelWipe token={step} />
        </div>
      </div>
    </section>
  )
}

function ExperienceStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { step } = useScrollStep(sectionRef, experience.length)

  return (
    <section className={`scroll-story scroll-story--experience${reduceMotion ? ' is-reduced' : ''}`} id="experience" ref={sectionRef} data-surface="dark">
      <div className="story-stage story-stage--ink">
        <header className="story-stage__header"><p>Experience <span lang="ja">/ 経歴</span></p><StoryProgress labels={experience.map((item) => item.title)} active={step} /></header>
        <div className="story-stage__body">
          {experience.map((item, index) => (
            <article key={item.title} className={`story-panel experience-panel experience-panel--${index + 1}${step === index ? ' is-active' : ''}`} aria-hidden={!reduceMotion && step !== index}>
              <div className="experience-panel__title manga-panel manga-panel--ink-title">
                <p>{item.period}</p>
                <h2>{item.title}</h2>
                <strong>{item.company}</strong>
              </div>
              <div className="experience-panel__detail manga-panel manga-panel--ink-copy">
                <p>{item.description}</p>
                <ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul>
                {item.expected && <small>{item.expected}</small>}
              </div>
            </article>
          ))}
          <PanelWipe token={step} dark />
        </div>
      </div>
    </section>
  )
}

function WorkStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { step, scrollYProgress } = useScrollStep(sectionRef, featuredProjects.length)
  const endX = `-${Math.max(0, featuredProjects.length - 1) * 78}vw`
  const x = useTransform(scrollYProgress, [0, 1], ['0vw', endX])

  return (
    <section className={`work-story${reduceMotion ? ' is-reduced' : ''}`} id="projects" ref={sectionRef} data-surface="light">
      <div className="work-stage">
        <header className="work-stage__header">
          <div><p>Selected chapters <span lang="ja">/ 制作実績</span></p><strong>{featuredProjects[step]?.title}</strong></div>
          <span>{String(step + 1).padStart(2, '0')} / {String(featuredProjects.length).padStart(2, '0')}</span>
          <Link className="text-link" to="/projects">Complete archive <ArrowRight size={17} aria-hidden="true" /></Link>
        </header>
        <motion.div className="work-rail" style={{ x: reduceMotion ? 0 : x }}>
          {featuredProjects.map((project) => <div className="work-rail__item" key={project.slug}><ProjectCard project={project} /></div>)}
        </motion.div>
      </div>
    </section>
  )
}

function SkillsStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { step } = useScrollStep(sectionRef, skillGroups.length)

  return (
    <section className={`scroll-story scroll-story--skills${reduceMotion ? ' is-reduced' : ''}`} id="skills" ref={sectionRef} data-surface="light">
      <div className="story-stage story-stage--skills">
        <header className="story-stage__header"><p>Capability map <span lang="ja">/ 技術領域</span></p><StoryProgress labels={skillGroups.map((group) => group.label)} active={step} /></header>
        <div className="skills-stage__body">
          <div className="skills-stage__index" aria-hidden="true">{String(step + 1).padStart(2, '0')}</div>
          {skillGroups.map((group, index) => (
            <article key={group.label} className={`skill-panel${step === index ? ' is-active' : ''}`} aria-hidden={!reduceMotion && step !== index}>
              <div className="skill-panel__title manga-panel manga-panel--skill-title">
                <span>Chapter {String(index + 1).padStart(2, '0')}</span>
                <p lang="ja">{group.ja}</p>
                <h2>{group.label}</h2>
              </div>
              <ul className="manga-panel manga-panel--skill-list">{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}
          <PanelWipe token={step} />
        </div>
        <blockquote><p>Build for the workflow. Trace the whole system. Document the decision.</p><cite>Working principles</cite></blockquote>
      </div>
    </section>
  )
}

export function HomePage() {
  return <><Hero /><AboutStory /><ExperienceStory /><WorkStory /><SkillsStory /></>
}
