import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, GitBranch } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { projects } from '../data/portfolio'

export function ProjectDetailPage() {
  const { slug } = useParams()
  const projectIndex = projects.findIndex((item) => item.slug === slug)
  const project = projects[projectIndex]

  if (!project) return <Navigate to="/projects" replace />

  const nextProject = projects[(projectIndex + 1) % projects.length]

  return (
    <article className="case-page" style={{ '--project-accent': project.accent } as CSSProperties}>
      <header className="case-hero">
        <div className="case-hero__top">
          <Link className="back-link" to="/projects"><ArrowLeft size={17} /> Project archive</Link>
          <span className="mono">CASE FILE / {project.index}</span>
        </div>
        <div className="case-hero__grid">
          <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
            <p className="jp-label">{project.jaLabel}</p>
            <h1>{project.title}</h1>
            <p className="case-hero__summary">{project.summary}</p>
          </motion.div>
          <motion.div
            className="case-poster"
            initial={{ opacity: 0, rotate: 2, scale: 0.96 }}
            animate={{ opacity: 1, rotate: -1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.12 }}
          >
            <div className="case-poster__lines" />
            <span>PROJECT<br />{project.index}</span>
            <strong>{project.shortTitle}</strong>
            <small>{project.category} / {project.year}</small>
          </motion.div>
        </div>
        <div className="case-ledger">
          <div><span>Category</span><strong>{project.category}</strong></div>
          <div><span>Timeline</span><strong>{project.year}</strong></div>
          <div><span>Status</span><strong>{project.status}</strong></div>
          <div><span>Role</span><strong>{project.role}</strong></div>
        </div>
      </header>

      <section className="case-section case-section--split">
        <div>
          <span className="case-section__index mono">01 / CONTEXT</span>
          <h2>The challenge</h2>
        </div>
        <p>{project.challenge}</p>
      </section>

      <section className="case-section case-section--ink">
        <div className="case-section__intro">
          <span className="case-section__index mono">02 / APPROACH</span>
          <h2>From requirement to working system.</h2>
          <p>{project.approach}</p>
        </div>
        <ol className="highlight-list">
          {project.highlights.map((item, index) => (
            <li key={item}>
              <span className="mono">0{index + 1}</span>
              <strong>{item}</strong>
            </li>
          ))}
        </ol>
      </section>

      <section className="case-section case-section--stack">
        <div>
          <span className="case-section__index mono">03 / STACK</span>
          <h2>Tools used where they fit.</h2>
        </div>
        <div className="case-stack">
          {project.stack.map((item, index) => (
            <motion.span
              key={item}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
            >
              {item}
            </motion.span>
          ))}
        </div>
        {project.repo ? (
          <a className="repo-link" href={project.repo} target="_blank" rel="noreferrer">
            <GitBranch size={19} /> Inspect repository <ArrowUpRight size={18} />
          </a>
        ) : (
          <p className="private-note">Professional work · source code is not public.</p>
        )}
      </section>

      <Link className="next-case" to={`/projects/${nextProject.slug}`}>
        <span className="mono">NEXT CASE / {nextProject.index}</span>
        <strong>{nextProject.title}</strong>
        <ArrowRight />
      </Link>
    </article>
  )
}
