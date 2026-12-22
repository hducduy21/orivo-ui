import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { makeT } from '../../data/i18n'
import { ActionList } from './ActionList'

const t = makeT('vi')

afterEach(cleanup)

describe('ActionList', () => {
  it('is hidden without items', () => {
    const { container } = render(<ActionList t={t} items={[]} />)
    expect(container.textContent).toBe('')
  })

  it('links each item to its target', () => {
    render(
      <MemoryRouter>
        <ActionList
          t={t}
          items={[{ id: 'a', kind: 'sign', projectId: 'p1', projectName: 'P', source: null, to: '/app/projects/p1/contract' }]}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link').getAttribute('href')).toBe('/app/projects/p1/contract')
  })
})
