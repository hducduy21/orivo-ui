import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import type { AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { apiClient, rawClient } from './api/client'
import { setSession } from './auth/session'
import { HOME_COPY } from './landing/home/homeCopy'

// The real App with only the HTTP transport replaced (US-107: signed-in users leave no lead).
let requests: string[] = []
const adapter: AxiosAdapter = async (config) => {
  const url = config.url ?? ''
  requests.push(url)
  const list = url === '/api/notifications' || url.includes('chat')
  return {
    config,
    headers: {},
    status: 200,
    statusText: '',
    data: { success: true, message: '', data: list ? [] : null },
  }
}
const originals = [apiClient.defaults.adapter, rawClient.defaults.adapter]

function PathProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>
}

beforeEach(() => {
  requests = []
  localStorage.clear()
  apiClient.defaults.adapter = adapter
  rawClient.defaults.adapter = adapter
})
afterEach(() => {
  cleanup()
  ;[apiClient.defaults.adapter, rawClient.defaults.adapter] = originals
})

describe.each([
  ['CUSTOMER', '/app/projects/new'],
  ['ADMIN', '/admin/leads/new'],
] as const)('home page signed in as %s', (role, target) => {
  it.each([HOME_COPY.vi.nav.start, HOME_COPY.vi.starter.next])('"%s" opens %s', async (name) => {
    setSession({ token: 't', refreshToken: 'r', userId: 'u', email: 'a@b.co', fullName: 'A', role })
    render(
      <MemoryRouter>
        <App />
        <PathProbe />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getAllByRole('button', { name })[0])
    await waitFor(() => expect(screen.getByTestId('path').textContent).toBe(target))
    expect(requests).not.toContain('/api/public/project-leads')
  })
})
