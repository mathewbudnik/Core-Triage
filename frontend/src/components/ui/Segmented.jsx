import { motion } from 'framer-motion'
import { SPRING } from '../../lib/motion'

/**
 * Glass pill of tabs; the selected pill slides between options via a shared
 * layoutId, so `id` must be unique per control.
 */
export default function Segmented({ value, options, onChange, id, compact = false, dense = false }) {
  return (
    <div role="tablist" className={`ct-glass rounded-full p-1 ${compact ? 'grid w-full grid-flow-col auto-cols-fr' : 'inline-flex'}`}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.value)}
            className={`relative rounded-full py-2 font-bold ${compact ? `${dense ? 'px-0.5 text-[12px]' : 'px-1 text-[13px]'} whitespace-nowrap` : 'px-6 text-sm'} ${selected ? 'text-on-primary' : 'text-muted'}`}
          >
            {selected && (
              <motion.span layoutId={id} transition={SPRING.tab} className="absolute inset-0 rounded-full bg-primary" />
            )}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
