import type { ProjectStep } from '../../api/types'

export const PROJECT_TABS = ['info', 'contract', 'progress', 'change-requests'] as const

export type ProjectTab = (typeof PROJECT_TABS)[number]

const NO_CHANGE_REQUESTS: readonly ProjectTab[] = ['change-requests']

/** Continuous development has no Change Requests (US-141). */
export function hiddenTabsFor(continuous: boolean): readonly ProjectTab[] | undefined {
  return continuous ? NO_CHANGE_REQUESTS : undefined
}

export function isProjectTab(value: string | null): value is ProjectTab {
  return (PROJECT_TABS as readonly string[]).includes(value ?? '')
}

/** The tab opened when the URL names none (US-60): where the current step is worked on. */
export function defaultTabFor(step: ProjectStep): ProjectTab {
  if (step.startsWith('CONFIRM_CONTRACT_')) return 'contract'
  if (step === 'BUILD' || step === 'HANDOVER') return 'progress'
  return 'info'
}
