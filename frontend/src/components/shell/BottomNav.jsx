import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Dumbbell, TrendingUp, MessageCircle, Stethoscope } from '../../icons'
import { SPRING } from '../../lib/motion'

/**
 * BottomNav — the mobile-only tab bar (md:hidden).
 *
 * A frosted glass capsule floating above the home indicator. The active tab
 * sits in a tinted lens that springs between tabs (shared layoutId).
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
                 ct-glass shadow-float rounded-[28px] border border-white/70"
    >
      <div className="flex p-1.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex-1 min-w-0 flex flex-col items-center gap-0.5 pt-1.5 pb-1.5 rounded-[20px] text-[12px] font-medium leading-tight transition-colors duration-quick ${
                isActive ? 'text-accent-deep font-semibold' : 'text-ink-soft'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-lens"
                    transition={SPRING.tab}
                    className="absolute inset-0 rounded-[20px] bg-accent-tint"
                    aria-hidden="true"
                  />
                )}
                <Icon size={22} weight={isActive ? 'fill' : 'regular'} className="relative" />
                <span className="relative truncate max-w-full px-0.5">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
