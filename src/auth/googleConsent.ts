import type { SignupPreferences } from '../api/auth'

const KEY = 'orivo.googleConsent'
const PREFERENCES_KEY = 'orivo.googleSignup'

export const PRIVACY_POLICY_NOT_ACCEPTED = 'PRIVACY_POLICY_NOT_ACCEPTED'

/** Stores the sign-in page checkbox before the Google redirect (survives the OAuth round trip). */
export function saveGoogleConsent(accepted: boolean): void {
  sessionStorage.setItem(KEY, accepted ? '1' : '0')
}

/** Reads and clears the stored choice; absent means not accepted. */
export function takeGoogleConsent(): boolean {
  const accepted = sessionStorage.getItem(KEY) === '1'
  sessionStorage.removeItem(KEY)
  return accepted
}

/** US-126: country and language travel with the consent flag. */
export function saveGoogleSignup(preferences: SignupPreferences): void {
  sessionStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
}

/** Reads and clears them; unknown values are dropped so that the server applies its defaults. */
export function takeGoogleSignup(): SignupPreferences {
  const raw = sessionStorage.getItem(PREFERENCES_KEY)
  sessionStorage.removeItem(PREFERENCES_KEY)
  try {
    const value = JSON.parse(raw ?? '{}') as Record<string, unknown> | null
    const { country, language } = value ?? {}
    return {
      ...(country === 'VIETNAM' || country === 'GLOBAL' ? { country } : {}),
      ...(language === 'vi' || language === 'en' ? { language } : {}),
    }
  } catch {
    return {}
  }
}
