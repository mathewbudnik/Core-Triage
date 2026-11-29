import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../api', () => ({ getHealth: vi.fn() }))

import { getHealth } from '../api'
import useBackendHealth, { WAKE_BANNER_DELAY_MS } from './useBackendHealth'

describe('useBackendHealth', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    getHealth.mockReset()
  })
  afterEach(() => vi.useRealTimers())

  it('never shows the banner when the server answers quickly', async () => {
    getHealth.mockResolvedValue({ ok: true, db_ready: true, demo: true })
    const { result } = renderHook(() => useBackendHealth())
    await act(async () => { await vi.advanceTimersByTimeAsync(WAKE_BANNER_DELAY_MS + 100) })
    expect(result.current).toEqual({ dbReady: true, demoEnabled: true, waking: false })
  })

  it('shows the banner on a slow start and clears it once the server answers', async () => {
    let resolve
    getHealth.mockReturnValue(new Promise((r) => { resolve = r }))
    const { result } = renderHook(() => useBackendHealth())
    await act(async () => { await vi.advanceTimersByTimeAsync(WAKE_BANNER_DELAY_MS + 100) })
    expect(result.current.waking).toBe(true)

    await act(async () => { resolve({ ok: true, db_ready: true, demo: false }) })
    expect(result.current).toEqual({ dbReady: true, demoEnabled: false, waking: false })
  })

  it('retries after a failed request instead of staying offline', async () => {
    getHealth
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ ok: true, db_ready: true, demo: false })
    const { result } = renderHook(() => useBackendHealth())
    await act(async () => { await vi.advanceTimersByTimeAsync(6000) })
    expect(getHealth).toHaveBeenCalledTimes(2)
    expect(result.current.dbReady).toBe(true)
    expect(result.current.waking).toBe(false)
  })
})
