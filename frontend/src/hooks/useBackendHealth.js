import { useEffect, useState } from 'react'
import { getHealth } from '../api'

// Show the "waking up" banner only when the first health check is slow,
// so a warm server never flashes it.
export const WAKE_BANNER_DELAY_MS = 3000
const RETRY_DELAY_MS = 5000
const MAX_ATTEMPTS = 12

/**
 * Polls /api/health until it answers. A free-tier backend can take up to a
 * minute to cold-start, and the first request may fail outright, so this
 * retries instead of leaving the app marked offline until reload.
 */
export default function useBackendHealth() {
  const [dbReady, setDbReady] = useState(false)
  const [demoEnabled, setDemoEnabled] = useState(false)
  const [waking, setWaking] = useState(false)

  useEffect(() => {
    let cancelled = false
    let retryTimer
    const bannerTimer = setTimeout(() => { if (!cancelled) setWaking(true) }, WAKE_BANNER_DELAY_MS)

    const check = (attempt) => {
      getHealth()
        .then((data) => {
          if (cancelled) return
          clearTimeout(bannerTimer)
          setWaking(false)
          setDbReady(data.db_ready)
          setDemoEnabled(Boolean(data.demo))
        })
        .catch(() => {
          if (cancelled) return
          if (attempt + 1 < MAX_ATTEMPTS) {
            retryTimer = setTimeout(() => check(attempt + 1), RETRY_DELAY_MS)
          } else {
            clearTimeout(bannerTimer)
            setWaking(false)
            setDbReady(false)
          }
        })
    }
    check(0)

    return () => {
      cancelled = true
      clearTimeout(bannerTimer)
      clearTimeout(retryTimer)
    }
  }, [])

  return { dbReady, demoEnabled, waking }
}
