import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { TIMING } from '../../lib/motion'

/**
 * Number that counts from 0 to `to`. Shows `to` straight away when the user
 * prefers reduced motion.
 */
export default function CountUp({ to, delay = 0 }) {
  const reduce = useReducedMotion()
  const value = useMotionValue(0)
  const text = useTransform(value, (x) => Math.round(x))
  useEffect(() => {
    if (reduce) return undefined
    value.set(0)
    return animate(value, to, { ...TIMING.ring, delay }).stop
  }, [to, delay, reduce, value])
  if (reduce) return <span className="tabular-nums">{to}</span>
  return <motion.span className="tabular-nums">{text}</motion.span>
}
