import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { StarterCard } from './StarterCard'
import { HOME_COPY } from './homeCopy'

afterEach(cleanup)
const c = HOME_COPY.vi.starter

function setup(onSubmit = vi.fn().mockResolvedValue(undefined), onRedirect?: () => void) {
  render(
    <MemoryRouter>
      <StarterCard c={c} onSubmit={onSubmit} onRedirect={onRedirect} />
    </MemoryRouter>,
  )
  return onSubmit
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

function toContact() {
  click(/Website/)
  click(c.next)
  type(c.descLabel, 'Cửa hàng cà phê')
  click(c.next)
}

describe('StarterCard', () => {
  it('cannot leave step 1 without a type', () => {
    setup()
    click(c.next)
    expect(screen.getByRole('alert').textContent).toBe(c.errors.type)
    expect(screen.getByRole('heading', { name: c.q1 })).toBeTruthy()
  })

  it('requires a description, defaults to ORIVO_ESTIMATE and keeps values on back', () => {
    setup()
    click(/Website/)
    click(c.next)
    expect(
      screen.getByRole('button', { name: c.timelines.ORIVO_ESTIMATE }).getAttribute('aria-pressed'),
    ).toBe('true')
    click(c.next)
    expect(screen.getByRole('alert').textContent).toBe(c.errors.description)
    type(c.descLabel, 'abc')
    click(c.back)
    expect(screen.getByRole('button', { name: /Website/ }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    click(c.next)
    expect((screen.getByLabelText(c.descLabel) as HTMLTextAreaElement).value).toBe('abc')
  })

  it('validates email and phone and does not submit', () => {
    const onSubmit = setup()
    toContact()
    type(c.email, 'a@b')
    type(c.phone, '12')
    click(c.submit)
    expect(screen.getByText(c.errors.email)).toBeTruthy()
    expect(screen.getByText(c.errors.phone)).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits the values, shows success and resets', async () => {
    const onSubmit = setup()
    toContact()
    type(c.email, ' a@b.vn ')
    type(c.phone, '0901 234 567')
    click(c.submit)
    await waitFor(() => screen.getByRole('heading', { name: c.successTitle }))
    expect(onSubmit).toHaveBeenCalledWith({
      type: 'WEBSITE',
      description: 'Cửa hàng cà phê',
      timeline: 'ORIVO_ESTIMATE',
      email: 'a@b.vn',
      phone: '0901 234 567',
      referralNote: '',
    })
    click(c.restart)
    expect(screen.getByRole('heading', { name: c.q1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Website/ }).getAttribute('aria-pressed')).toBe(
      'false',
    )
  })

  it('shows no success when the submit fails and keeps the values', async () => {
    setup(vi.fn().mockRejectedValue(new Error('x')))
    toContact()
    type(c.email, 'a@b.vn')
    type(c.phone, '0901234567')
    click(c.submit)
    await waitFor(() => screen.getByText(c.errors.generic))
    expect(screen.queryByText(c.successTitle)).toBeNull()
    expect((screen.getByLabelText(c.email) as HTMLInputElement).value).toBe('a@b.vn')
  })

  it('redirects a signed-in user instead of collecting a lead', () => {
    const onRedirect = vi.fn()
    setup(vi.fn(), onRedirect)
    click(c.next)
    expect(onRedirect).toHaveBeenCalled()
  })
})
