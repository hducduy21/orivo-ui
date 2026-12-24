/**
 * US-127: an invite of a GLOBAL lead makes the invite, sign-in and register pages default to
 * English (the register country to "Global"). Kept for this tab only (it survives the Google redirect) and never stored
 * as the visitor's own language choice.
 */
const KEY = 'orivo.inviteGlobal'

/** Public pages the invite leads through; the hint has no effect elsewhere. */
export const INVITE_FLOW_PATHS = ['/project-invite', '/login', '/register', '/auth/callback']

export function readInviteGlobal(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function storeInviteGlobal(global: boolean): void {
  try {
    if (global) sessionStorage.setItem(KEY, '1')
    else sessionStorage.removeItem(KEY)
  } catch {
    // storage unavailable: the hint lasts until the page is reloaded
  }
}
