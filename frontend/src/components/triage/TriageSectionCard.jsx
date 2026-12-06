/**
 * One step of the injury check, as a ruled section. The current step gets a
 * blue rule and full contrast; steps you haven't reached yet are faded.
 *
 * States:
 *   'dim'      unvisited, faded
 *   'focused'  current step
 *   'visited'  opened, then moved on without collapsing
 *   'passed'   collapsed; the caller renders <TriageSummaryPill> instead, so
 *              this renders nothing
 *
 * Props:
 *   state:     'dim' | 'focused' | 'visited' | 'passed'
 *   eyebrow:   step label, e.g. "Step 1 of 4: How it started"
 *   children:  the step's content
 *   innerRef:  ref to the wrapper for autoscroll targeting
 */
export default function TriageSectionCard({ state, eyebrow, children, innerRef }) {
  if (state === 'passed') return null
  const isFocused = state === 'focused'

  return (
    <section
      ref={innerRef}
      className={`pt-4 pb-6 border-t-2 transition-[opacity,border-color] duration-quick ${
        isFocused ? 'border-accent' : 'border-line-strong'
      } ${state === 'dim' ? 'opacity-45' : ''}`}
    >
      <p className={`text-[13px] font-semibold mb-3 ${isFocused ? 'text-accent' : 'text-ink-muted'}`}>{eyebrow}</p>
      {children}
    </section>
  )
}
