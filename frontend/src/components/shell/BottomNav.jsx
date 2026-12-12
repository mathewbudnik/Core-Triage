import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Dumbbell, TrendingUp, MessageCircle, Stethoscope } from '../../icons'
import { SPRING } from '../../lib/motion'

/**
 * BottomNav — the mobile-only tab bar (md:hidden).
 *
 * A glass capsule floating above the home indicator. The active tab sits in
 * a lens that springs between tabs (shared layoutId); its icon pops once.
 */
const NAV = [
  { to: '/home', icon: Home, label: 'Home' },
  { to: '/train', icon: Dumbbell, label: 'Train' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
  { to: '/coach', icon: MessageCircle, label: 'Coach' },
  { to: '/recover', icon: Stethoscope, label: 'Recover' },
]

export default function BottomNav() {
  return (
    <nav
      className="fixed left-3 right-3 z-20 md:hidden bottom-[calc(0.5rem+env(safe-area-inset-bottom))]
                 ct-glass rounded-[33px] h-[66px]"
    >
      <div className="flex p-1.5 h-full">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex-1 min-w-0 flex flex-col items-center gap-0.5 pt-1.5 pb-1.5 rounded-[27px] text-[11px] font-medium leading-tight justify-center transition-colors duration-quick ${
                isActive ? 'text-text font-semibold' : 'text-faint'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-lens"
                    transition={SPRING.tab}
                    className="absolute inset-0 rounded-[27px] bg-text/[0.09]"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  key={isActive ? 'on' : 'off'}
                  initial={isActive ? { scale: 0.8 } : false}
                  animate={{ scale: 1 }}
                  transition={SPRING.settle}
                  className={`relative flex ${isActive ? 'text-primary' : ''}`}
                >
                  <Icon size={22} weight={isActive ? 'fill' : 'regular'} data-active={isActive ? 'true' : 'false'} />
                </motion.span>
                <span className="relative truncate max-w-full px-0.5">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
