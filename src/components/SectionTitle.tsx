import { motion } from 'motion/react'

type SectionTitleProps = {
  index: string
  eyebrow: string
  title: string
  copy?: string
  align?: 'left' | 'wide'
}

export function SectionTitle({ index, eyebrow, title, copy, align = 'left' }: SectionTitleProps) {
  return (
    <motion.header
      className={`section-title section-title--${align}`}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="section-title__label">
        <span>{index}</span>
        <p>{eyebrow}</p>
      </div>
      <h2>{title}</h2>
      {copy && <p className="section-title__copy">{copy}</p>}
    </motion.header>
  )
}
