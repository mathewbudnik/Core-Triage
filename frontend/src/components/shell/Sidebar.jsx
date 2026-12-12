import { Home, Dumbbell, TrendingUp, MessageCircle, Stethoscope, AlertTriangle, Bug } from '../../icons'
import NavItem from './NavItem'
import SpecimenCard from './SpecimenCard'

/**
 * Sidebar: wordmark, who you are, the five sections, then coaching, a
 * safety note and footer links pinned to the bottom.
 */
const NAV = [
  { to: '/home', icon: Home, label: 'Home' },
  { to: '/train', icon: Dumbbell, label: 'Train' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
  { to: '/coach', icon: MessageCircle, label: 'Coach' },
  { to: '/recover', icon: Stethoscope, label: 'Recover' },
]

const FOOTER = ['About', 'Privacy', 'Terms', 'Disclaimer']

export default function Sidebar({
  user,
  onNavClick,
  onCoachingClick,
  onFooterClick,
}) {
  return (
    <div className="h-[calc(100%-1.75rem)] m-3.5 flex flex-col ct-glass rounded-[26px] px-3 py-5 overflow-y-auto">
      <div className="flex items-center gap-2.5 px-1.5 mb-4">
        <img src="/logo.png" alt="" width={28} height={28} className="rounded-[22%] shrink-0" />
        <span className="font-extrabold text-[20px] tracking-[-0.03em] text-text">CoreTriage</span>
      </div>

      <SpecimenCard user={user} />

      <nav className="flex flex-col gap-0.5">
        {NAV.map((item) => (
          <NavItem key={item.to} to={item.to} icon={item.icon} label={item.label} onClick={onNavClick} />
        ))}
      </nav>

      <div className="flex-1 min-h-[24px]" />

      <button
        type="button"
        onClick={onCoachingClick}
        className="text-left px-1.5 pt-3 border-t border-line group"
      >
        <span className="block text-[13px] font-semibold text-text">1:1 coaching</span>
        <span className="block text-[12px] text-muted mt-0.5 leading-snug">
          Send me your project. I set routes and climb V13, and I&apos;m happy to help.
        </span>
        <span className="block text-[12px] font-semibold text-primary mt-1 group-hover:underline underline-offset-4">Get in touch</span>
      </button>

      <div className="flex items-start gap-1.5 px-1.5 mt-4">
        <AlertTriangle size={12} className="text-danger shrink-0 mt-0.5" />
        <p className="text-[13px] leading-snug text-muted">
          Severe pain, numbness, or a pop you heard: see a professional.
        </p>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 px-1.5 mt-3 text-[12px] text-muted">
        {FOOTER.map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => onFooterClick?.(label.toLowerCase())}
            className="hover:text-text transition-colors"
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onFooterClick?.('bug')}
          className="flex items-center gap-1 hover:text-text transition-colors"
        >
          <Bug size={11} /> Report a bug
        </button>
      </div>
    </div>
  )
}
