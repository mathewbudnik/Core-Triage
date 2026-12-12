import { renderHook, act, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../api', () => ({
  sendChat: vi.fn(),
  getChatContext: vi.fn(),
}))

import { sendChat, getChatContext } from '../api'
import { useAssistantChat, summarizeContext } from './useAssistantChat'

const USER = { id: 1 }
const USER2 = { id: 2 }

const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const setup = (props = {}) =>
  renderHook((p) => useAssistantChat(p), {
    initialProps: { user: USER, k: 5, onLoginClick: vi.fn(), ...props },
  })

describe('useAssistantChat', () => {
  beforeEach(() => {
    sendChat.mockReset()
    getChatContext.mockReset()
    getChatContext.mockResolvedValue({ context: null })
  })

  it('sends the input, shows waiting, then appends the answer', async () => {
    const d = deferred()
    sendChat.mockReturnValue(d.promise)
    const { result } = setup()
    act(() => result.current.setInput('hi'))
    act(() => { result.current.send() })
    expect(result.current.messages).toEqual([{ role: 'user', content: 'hi' }])
    expect(result.current.input).toBe('')
    expect(result.current.waiting).toBe(true)
    expect(sendChat).toHaveBeenCalledWith({ message: 'hi', history: [], k: 5 })
    await act(async () => { d.resolve({ response: 'A' }) })
    expect(result.current.waiting).toBe(false)
    expect(result.current.messages[1]).toEqual({ role: 'assistant', content: 'A' })
  })

  it('send(text) sends the given text instead of the input', async () => {
    sendChat.mockResolvedValue({ response: 'A' })
    const { result } = setup()
    act(() => result.current.setInput('typed'))
    await act(async () => { await result.current.send('given') })
    expect(sendChat.mock.calls[0][0].message).toBe('given')
    expect(result.current.messages[0]).toEqual({ role: 'user', content: 'given' })
  })

  it('adds the resting note when ai_resting', async () => {
    sendChat.mockResolvedValue({ response: 'A', ai_resting: true })
    const { result } = setup()
    await act(async () => { await result.current.send('q') })
    expect(result.current.messages[1].content.endsWith(
      '*The AI is resting until tomorrow, so this answer comes straight from the guide.*',
    )).toBe(true)
  })

  it('uses the server message on 429', async () => {
    sendChat.mockRejectedValue({ status: 429, message: 'Limit reached' })
    const { result } = setup()
    await act(async () => { await result.current.send('q') })
    expect(result.current.messages.at(-1)).toEqual({
      role: 'assistant', content: 'Limit reached', isError: true,
    })
  })

  it('uses the connection copy on other errors', async () => {
    sendChat.mockRejectedValue(new Error('boom'))
    const { result } = setup()
    await act(async () => { await result.current.send('q') })
    expect(result.current.messages.at(-1)).toEqual({
      role: 'assistant',
      content: "The answer didn't come through. Check your connection and ask again.",
      isError: true,
    })
  })

  it('history is only the last 10 user questions', async () => {
    sendChat.mockResolvedValue({ response: 'A' })
    const { result } = setup()
    for (let i = 0; i < 12; i++) {
      await act(async () => { await result.current.send(`q${i}`) })
    }
    await act(async () => { await result.current.send('q12') })
    const { history } = sendChat.mock.calls[12][0]
    expect(history).toHaveLength(10)
    expect(history.every((m) => m.role === 'user')).toBe(true)
    expect(history.at(-1).content).toBe('q11')
  })

  it('ignores send while waiting, when empty, or over 1000 characters', async () => {
    const d = deferred()
    sendChat.mockReturnValue(d.promise)
    const { result } = setup()
    await act(async () => { await result.current.send('   ') })
    await act(async () => { await result.current.send('x'.repeat(1001)) })
    expect(sendChat).not.toHaveBeenCalled()
    act(() => { result.current.send('first') })
    await act(async () => { await result.current.send('second') })
    expect(sendChat).toHaveBeenCalledTimes(1)
    expect(result.current.maxChars).toBe(1000)
    await act(async () => { d.resolve({ response: 'A' }) })
  })

  it('logged out: calls onLoginClick and keeps the text in input', async () => {
    const onLoginClick = vi.fn()
    const { result } = setup({ user: null, onLoginClick })
    await act(async () => { await result.current.send('Q') })
    expect(sendChat).not.toHaveBeenCalled()
    expect(onLoginClick).toHaveBeenCalledTimes(1)
    expect(result.current.input).toBe('Q')
    expect(result.current.messages).toEqual([])
  })

  it('resets when user id changes', async () => {
    sendChat.mockResolvedValue({ response: 'A' })
    getChatContext.mockResolvedValue({ context: { recent_hardest: { boulder: 'V5' } } })
    const { result, rerender } = setup()
    await waitFor(() => expect(result.current.ctxSummary).toBe('V5 climber'))
    await act(async () => { await result.current.send('q') })
    act(() => result.current.setInput('draft'))
    getChatContext.mockResolvedValue({ context: null })
    rerender({ user: USER2, k: 5, onLoginClick: vi.fn() })
    expect(result.current.messages).toEqual([])
    expect(result.current.input).toBe('')
    expect(result.current.ctxSummary).toBe('')
    expect(result.current.waiting).toBe(false)
  })

  it('drops an answer that arrives after the user changed', async () => {
    const d = deferred()
    sendChat.mockReturnValue(d.promise)
    const { result, rerender } = setup()
    act(() => { result.current.send('q') })
    rerender({ user: USER2, k: 5, onLoginClick: vi.fn() })
    await act(async () => { d.resolve({ response: 'late' }) })
    expect(result.current.messages).toEqual([])
    expect(result.current.waiting).toBe(false)
  })

  it('fetches context once per user id', async () => {
    getChatContext.mockResolvedValue({
      context: { active_rehab: { injury_area: 'Finger', days_since: 0 } },
    })
    const { result, rerender } = setup()
    await waitFor(() => expect(result.current.ctxSummary).toBe('finger rehab, today'))
    rerender({ user: { id: 1 }, k: 5, onLoginClick: vi.fn() })
    expect(getChatContext).toHaveBeenCalledTimes(1)
    expect(result.current.ctxSummary).toBe(summarizeContext({
      active_rehab: { injury_area: 'Finger', days_since: 0 },
    }))
  })

  it('keeps the input when logging in', async () => {
    const { result, rerender } = setup({ user: null })
    await act(async () => { await result.current.send('Q') })
    expect(result.current.input).toBe('Q')
    rerender({ user: USER, k: 5, onLoginClick: vi.fn() })
    expect(result.current.input).toBe('Q')
    expect(result.current.messages).toEqual([])
  })

  it('clears the input when logging out', () => {
    const { result, rerender } = setup()
    act(() => result.current.setInput('draft'))
    rerender({ user: null, k: 5, onLoginClick: vi.fn() })
    expect(result.current.input).toBe('')
  })

  it('falls back to the connection copy on a 429 with no message', async () => {
    sendChat.mockRejectedValue({ status: 429 })
    const { result } = setup()
    await act(async () => { await result.current.send('q') })
    expect(result.current.messages.at(-1)).toEqual({
      role: 'assistant',
      content: "The answer didn't come through. Check your connection and ask again.",
      isError: true,
    })
  })
})
