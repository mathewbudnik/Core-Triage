import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import CoachChatView from '../CoachChatView'
import CoachInboxView from '../CoachInboxView'
import MovementAnalyzerView from '../MovementAnalyzerView'
import CoachChat from '../CoachChat'

vi.mock('../../api', () => ({
  getCoachThread: vi.fn(() => Promise.resolve({ messages: [{ id: 1, sender_type: 'user', content: 'hi', created_at: '2026-12-01T10:00:00Z' }] })),
  sendCoachMessage: vi.fn(),
  adminGetThreads: vi.fn(() => Promise.resolve([
    { id: 7, email: 'sam@example.com', unread_count: 2, last_msg: 'hello', last_sender: 'user', updated_at: '2026-12-01T10:00:00Z' },
  ])),
  adminGetMessages: vi.fn(() => Promise.resolve([{ id: 1, sender_type: 'user', content: 'hello', created_at: '2026-12-01T10:00:00Z' }])),
  adminReply: vi.fn(),
  getClientPrescription: vi.fn(() => Promise.resolve(null)),
  assignClientPrescription: vi.fn(),
}))
vi.mock('../MovementAnalyzer', () => ({ default: () => <div>analyzer body</div> }))

const BANNED = ['bg-paper', 'text-cream', 'text-accent-deep']
const expectClean = (html) => BANNED.forEach((c) => expect(html).not.toContain(c))

const original = Element.prototype.scrollIntoView
beforeEach(() => { Element.prototype.scrollIntoView = vi.fn() })
afterEach(() => { Element.prototype.scrollIntoView = original })

const user = { id: 1, name: 'Sam' }

describe('coach sub-views', () => {
  it.each([
    ['CoachChatView', () => <CoachChatView user={user} onBack={vi.fn()} />, '1:1 coaching'],
    ['CoachInboxView', () => <CoachInboxView onBack={vi.fn()} />, 'Coach inbox'],
    ['MovementAnalyzerView', () => <MovementAnalyzerView onBack={vi.fn()} />, 'Analyze a clip'],
  ])('%s renders an h1 and no light-theme classes', async (_n, make, title) => {
    const { container } = render(make())
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    await act(async () => {})
    expectClean(container.innerHTML)
  })

  it.each([
    ['CoachChatView', (onBack) => <CoachChatView user={user} onBack={onBack} />],
    ['CoachInboxView', (onBack) => <CoachInboxView onBack={onBack} />],
    ['MovementAnalyzerView', (onBack) => <MovementAnalyzerView onBack={onBack} />],
  ])('%s Back button calls onBack', async (_n, make) => {
    const onBack = vi.fn()
    render(make(onBack))
    fireEvent.click(screen.getByRole('button', { name: 'Back to the coach page' }))
    expect(onBack).toHaveBeenCalledTimes(1)
    await act(async () => {})
  })

  it('CoachChat shows the reply window when signed in', async () => {
    const { container } = render(<CoachChat user={user} />)
    expect(screen.getByText('Replies within two days')).toBeInTheDocument()
    await screen.findByText('hi')
    expectClean(container.innerHTML)
  })

  it('CoachInbox renders unread badge and reply form without light classes', async () => {
    const { container } = render(<CoachInboxView onBack={vi.fn()} />)
    expect(await screen.findByText('2 new')).toBeInTheDocument()
    expect(screen.getByText('2', { selector: 'span' })).toBeInTheDocument()
    fireEvent.click(await screen.findByText('sam@example.com'))
    await screen.findByRole('button', { name: /send/i })
    expectClean(container.innerHTML)
  })

  it('CoachInboxView h1 matches the other sub-view h1s', () => {
    render(<CoachInboxView onBack={vi.fn()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Coach inbox' })).toHaveClass('text-[15px]', 'font-semibold', 'text-ink')
  })
})
