import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog'
import { SheetContext } from './sheetContext'

afterEach(cleanup)

describe('Dialog', () => {
  const overlay = (sheet: boolean, onClose = vi.fn()) => {
    render(
      <SheetContext.Provider value={sheet}>
        <Dialog open onClose={onClose} title="x">
          <button type="button">ok</button>
        </Dialog>
      </SheetContext.Provider>,
    )
    return screen.getByRole('dialog').parentElement as HTMLElement
  }

  it('is a bottom sheet only inside the phone shell and still closes with Escape', () => {
    expect(overlay(false).className).not.toContain('v2-sheet')
    cleanup()
    const onClose = vi.fn()
    expect(overlay(true, onClose).className).toContain('v2-sheet')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})
