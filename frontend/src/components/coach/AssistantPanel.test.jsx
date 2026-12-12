import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AssistantPanel from './AssistantPanel'

const reduceFlag = vi.hoisted(() => ({ on: false }))
vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useReducedMotion: () => reduceFlag.on }
})

const realScrollIntoView = Element.prototype.scrollIntoView
const realScrollTo = Element.prototype.scrollTo
const offsetTopDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop')
const scrollHeightDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight')
afterEach(() => {
  reduceFlag.on = false
  Element.prototype.scrollIntoView = realScrollIntoView
  Element.prototype.scrollTo = realScrollTo
  if (offsetTopDesc) Object.defineProperty(HTMLElement.prototype, 'offsetTop', offsetTopDesc)
  if (scrollHeightDesc) Object.defineProperty(Element.prototype, 'scrollHeight', scrollHeightDesc)
})

// jsdom has no layout: give every element a fixed offsetTop and scrollHeight,
// and record scrollTo calls along with the element they were made on.
function stubLayout() {
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', { configurable: true, get: () => 200 })
  Object.defineProperty(Element.prototype, 'scrollHeight', { configurable: true, get: () => 999 })
  const scrollTo = vi.fn()
  Element.prototype.scrollTo = scrollTo
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  return { scrollTo, scrollIntoView }
}

const makeChat = (over = {}) => ({
  messages: [], input: '', setInput: vi.fn(), waiting: false,
  send: vi.fn(), ctxSummary: '', maxChars: 1000, ...over,
})
const user = { id: 1 }

function renderPanel(chatOver, props = {}) {
  const chat = makeChat(chatOver)
  render(<AssistantPanel chat={chat} user={user} onLoginClick={() => {}} {...props} />)
  return chat
}

describe('AssistantPanel', () => {
  it('empty state shows the heading and three starter chips', () => {
    renderPanel()
    expect(screen.getByRole('heading', { level: 2, name: 'Ask about your climbing.' })).toBeInTheDocument()
    for (const t of ['My ring finger hurts after crimping', 'How do I get better at slopers?', 'Is it OK to climb with a sore elbow?']) {
      expect(screen.getByRole('button', { name: t })).toBeInTheDocument()
    }
  })

  it('a chip calls chat.send with its text', () => {
    const chat = renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'How do I get better at slopers?' }))
    expect(chat.send).toHaveBeenCalledWith('How do I get better at slopers?')
  })

  it('shows the profile line when ctxSummary is set', () => {
    renderPanel({ ctxSummary: 'V6 climber' })
    expect(screen.getByText('Your profile is included: V6 climber.')).toBeInTheDocument()
  })

  it('renders user and assistant bubbles', () => {
    renderPanel({ messages: [{ role: 'user', content: 'hello there' }, { role: 'assistant', content: 'a **bold** answer' }] })
    expect(screen.getByText('hello there')).toBeInTheDocument()
    expect(screen.getByText('bold').tagName).toBe('STRONG')
  })

  it('typing dots only while waiting', () => {
    const { unmount } = render(<AssistantPanel chat={makeChat({ waiting: true })} user={user} />)
    expect(screen.getByText('Writing an answer')).toBeInTheDocument()
    unmount()
    renderPanel()
    expect(screen.queryByText('Writing an answer')).not.toBeInTheDocument()
  })

  it('send button disabled when empty, over limit, or waiting', () => {
    const { unmount } = render(<AssistantPanel chat={makeChat()} user={user} />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    unmount()
    const over = render(<AssistantPanel chat={makeChat({ input: 'x'.repeat(1001) })} user={user} />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    over.unmount()
    const wait = render(<AssistantPanel chat={makeChat({ input: 'hi', waiting: true })} user={user} />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    wait.unmount()
    renderPanel({ input: 'hi' })
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  it('counter appears past 800 characters', () => {
    renderPanel({ input: 'x'.repeat(801) })
    expect(screen.getByText('801/1000')).toBeInTheDocument()
  })

  it('logged out shows the log-in line and placeholder', () => {
    const onLoginClick = vi.fn()
    render(<AssistantPanel chat={makeChat()} user={null} onLoginClick={onLoginClick} />)
    expect(screen.getByPlaceholderText('Log in to ask')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(onLoginClick).toHaveBeenCalled()
  })

  it('back button only with onBack', () => {
    const { unmount } = render(<AssistantPanel chat={makeChat()} user={user} />)
    expect(screen.queryByRole('button', { name: 'Back to the coach page' })).not.toBeInTheDocument()
    unmount()
    const onBack = vi.fn()
    render(<AssistantPanel chat={makeChat()} user={user} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the coach page' }))
    expect(onBack).toHaveBeenCalled()
  })

  it('submitting the form calls chat.send()', () => {
    const chat = renderPanel({ input: 'hi' })
    fireEvent.submit(screen.getByPlaceholderText('Ask about technique, training or an injury').closest('form'))
    expect(chat.send).toHaveBeenCalledWith()
  })
})

describe('AssistantPanel remount and motion', () => {
  it('does not animate the newest assistant bubble when mounting with existing messages, but does for a new one', () => {
    const msgs = [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'old answer' }]
    const chat = makeChat({ messages: msgs })
    const { rerender } = render(<AssistantPanel chat={chat} user={user} />)
    expect(screen.getByText('old answer').closest('[style]').style.opacity).toBe('1')
    const next = [...msgs, { role: 'user', content: 'q2' }, { role: 'assistant', content: 'new answer' }]
    rerender(<AssistantPanel chat={{ ...chat, messages: next }} user={user} />)
    expect(screen.getByText('new answer').closest('[style]').style.opacity).toBe('0')
  })

  it('a new user answers fade in after the conversation is cleared', () => {
    const chat = makeChat({ messages: [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'old answer' }] })
    const { rerender } = render(<AssistantPanel chat={chat} user={user} />)
    rerender(<AssistantPanel chat={{ ...chat, messages: [] }} user={{ id: 2 }} />)
    const fresh = [{ role: 'user', content: 'q2' }, { role: 'assistant', content: 'fresh answer' }]
    rerender(<AssistantPanel chat={{ ...chat, messages: fresh }} user={{ id: 2 }} />)
    expect(screen.getByText('fresh answer').closest('[style]').style.opacity).toBe('0')
  })
})

describe('AssistantPanel scrolling', () => {
  const q = { role: 'user', content: 'q' }
  const a = { role: 'assistant', content: 'an answer' }

  it('does not scroll on mount, empty or with messages', () => {
    const { scrollTo, scrollIntoView } = stubLayout()
    const { unmount } = render(<AssistantPanel chat={makeChat()} user={user} />)
    unmount()
    render(<AssistantPanel chat={makeChat({ messages: [q, a] })} user={user} />)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('scrolls the list to the bottom when the question and dots appear', () => {
    const { scrollTo, scrollIntoView } = stubLayout()
    const chat = makeChat()
    const { rerender } = render(<AssistantPanel chat={chat} user={user} />)
    rerender(<AssistantPanel chat={{ ...chat, messages: [q], waiting: true }} user={user} />)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith({ top: 999, behavior: 'smooth' })
    expect(scrollTo.mock.contexts[0]).toBe(screen.getByRole('log').parentElement)
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('scrolls to the start of a new answer', () => {
    const { scrollTo, scrollIntoView } = stubLayout()
    const chat = makeChat({ messages: [q], waiting: true })
    const { rerender } = render(<AssistantPanel chat={chat} user={user} />)
    rerender(<AssistantPanel chat={{ ...chat, messages: [q, a], waiting: false }} user={user} />)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith({ top: 184, behavior: 'smooth' })
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('uses behavior auto under reduced motion', () => {
    reduceFlag.on = true
    const { scrollTo } = stubLayout()
    const chat = makeChat()
    const { rerender } = render(<AssistantPanel chat={chat} user={user} />)
    rerender(<AssistantPanel chat={{ ...chat, messages: [q], waiting: true }} user={user} />)
    expect(scrollTo).toHaveBeenCalledWith({ top: 999, behavior: 'auto' })
  })
})

describe('AssistantPanel live region', () => {
  it('the messages sit in a polite log', () => {
    renderPanel({ messages: [{ role: 'user', content: 'hello there' }, { role: 'assistant', content: 'an answer' }], waiting: false })
    const log = screen.getByRole('log')
    expect(log).toHaveAttribute('aria-live', 'polite')
    expect(log).toHaveAttribute('aria-relevant', 'additions')
    expect(log).toHaveTextContent('hello there')
    expect(log).toHaveTextContent('an answer')
  })

  it('the log exists before the first message', () => {
    renderPanel()
    expect(screen.getByRole('log')).toBeInTheDocument()
  })
})
