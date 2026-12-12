import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SPRING } from '../../lib/motion'

/**
 * One sidebar nav row. The active pill is shared across rows (layoutId) so it
 * slides between them; the active icon is filled in the primary colour,
 * inactive rows are muted. Rows nudge 3px right on hover.
 */
export default function NavItem({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink to={to} onClick={onClick} className="block">
      {({ isActive }) => (
        <motion.span
          whileHover={{ x: 3 }}
          transition={SPRING.tab}
          className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-[14px] ${
            isActive ? 'text-text font-semibold' : 'text-muted font-medium hover:text-text'
          }`}
        >
          {isActive && (
            <motion.span
              layoutId="side-pill"
              transition={SPRING.tab}
              className="absolute inset-0 rounded-2xl bg-text/[0.09]"
              aria-hidden="true"
            />
          )}
          {Icon && (
            <Icon
              size={18}
              weight={isActive ? 'fill' : 'regular'}
              data-active={isActive ? 'true' : 'false'}
              className={`relative shrink-0 ${isActive ? 'text-primary' : 'text-muted'}`}
            />
          )}
          <span className="relative truncate">{label}</span>
        </motion.span>
      )}
    </NavLink>
  )
}
