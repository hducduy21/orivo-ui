import { changeRequestsApi } from '../../api/changeRequests'
import type { CustomerSignRequest } from '../../api/types'
import { errorCodeOf } from '../../data/authRules'
import { isStaleCrError } from '../../data/changeRequestActions'
import { serverFieldErrors } from '../../data/projectSpecs'
import { codeErrorOf } from '../../data/signCode'
import { SigningForm, type SignOutcome } from '../SigningForm'
import type { CrActionProps } from './useCrAction'

const CODES = [
  'INVALID_SIGNATURE',
  'INVALID_SIGN_PLACE',
  'SIGN_PLACEHOLDER_NOT_FOUND',
  'APPENDIX_NOT_FOUND',
  'CONTRACT_SIGNING_FAILED',
]

/** Owner: sign the appendix (US-28). No signer information step, it comes from the project contract. */
export function AppendixSigning({
  cr,
  t,
  reloading,
  viewable,
  onStart,
  onUpdated,
  onError,
  onReload,
  onSigned,
}: CrActionProps & { viewable: boolean; onSigned?: () => void }) {
  async function submit(request: CustomerSignRequest): Promise<SignOutcome> {
    onStart()
    try {
      const { data } = await changeRequestsApi.customerSign(cr.id, request)
      if (!data) return { ok: false, error: t('cr.sign.errors.generic') }
      onUpdated(data)
      onSigned?.()
      return { ok: true }
    } catch (err) {
      const codeError = codeErrorOf(err)
      if (codeError) return { ok: false, codeError }
      // The CR moved on: the screen shows the reason and reloads, which removes this panel.
      if (isStaleCrError(err)) {
        onError(err)
        return { ok: false }
      }
      const code = errorCodeOf(err)
      const text = t(`cr.sign.errors.${code && CODES.includes(code) ? code : 'generic'}`)
      if (code === 'INVALID_SIGN_PLACE') return { ok: false, fieldErrors: { signPlace: text } }
      if (code === 'INVALID_SIGNATURE') {
        const field = serverFieldErrors(err).agreed ? 'agreed' : 'signatureImage'
        return { ok: false, fieldErrors: { [field]: text } }
      }
      return { ok: false, error: text }
    }
  }

  async function requestCode() {
    onStart()
    const { data } = await changeRequestsApi.requestSignCode(cr.id)
    if (!data) throw new Error('No signing code')
    return data
  }

  function refused(err: unknown): boolean {
    // The form explains a regenerated appendix itself; the shared text is written for admins.
    if (!isStaleCrError(err) || errorCodeOf(err) === 'DOCUMENT_CHANGED') return false
    onError(err)
    return true
  }

  return (
    <SigningForm
      ready={viewable && !reloading}
      title={t('cr.sign.title')}
      submitLabel={t('cr.sign.title')}
      hideTitle
      agreeLabel={t('cr.sign.agree')}
      t={t}
      onRequestCode={requestCode}
      onRequestRefused={refused}
      onReload={() => onReload?.()}
      onSubmit={submit}
    />
  )
}
