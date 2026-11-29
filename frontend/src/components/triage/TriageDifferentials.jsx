import { useState } from 'react'
import { ChevronDown, Check, AlertCircle, Stethoscope } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import BucketSources from './BucketSources'
import QualifierChip from './QualifierChip'
import { splitBucketTitle } from '../../lib/qualifierGlossary'

/**
 * Ranked list of differential diagnoses below the primary hero.
 * Each row expands inline on tap to surface why-it-might-match,
 * why-it-might-not, and a quick self-test.
 *
 * Props:
 *   items:    Array<{
 *     title: string,
 *     subtitle?: string,
 *     matches_if?: string[],
 *     not_likely_if?: string[],
 *     quick_test?: string,
 *   }>
 *   severity: 'mild' | 'moderate' | 'severe'   — drives the rank pill color
 */
export default function TriageDifferentials({ items = [], severity = 'moderate' }) {
  const [openIdx, setOpenIdx] = useState(null)
  if (items.length === 0) return null

  return (
    <section className="mb-8">
      <h3 className="font-serif text-[21px] font-semibold mb-2">Other possibilities</h3>
      <ul className="border-t border-line-strong">
        {items.map((item, i) => {
          const isOpen = openIdx === i
          const hasSources = (item.reasoning_basis && item.reasoning_basis.trim().length > 0)
                          || (Array.isArray(item.sources) && item.sources.length > 0)
          const hasDetail = (item.matches_if?.length || 0) > 0
                          || (item.not_likely_if?.length || 0) > 0
                          || !!item.quick_test
                          || hasSources
          return (
            <li key={i}>
              <div className="border-b border-line">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-3
                             py-3 text-left group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="min-w-0">
                      {/* Split title to render the qualifier as a chip with
                          tooltip instead of an embedded em-dash suffix. */}
                      {(() => {
                        const { baseTitle, qualifier } = splitBucketTitle(item.title)
                        return (
                          <p className="text-[15px] font-semibold leading-tight flex items-baseline flex-wrap gap-x-2 gap-y-1 group-hover:text-accent-deep">
                            <span>{baseTitle}</span>
                            {qualifier && <QualifierChip qualifier={qualifier} size="sm" />}
                          </p>
                        )
                      })()}
                      {item.subtitle && !isOpen && (
                        <p className="text-[14px] text-ink-muted mt-0.5 truncate">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.18, ease: [0, 0, 0.2, 1] }}
                    className="shrink-0 text-ink-muted"
                  >
                    <ChevronDown size={16} strokeWidth={2.4} />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && hasDetail && (
                    <motion.div
                      key="detail"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-4 pt-1 space-y-3">
                        {item.subtitle && (
                          <p className="text-[14px] text-ink-soft leading-snug mt-2">
                            {item.subtitle}
                          </p>
                        )}

                        {item.matches_if?.length > 0 && (
                          <Block
                            icon={<Check size={12} strokeWidth={2.6} className="text-sage-deep" />}
                            label="Looks like this if"
                          >
                            <ul className="space-y-1">
                              {item.matches_if.map((line, k) => (
                                <li key={k} className="text-[14px] text-ink-soft leading-snug
                                                       flex gap-1.5">
                                  <span className="text-ink-muted shrink-0">•</span>
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </Block>
                        )}

                        {item.not_likely_if?.length > 0 && (
                          <Block
                            icon={<AlertCircle size={12} strokeWidth={2.6} className="text-danger" />}
                            label="Less likely if"
                          >
                            <ul className="space-y-1">
                              {item.not_likely_if.map((line, k) => (
                                <li key={k} className="text-[14px] text-ink-soft leading-snug
                                                       flex gap-1.5">
                                  <span className="text-ink-muted shrink-0">•</span>
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </Block>
                        )}

                        {item.quick_test && (
                          <Block
                            icon={<Stethoscope size={12} strokeWidth={2.4} className="text-accent-deep" />}
                            label="Quick self-check"
                          >
                            <p className="text-[14px] text-ink-soft leading-snug">
                              {item.quick_test}
                            </p>
                          </Block>
                        )}

                        {/* Sources & reasoning — collapsed by default on
                            differentials (these are secondary diagnoses,
                            user is just browsing). One more tap to see
                            citations, keeps the surface clean. */}
                        <BucketSources
                          reasoningBasis={item.reasoning_basis}
                          sources={item.sources}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Block({ icon, label, children }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        {icon}
        <p className="text-[12px] font-semibold text-ink-muted">
          {label}
        </p>
      </div>
      {children}
    </div>
  )
}
