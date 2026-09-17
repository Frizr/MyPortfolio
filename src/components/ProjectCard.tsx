import { type CSSProperties, type PointerEvent, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Project } from '../data/portfolio'

export function ProjectCard({ project, compact = false }: { project: Project; compact?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reduceMotion || event.pointerType === 'touch' || !ref.current) return
    const bounds = ref.current.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 7
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -5
    ref.current.style.setProperty('--rx', `${y}deg`)
    ref.current.style.setProperty('--ry', `${x}deg`)
  }

  const resetTilt = () => {
    ref.current?.style.setProperty('--rx', '0deg')
    ref.current?.style.setProperty('--ry', '0deg')
  }

  return (
    <motion.article
      ref={ref}
      className={`project-card${compact ? ' project-card--compact' : ''}`}
      style={{ '--project-accent': project.accent } as CSSProperties}
      initial={{ opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <Link className="project-card__link" to={`/projects/${project.slug}`} aria-label={`Read ${project.title} case study`}>
        <div className="project-card__visual">
          <div className="project-card__speedlines" />
          <span className="project-card__kanji">{project.jaLabel}</span>
          <span className="project-card__index">CASE {project.index}</span>
          <div className="project-card__signal"><i /><i /><i /></div>
          <strong>{project.shortTitle}</strong>
        </div>
        <div className="project-card__body">
          <div className="project-card__meta">
            <span>{project.category}</span>
            <span>{project.year}</span>
          </div>
          <h3>{project.title}</h3>
          <p>{project.summary}</p>
          <div className="project-card__stack">
            {project.stack.slice(0, compact ? 3 : 5).map((item) => <span key={item}>{item}</span>)}
          </div>
          <span className="project-card__cta">Open case file <ArrowUpRight size={18} /></span>
        </div>
      </Link>
    </motion.article>
  )
}
