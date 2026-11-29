import SettingsSection from '../SettingsSection'

const VERSION = import.meta.env.VITE_APP_VERSION || 'dev'
const COMMIT = (import.meta.env.VITE_APP_COMMIT_SHA || 'dev').slice(0, 7)
const SUPPORT_EMAIL = 'mathewbudnik@gmail.com'

const LINK = 'text-[14px] text-accent underline underline-offset-4 hover:text-accent-deep'

export default function AboutSection() {
  return (
    <SettingsSection id="about" title="About" sub="Version and contact.">
      <dl className="border-t border-line">
        <div className="grid grid-cols-[130px,1fr] sm:grid-cols-[160px,1fr] gap-4 py-2.5 border-b border-line">
          <dt className="text-[14px] text-ink-muted">Version</dt>
          <dd className="text-[14px] text-ink ct-tnum">{VERSION}, build {COMMIT}</dd>
        </div>
        <div className="grid grid-cols-[130px,1fr] sm:grid-cols-[160px,1fr] gap-4 py-2.5 border-b border-line">
          <dt className="text-[14px] text-ink-muted">Contact</dt>
          <dd className="flex flex-wrap gap-x-5 gap-y-1">
            <a href={`mailto:${SUPPORT_EMAIL}?subject=CoreTriage%20support`} className={LINK}>Email support</a>
            <a href={`mailto:${SUPPORT_EMAIL}?subject=CoreTriage%20feedback`} className={LINK}>Send feedback</a>
          </dd>
        </div>
      </dl>
    </SettingsSection>
  )
}
