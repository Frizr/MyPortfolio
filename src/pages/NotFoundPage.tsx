import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="not-found">
      <span className="mono">ERROR / 404</span>
      <h1>Wrong<br />platform.</h1>
      <p>The page moved, never existed, or took the last train.</p>
      <Link className="button button--solid" to="/"><ArrowLeft size={18} /> Return home</Link>
    </section>
  )
}
