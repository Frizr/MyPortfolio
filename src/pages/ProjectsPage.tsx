import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProjectCard } from '../components/ProjectCard'
import { projectCategories, projects } from '../data/portfolio'

export function ProjectsPage() {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')

  const visibleProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesCategory = category === 'All' || project.category === category
      const matchesQuery = !normalizedQuery || [project.title, project.summary, ...project.stack]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  return (
    <div className="archive-page">
      <header className="archive-hero">
        <Link className="back-link" to="/"><ArrowLeft size={17} /> Back home</Link>
        <div className="archive-hero__meta mono">
          <span>PROJECT ARCHIVE</span>
          <span>{projects.length.toString().padStart(2, '0')} CASE FILES</span>
        </div>
        <h1>Selected<br /><span>work.</span></h1>
        <p>
          Professional contributions, mobile products, full-stack systems, applied AI, IoT prototypes, and game experiments. Each is described without inflated claims.
        </p>
      </header>

      <section className="archive-controls" aria-label="Project filters">
        <div className="filter-list">
          {projectCategories.map((item) => (
            <button
              type="button"
              key={item}
              className={category === item ? 'is-active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="project-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search projects</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stack or project" />
        </label>
      </section>

      <section className="archive-results" aria-live="polite">
        <div className="archive-results__count mono">
          <span>{visibleProjects.length.toString().padStart(2, '0')} visible</span>
          <span>Filter: {category}</span>
        </div>
        <motion.div layout className="archive-grid">
          <AnimatePresence mode="popLayout">
            {visibleProjects.map((project) => (
              <motion.div
                layout
                key={project.slug}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.28 }}
              >
                <ProjectCard project={project} compact />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {visibleProjects.length === 0 && (
          <div className="empty-state">
            <strong>No matching case file.</strong>
            <button type="button" onClick={() => { setCategory('All'); setQuery('') }}>Reset filters</button>
          </div>
        )}
      </section>
    </div>
  )
}
