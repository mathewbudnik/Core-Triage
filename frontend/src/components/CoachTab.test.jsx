import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { MotionGlobalConfig } from 'framer-motion'
import CoachTab from './CoachTab'
import * as api from '../api'

vi.mock('../api')
vi.mock('./CoachChatView', () => ({
  default: ({ onBack }) => (<div><h1>Coach chat stub</h1><button onClick={onBack}>stub back</button></div>),
}))
vi.mock('./CoachInboxView', () => ({
  default: ({ onBack }) => (<div><h1>Inbox stub</h1><button onClick={onBack}>stub back</button></div>),
}))
vi.mock('./MovementAnalyzerView', () => ({
  default: ({ onBack }) => (<div><h1>Analyzer stub</h1><button onClick={onBack}>stub back</button></div>),
}))

let prevSkip
beforeAll(() => { prevSkip = MotionGlobalConfig.skipAnimations; MotionGlobalConfig.skipAnimations = true })
afterAll(() => { MotionGlobalConfig.skipAnimations = prevSkip })

// Records change listeners so a test can cross the breakpoint.
let mediaListeners = []
const mockMedia = (matches) => {
  mediaListeners = []
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: vi.fn((_t, fn) => mediaListeners.push(fn)),
    removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  })
}
const crossTo = (matches) => act(() => { mediaListeners.forEach((fn) => fn({ matches })) })

const free = { id: 1, tier: 'free' }

beforeEach(() => {
  vi.resetAllMocks()
  window.scrollTo = vi.fn()
  mockMedia(true)
  api.getChatContext.mockResolvedValue({ context: null })
  api.sendChat.mockResolvedValue({ response: 'Rest the finger.' })
})

const renderTab = (props = {}) =>
  render(<CoachTab k={5} user={free} onLoginClick={vi.fn()} {...props} />)

describe('CoachTab main view', () => {
  it('shows the label and exactly one h1', () => {
    renderTab()
    expect(screen.getByText('COACH')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Get help with your climbing' })).toBeInTheDocument()
  })
})

describe('CoachTab desktop', () => {
  it('shows the panel beside the card, without a back button', () => {
    renderTab()
    expect(screen.getByPlaceholderText('Ask about technique, training or an injury')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Back to the coach page' })).not.toBeInTheDocument()
  })

  it('the Ask the assistant row focuses the input', () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /Ask the assistant/ }))
    expect(screen.getByPlaceholderText('Ask about technique, training or an injury')).toHaveFocus()
  })

  it('logged out, the Ask the assistant row calls onLoginClick', () => {
    const onLoginClick = vi.fn()
    renderTab({ user: null, onLoginClick })
    fireEvent.click(screen.getByRole('button', { name: /Ask the assistant/ }))
    expect(onLoginClick).toHaveBeenCalledTimes(1)
  })
})

describe('CoachTab phone', () => {
  beforeEach(() => mockMedia(false))

  it('opens the assistant screen, goes back, and keeps the conversation', async () => {
    renderTab()
    expect(screen.queryByPlaceholderText('Ask about technique, training or an injury')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Ask the assistant/ }))
    const input = await screen.findByPlaceholderText('Ask about technique, training or an injury')
    expect(screen.getByRole('heading', { level: 1, name: 'Get help with your climbing' })).toBeInTheDocument()
    fireEvent.change(input, { target: { value: 'my finger hurts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Rest the finger.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back to the coach page' }))
    expect(await screen.findByRole('button', { name: /Analyze a clip/ })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByPlaceholderText('Ask about technique, training or an injury')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Ask the assistant/ }))
    expect(await screen.findByText('Rest the finger.')).toBeInTheDocument()
    expect(screen.getByText('my finger hurts')).toBeInTheDocument()
    expect(api.getChatContext).toHaveBeenCalledTimes(1)
  })

  it('scrolls the page to the top and moves focus on the swap, both ways', async () => {
    renderTab()
    const row = screen.getByRole('button', { name: /Ask the assistant/ })
    fireEvent.click(row)
    const back = await screen.findByRole('button', { name: 'Back to the coach page' })
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0 })
    await waitFor(() => expect(document.activeElement).toBe(back))

    window.scrollTo.mockClear()
    fireEvent.click(back)
    const rowAgain = await screen.findByRole('button', { name: /Ask the assistant/ })
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0 })
    await waitFor(() => expect(document.activeElement).toBe(rowAgain))
  })

  it('crossing to 1024px on the assistant screen shows the main view', async () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /Ask the assistant/ }))
    await screen.findByRole('button', { name: 'Back to the coach page' })
    crossTo(true)
    expect(await screen.findByRole('button', { name: /Analyze a clip/ })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Back to the coach page' })).not.toBeInTheDocument())
    expect(screen.getByPlaceholderText('Ask about technique, training or an injury')).toBeInTheDocument()
  })
})

describe('CoachTab roles', () => {
  it('shows no coaching offer to anyone outside the coaching program', () => {
    renderTab({ user: null })
    expect(screen.queryByRole('button', { name: 'Get in touch' })).not.toBeInTheDocument()
    expect(screen.queryByText('Work with me 1:1')).not.toBeInTheDocument()
  })

  it('a subscriber starts on the coach chat; back reaches the main view with Open chat', async () => {
    renderTab({ user: { id: 2, tier: 'coaching' } })
    expect(screen.getByRole('heading', { level: 1, name: 'Coach chat stub' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('stub back'))
    expect(await screen.findByRole('button', { name: 'Open chat' })).toBeInTheDocument()
  })

  it('the coach starts on the inbox; Open inbox reopens it', async () => {
    renderTab({ user: { id: 3, is_coach: true } })
    expect(screen.getByRole('heading', { level: 1, name: 'Inbox stub' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('stub back'))
    fireEvent.click(await screen.findByRole('button', { name: 'Open inbox' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Inbox stub' })).toBeInTheDocument()
  })

  it('logged-out Analyze a clip calls onLoginClick', () => {
    const onLoginClick = vi.fn()
    renderTab({ user: null, onLoginClick })
    fireEvent.click(screen.getByRole('button', { name: /Analyze a clip/ }))
    expect(onLoginClick).toHaveBeenCalled()
  })

  // Must run before any other test opens the analyzer: once the lazy module
  // has resolved, React shows it at once and the fallback never renders.
  it('the analyzer loading state has one h1', async () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /Analyze a clip/ }))
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Analyze a clip' })).toBeInTheDocument()
    expect(screen.getByText(/Loading Movement Analyzer/)).toBeInTheDocument()
    await screen.findByRole('heading', { level: 1, name: 'Analyzer stub' })
  })

  it('a signed-in user opens the analyzer', async () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /Analyze a clip/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Analyzer stub' })).toBeInTheDocument()
  })
})
