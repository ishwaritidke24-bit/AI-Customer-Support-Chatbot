import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InteractiveDemoSection } from './InteractiveDemoSection'

describe('InteractiveDemoSection', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates a consistent ticket ID across chat reply and inspector', () => {
    render(<InteractiveDemoSection />)

    fireEvent.click(screen.getByRole('button', { name: /Duplicate Invoice Charge/i }))

    act(() => {
      vi.advanceTimersByTime(500)
    })

    const log = screen.getByRole('log')
    expect(log).toHaveTextContent('#KAI-4092')

    const inspector = screen.getByLabelText('Triage and Ticket Inspector')
    expect(inspector).toHaveTextContent('#KAI-4092')
    expect(inspector).toHaveTextContent('ESCALATED')
  })

  it('clears pending timeouts on unmount without errors', () => {
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout')
    const { unmount } = render(<InteractiveDemoSection />)

    fireEvent.click(screen.getByRole('button', { name: /Duplicate Invoice Charge/i }))
    unmount()

    expect(clearTimeoutSpy).toHaveBeenCalled()
    clearTimeoutSpy.mockRestore()
  })
})
