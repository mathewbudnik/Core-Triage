import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Segmented from './Segmented'

const options = [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]

describe('Segmented', () => {
  it('marks the selected tab', () => {
    render(<Segmented id="range" value="week" options={options} onChange={() => {}} />)
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'false')
  })
  it('reports the clicked value', () => {
    const onChange = vi.fn()
    render(<Segmented id="range" value="week" options={options} onChange={onChange} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Month' }))
    expect(onChange).toHaveBeenCalledWith('month')
  })
  it('compact mode renders every option in a grid', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((v) => ({ value: v, label: v }))
    render(<Segmented id="c" value={null} options={five} onChange={() => {}} compact />)
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(screen.getByRole('tablist').className).toContain('grid-cols-5')
  })
})
