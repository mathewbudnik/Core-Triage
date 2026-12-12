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
})
