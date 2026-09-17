import { type PointerEvent, useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowDownRight, ArrowRight, Download, GitBranch, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProjectCard } from '../components/ProjectCard'
import { SectionTitle } from '../components/SectionTitle'
import { experience, featuredProjects, profile, skillGroups } from '../data/portfolio'

const tickerItems = [
  'Flutter systems',
  'Full-stack web',
  'REST APIs',
  'Applied AI',
  'IoT prototypes',
  'Product-minded engineering',
]

function Hero() {
  const heroRef = useRef<HTMLElement>(null)
  const portraitRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 110])
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 190])
  const opacity = useTransform(scrollYProgress, [0, 0.82], [1, 0])

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reduceMotion || !portraitRef.current) return
    const x = (event.clientX / window.innerWidth - 0.5) * 18
    const y = (event.clientY / window.innerHeight - 0.5) * 12
    portraitRef.current.style.setProperty('--portrait-x', `${x}px`)
    portraitRef.current.style.setProperty('--portrait-y', `${y}px`)
  }

  return (
    <section className="hero" ref={heroRef} onPointerMove={handlePointerMove}>
      <motion.div className="hero__content" style={{ y: reduceMotion ? 0 : contentY, opacity }}>
        <div className="hero__issue mono">
          <span>PORTFOLIO / 2026</span>
          <span>ISSUE NO. 02</span>
        </div>

        <div className="hero__eyebrow">
          <span className="status-dot" />
          <p>IT App Developer Intern at DBKlik</p>
          <p className="jp-label">現在の役割</p>
        </div>

        <h1>
          <span>AFRIZAL</span>
          <span className="hero__outline">RIZKY</span>
        </h1>

        <div className="hero__lower">
          <p className="hero__intro">
            I build mobile, web, backend, AI-assisted, and connected-device products—turning practical requirements into clear, working systems.
          </p>
          <div className="hero__actions">
            <Link className="button button--solid" to="/projects">
              Explore selected work <ArrowRight size={18} />
            </Link>
            <a className="button button--line" href="/Mohammad-Afrizal-Rizky-Setyawan-CV.pdf" target="_blank" rel="noreferrer">
              Download résumé <Download size={18} />
            </a>
          </div>
        </div>
      </motion.div>

      <motion.div className="hero__portrait-wrap" style={{ y: reduceMotion ? 0 : portraitY, opacity }}>
        <div className="hero__portrait" ref={portraitRef}>
          <img src="/media/profile.jpg" alt="Mohammad Afrizal Rizky Setyawan" fetchPriority="high" />
          <div className="hero__portrait-tone" />
          <span className="portrait-label portrait-label--top">SOFTWARE / SYSTEMS</span>
          <span className="portrait-label portrait-label--bottom">GRESIK — SURABAYA</span>
        </div>
        <div className="hero__stamp" aria-hidden="true">
          <span>現場</span>
          <small>BUILD / TEST / LEARN</small>
        </div>
      </motion.div>

      <div className="hero__side-note mono">
        <MapPin size={14} />
        <span>{profile.location}</span>
      </div>
      <a className="hero__scroll mono" href="#about">
        Scroll to inspect <ArrowDownRight size={16} />
      </a>
    </section>
  )
}

function Ticker() {
  return (
    <div className="ticker" aria-label="Areas of focus">
      <div className="ticker__track">
        {[...tickerItems, ...tickerItems].map((item, index) => (
          <span key={`${item}-${index}`}><i />{item}</span>
        ))}
      </div>
    </div>
  )
}

function About() {
  const facts = [
    ['Full name', profile.name],
    ['Study program', profile.studyProgram],
    ['Faculty', profile.faculty],
    ['University', profile.university],
    ['Student ID', profile.studentId],
    ['Class', profile.className],
  ]

  return (
    <section className="section section--paper" id="about">
      <SectionTitle
        index="01"
        eyebrow="Profile / 自己紹介"
        title="Engineering curiosity, sharpened by practical work."
        copy="An Information Technology undergraduate focused on full-stack software engineering, Flutter, backend APIs, and applied AI—with IoT and game development as wider technical experiments."
        align="wide"
      />

      <div className="about-grid">
        <motion.div
          className="about-manifesto"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
        >
          <p>
            I am an Information Technology undergraduate at Telkom University Surabaya with a <strong>3.62 / 4.00 GPA</strong> and current experience contributing to DBKlik&apos;s Flutter HRIS application.
          </p>
          <p>
            My work crosses responsive interfaces, application architecture, REST integrations, databases, Firebase, and technical documentation. I learn fastest when a system has real constraints and a real user on the other side.
          </p>
          <a href={profile.github} target="_blank" rel="noreferrer" className="inline-link">
            <GitBranch size={18} /> View 31 public repositories <ArrowRight size={17} />
          </a>
        </motion.div>

        <div className="profile-ledger">
          {facts.map(([label, value], index) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: 22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06 }}
            >
              <span>{label}</span>
              <strong>{value}</strong>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="metric-strip">
        <div><strong>{profile.repositories}</strong><span>Public repositories</span></div>
        <div><strong>{profile.gpa}</strong><span>Current GPA</span></div>
        <div><strong>2023</strong><span>Started IT study</span></div>
        <div><strong>2026</strong><span>Entered professional development</span></div>
      </div>
    </section>
  )
}

function Experience() {
  return (
    <section className="section section--ink" id="experience">
      <SectionTitle
        index="02"
        eyebrow="Experience / 経験"
        title="Learning in systems that have consequences."
        copy="The portfolio now reflects current professional experience—not an outdated ‘preparing for internship’ narrative."
      />

      <div className="experience-list">
        {experience.map((item, index) => (
          <motion.article
            className="experience-item"
            key={item.title}
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: index * 0.08 }}
          >
            <div className="experience-item__time mono">
              <span>0{index + 1}</span>
              <p>{item.period}</p>
              {item.expected && <small>{item.expected}</small>}
            </div>
            <div className="experience-item__main">
              <p className="jp-label">{item.eyebrow}</p>
              <h3>{item.title}</h3>
              <strong>{item.company}</strong>
              <p>{item.description}</p>
            </div>
            <ul>
              {item.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

function FeaturedWork() {
  return (
    <section className="section section--paper" id="projects">
      <div className="projects-heading-row">
        <SectionTitle
          index="03"
          eyebrow="Selected work / 制作実績"
          title="Case files across software, AI, and connected devices."
        />
        <Link className="round-link" to="/projects" aria-label="View all projects">
          <span>View all<br />projects</span>
          <ArrowRight />
        </Link>
      </div>

      <div className="featured-grid">
        {featuredProjects.map((project) => <ProjectCard key={project.slug} project={project} />)}
      </div>
    </section>
  )
}

function Skills() {
  return (
    <section className="section section--cream" id="skills">
      <SectionTitle
        index="04"
        eyebrow="Capabilities / 技術"
        title="A working stack, not a keyword wall."
        copy="Tools are grouped by the systems they help build. Proficiency is demonstrated through the case files rather than decorative progress bars."
        align="wide"
      />
      <div className="skills-grid">
        {skillGroups.map((group, index) => (
          <motion.article
            key={group.label}
            className="skill-group"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: index * 0.07 }}
          >
            <div>
              <span className="mono">0{index + 1}</span>
              <p className="jp-label">{group.ja}</p>
            </div>
            <h3>{group.label}</h3>
            <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

function Principles() {
  const principles = [
    ['01', 'Build for the workflow', 'Interfaces should expose the next useful action, not make users decode the design.'],
    ['02', 'Trace the whole system', 'UI behavior, state, APIs, data, and device constraints are one connected problem.'],
    ['03', 'Document the decision', 'Clear implementation notes make a project easier to test, maintain, and hand over.'],
  ]

  return (
    <section className="section section--red">
      <SectionTitle index="05" eyebrow="Working principles / 原則" title="How I approach unfamiliar problems." />
      <div className="principles-grid">
        {principles.map(([index, title, copy]) => (
          <article key={index}>
            <span className="mono">{index}</span>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function HomePage() {
  return (
    <>
      <Hero />
      <Ticker />
      <About />
      <Experience />
      <FeaturedWork />
      <Skills />
      <Principles />
    </>
  )
}
