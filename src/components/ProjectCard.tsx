import { motion } from 'motion/react'
import { ArrowUpRight, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Project } from '../data/portfolio'

export function ProjectCard({ project, compact = false }: { project: Project; compact?: boolean }) {
  const leadImage = project.media?.[0]
  const supportingImage = project.media?.[1]

  return (
    <motion.article
      className={`project-card project-card--${project.visualMode ?? 'text'}${compact ? ' project-card--compact' : ''}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link className="project-card__link" to={`/projects/${project.slug}`} aria-label={`Read ${project.title} case study`}>
        <figure className="project-card__visual">
          <span className="project-card__issue">CH.{project.index}</span>
          {leadImage ? (
            <>
              <img className="project-card__image project-card__image--lead" src={leadImage.src} alt={leadImage.alt} loading="lazy" />
              {supportingImage && !compact && (
                <img className="project-card__image project-card__image--support" src={supportingImage.src} alt="" loading="lazy" aria-hidden="true" />
              )}
            </>
          ) : (
            <div className="project-card__private">
              <LockKeyhole aria-hidden="true" />
              <span>Professional work</span>
              <strong>Private source.<br />Public impact.</strong>
              <small>Interface imagery withheld</small>
            </div>
          )}
          <figcaption>{project.category} / {project.status}</figcaption>
        </figure>

        <div className="project-card__body">
          <p className="project-card__chapter"><span>Case file {project.index}</span><b lang="ja">{project.jaLabel}</b></p>
          <div className="project-card__meta">
            <span>{project.year}</span>
            <span>{project.role.split(' ').slice(0, 4).join(' ')}</span>
          </div>
          <h3>{project.title}</h3>
          <p>{project.summary}</p>
          <div className="project-card__stack" aria-label="Technology stack">
            {project.stack.slice(0, compact ? 3 : 4).map((item) => <span key={item}>{item}</span>)}
          </div>
          <span className="project-card__cta">Read case study <ArrowUpRight size={19} aria-hidden="true" /></span>
        </div>
      </Link>
    </motion.article>
  )
}
