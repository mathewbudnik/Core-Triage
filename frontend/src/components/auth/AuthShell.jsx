import { motion } from 'framer-motion'
import Logo from '../Logo'
import { TIMING } from '../../lib/motion'

/**
 * Shared wrapper for /forgot-password and /reset-password.
 *
 * Renders a full-viewport dark stage with a soft atmospheric gradient and a
 * centered card. The card holds the CT brand row up top; consumers pass their
 * eyebrow / title / subtitle / form via props or children.
 *
 * Props:
 *   - eyebrow: small uppercase label above the title (e.g. "ACCOUNT RECOVERY")
 *   - title:   JSX or string. Pass <span className="bg-clip-text ...">word</span>
 *              children for the gradient-accented word.
 *   - subtitle: secondary copy under the title
 *   - children: the form (or success-state content)
 *   - helper:  optional footer slot (e.g. "Back to sign in" link)
 */
export default function AuthShell({ eyebrow, title, subtitle, children, helper }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TIMING.standard}
        className="relative w-full max-w-md bg-card border border-line-strong rounded-lg p-8 sm:p-9"
      >
        {/* Brand row */}
        <div className="relative flex items-center gap-2.5 mb-7">
          <Logo size={28} dark />
          <span className="font-bold text-[21px]">CoreTriage</span>
        </div>

        <div className="relative">
          {eyebrow && (
            <div className="text-[12px] font-bold text-ink-muted mb-2">
              {eyebrow}
            </div>
          )}
          {title && (
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink mb-2">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-sm text-ink-soft leading-relaxed mb-6">{subtitle}</p>
          )}

          {children}

          {helper && <div className="text-center mt-5 text-sm text-ink-muted">{helper}</div>}
        </div>
      </motion.div>
    </div>
  )
}
