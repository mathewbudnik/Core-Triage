import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/triageDiagnosis', () => ({
  buildHero: vi.fn(),
  buildAnswersStrip: vi.fn(() => [
    { label: 'Onset', value: 'Gradual' },
    { label: 'Pain', value: '4/10', tone: '#fff' },
  ]),
  buildDifferentials: vi.fn(() => [{ title: 'Pulley strain', subtitle: 'Common in crimping' }]),
  downloadGuidance: vi.fn(),
}))

import { buildHero, downloadGuidance } from '../../lib/triageDiagnosis'
import DiagnosisView from './DiagnosisView'
import { COLORS } from '../../styles/tokens'

const HERO = {
  title: 'Wrist flexor tendinopathy',
  why: 'Overuse on the wrist.',
  actions: [{ kind: 'do', text: 'Rest' }, { kind: 'dont', text: 'No crimping' }],
  redFlagBody: 'Numbness with weakness needs a clinician.',
}

function setup(level = 'moderate') {
  buildHero.mockReturnValue(HERO)
  const fns = { onEdit: vi.fn(), onNewCheck: vi.fn(), onOpenRehabPlan: vi.fn() }
  const utils = render(
    <DiagnosisView form={{ region: 'Wrist' }} result={{ severity: { level } }} {...fns} />,
  )
  return { ...fns, ...utils }
}

describe('DiagnosisView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('moderate: answers, hero, other possibilities, then the rehab plan button', () => {
    setup('moderate')
    const answers = screen.getByRole('heading', { name: 'Your answers' })
    const title = screen.getByRole('heading', { level: 1, name: /Wrist flexor tendinopathy/ })
    const others = screen.getByRole('heading', { name: 'Other possibilities' })
    const plan = screen.getByRole('button', { name: 'Open my rehab plan' })
    const before = (a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(before(answers, title)).toBeTruthy()
    expect(before(title, others)).toBeTruthy()
    expect(before(others, plan)).toBeTruthy()
    expect(screen.getByText('Moderate')).toHaveStyle({ color: COLORS.accent })
  })

  it('mild uses the primary colour', () => {
    setup('mild')
    expect(screen.getByText('Mild')).toHaveStyle({ color: COLORS.primary })
  })

  it('Edit answers and New check call their handlers', () => {
    const { onEdit, onNewCheck } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Edit answers' }))
    fireEvent.click(screen.getByRole('button', { name: 'New check' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onNewCheck).toHaveBeenCalledTimes(1)
  })

  it('Open my rehab plan calls onOpenRehabPlan', () => {
    const { onOpenRehabPlan } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Open my rehab plan' }))
    expect(onOpenRehabPlan).toHaveBeenCalledTimes(1)
  })

  it('severe: the red flag card comes first with Find urgent care, and no rehab plan button', () => {
    const { onOpenRehabPlan, container } = setup('severe')
    const first = container.querySelector('section')
    expect(first).toHaveTextContent('Numbness with weakness needs a clinician.')
    const urgent = screen.getByRole('button', { name: 'Find urgent care' })
    expect(first).toContainElement(urgent)
    fireEvent.click(urgent)
    expect(onOpenRehabPlan).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Open my rehab plan' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Wrist flexor tendinopathy')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: /See a clinician before you climb on this/ })).toBeInTheDocument()
  })

  it('the download button calls downloadGuidance', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Save or download' }))
    expect(downloadGuidance).toHaveBeenCalledWith({ region: 'Wrist' }, { severity: { level: 'moderate' } })
  })
})
