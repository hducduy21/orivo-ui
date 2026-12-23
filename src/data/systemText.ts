import type { TFn } from './i18n'

/**
 * US-129: texts the server writes itself, shown in the UI language. They are stored in English;
 * anything not listed here (including older rows) is shown as stored.
 */
const FIXED_ACTIVITIES: Record<string, string> = {
  'Project created': 'projectCreated',
  'Project details updated': 'detailsUpdated',
  'Project links updated': 'linksUpdated',
  'Project paused': 'projectPaused',
  'Project resumed': 'projectResumed',
  'Project cancelled': 'projectCancelled',
  'Project completed': 'projectCompleted',
  'Progress data uploaded': 'progressUploaded',
  'Signer information submitted': 'signerSubmitted',
  'Identity verified by Orivo': 'identityVerified',
  'Orivo signed the contract': 'orivoSigned',
}

/** `CR-0n <event>` */
const CR_EVENTS: Record<string, string> = {
  created: 'crCreated',
  'analysis started': 'crAnalysis',
  rejected: 'crRejected',
  're-estimate requested': 'crReEstimate',
  'appendix generated': 'crAppendix',
  'identity verified by Orivo': 'crIdentity',
  'appendix signed by customer': 'crCustomerSigned',
  'appendix signed by Orivo': 'crOrivoSigned',
  'moved to handover': 'crHandover',
  completed: 'crCompleted',
  'withdrawn by customer': 'crWithdrawn',
  'cancelled by Orivo': 'crCancelled',
}

export function activityText(action: string, t: TFn): string {
  const fixed = FIXED_ACTIVITIES[action]
  if (fixed) return t(`activity.actions.${fixed}`)
  const cr = /^(CR-\d+) (.+)$/.exec(action)
  if (cr && CR_EVENTS[cr[2]]) return t(`activity.actions.${CR_EVENTS[cr[2]]}`, { code: cr[1] })
  const files = /^(\d+) reference file\(s\) added$/.exec(action)
  if (files) return t('activity.actions.filesAdded', { n: files[1] })
  return action
}

/** The customer's support channel is created with this fixed name. */
const SUPPORT_CHANNEL = 'Orivo support'

export function channelName(name: string, t: TFn): string {
  return name === SUPPORT_CHANNEL ? t('chat.supportName') : name
}
