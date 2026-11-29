/**
 * One ruled settings section: a serif heading, an optional one-line
 * description, then the body. Used by every section except the profile hero.
 *
 * Props:
 *   - id:    HTML id for in-page anchor links (e.g. "climbing").
 *   - title: section heading.
 *   - sub:   short description under the title.
 *   - tone:  'default' | 'danger'. Danger draws the top rule and title in red.
 *   - icon:  accepted for older callers, not rendered.
 */

// Offset used by scrollIntoView() so a clicked nav item lands the section
// title below the app's sticky topbar (and the mobile tab strip).
const SCROLL_MARGIN = '110px'

export default function SettingsSection({ id, title, sub, children, tone = 'default' }) {
  const isDanger = tone === 'danger'
  return (
    <section
      id={id}
      className={`border-t ${isDanger ? 'border-danger' : 'border-line-strong'} pt-5 pb-10`}
      style={{ scrollMarginTop: SCROLL_MARGIN }}
    >
      <div className="mb-5">
        <h2 className={`font-serif text-[21px] font-semibold leading-tight m-0 ${isDanger ? 'text-danger' : 'text-ink'}`}>
          {title}
        </h2>
        {sub && <p className="ct-body-soft mt-1">{sub}</p>}
      </div>
      <div>{children}</div>
    </section>
  )
}
