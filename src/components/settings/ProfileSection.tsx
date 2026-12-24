import { useRef, useState } from 'react'
import { userApi } from '../../api/user'
import { useUserProfile } from '../../auth/UserProfileContext'
import { useAuth } from '../../auth/AuthContext'
import { CUSTOMER_COUNTRIES } from '../../data/country'
import type { CustomerCountry } from '../../api/types'
import { TEXT_MAX, fieldErrorsOf, isValidAccountPhone, localizeFieldErrors } from '../../data/authRules'
import type { TFn } from '../../data/i18n'
import { avatarUploadErrorMessage } from '../../data/uploadErrors'
import { useAvatar } from '../../hooks/useAvatar'
import { LoadError } from '../LoadError'
import { Avatar, Button, Card, Input, Select, SkeletonBlock } from '../ui'

const AVATAR_MAX_BYTES = 5 * 1024 * 1024
const AVATAR_ALLOWED_TYPES = ['image/png', 'image/jpeg']

/** Profile card of the customer Settings (UI v2, US-84): avatar upload and the editable profile fields. */
export function ProfileSection({ t }: { t: TFn }) {
  const { profile, loading, failed, refetch: refetchProfile } = useUserProfile()
  const { src: avatarSrc, refetch: refetchAvatar } = useAvatar(profile?.id, profile?.avatarUrl)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [displayTitle, setDisplayTitle] = useState('')
  const [country, setCountry] = useState<CustomerCountry>('VIETNAM')
  const { updateCountry } = useAuth()
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [saveOk, setSaveOk] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarMsg, setAvatarMsg] = useState('')
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // Fill the form whenever a (new) profile object arrives (adjust state during render).
  const [syncedProfile, setSyncedProfile] = useState<typeof profile>(null)
  if (profile && profile !== syncedProfile) {
    setSyncedProfile(profile)
    setName(profile.fullName)
    setPhone(profile.phone ?? '')
    setCompany(profile.companyName ?? '')
    setDisplayTitle(profile.displayTitle ?? '')
    setCountry(profile.country ?? 'VIETNAM')
  }

  async function handleSaveProfile() {
    setSaveOk(false)
    if (phone && !isValidAccountPhone(phone)) {
      setSaveMsg('common.invalidAccountPhone')
      return
    }
    setSaving(true)
    setSaveMsg('')
    setFieldErrors({})
    try {
      await userApi.updateProfile({
        fullName: name,
        phone: phone || undefined,
        companyName: company || undefined,
        displayTitle: displayTitle || undefined,
        country,
      })
      updateCountry(country)
      refetchProfile()
      setSaveMsg('common.saved')
      setSaveOk(true)
    } catch (err) {
      setFieldErrors(localizeFieldErrors(fieldErrorsOf(err), t))
      setSaveMsg('common.saveFailed')
    } finally {
      setSaving(false)
    }
  }

  async function handleAvatarSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setAvatarMsg('')
    if (!AVATAR_ALLOWED_TYPES.includes(file.type)) {
      setAvatarMsg(t('set.avatarInvalidType'))
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarMsg(t('set.avatarTooLarge'))
      return
    }

    setUploadingAvatar(true)
    try {
      await userApi.uploadAvatar(file)
      refetchProfile()
      refetchAvatar()
    } catch (err) {
      setAvatarMsg(avatarUploadErrorMessage(err, t))
    } finally {
      setUploadingAvatar(false)
    }
  }

  // No profile: never show an editable blank form (a save would send blank values, BUG-114).
  if (!profile && loading) {
    return (
      <Card padded>
        <SkeletonBlock lines={4} label={t('common.loading')} />
      </Card>
    )
  }
  if (!profile && failed) {
    return (
      <Card>
        <LoadError t={t} message={t('set.loadError')} onRetry={refetchProfile} />
      </Card>
    )
  }

  return (
    <Card padded className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center gap-[18px]">
        <Avatar name={profile?.fullName ?? ''} size={72} src={avatarSrc} />
        <div className="min-w-0 flex-[1_1_200px]">
          <h2 className="m-0 text-lg font-bold text-(--v2-ink)">{profile?.fullName ?? ''}</h2>
          <div className="text-(--v2-ink3)">{profile?.email ?? ''}</div>
          {avatarMsg && (
            <div role="alert" className="v2-error mt-2">
              {avatarMsg}
            </div>
          )}
        </div>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/png,image/jpeg"
          hidden
          aria-label={t('set.changePhoto')}
          onChange={handleAvatarSelected}
        />
        <Button
          variant="secondary"
          onClick={() => avatarInputRef.current?.click()}
          disabled={uploadingAvatar}
        >
          {uploadingAvatar ? t('set.uploadingPhoto') : t('set.changePhoto')}
        </Button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-[18px]">
        <Input
          label={t('set.f_name')}
          maxLength={TEXT_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.fullName}
        />
        <Input
          label={t('set.f_phone')}
          type="tel"
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={fieldErrors.phone}
        />
        <Input
          label={t('set.f_company_org')}
          maxLength={TEXT_MAX}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          error={fieldErrors.companyName}
        />
        <Input
          label={t('set.f_title')}
          maxLength={TEXT_MAX}
          value={displayTitle}
          onChange={(e) => setDisplayTitle(e.target.value)}
          error={fieldErrors.displayTitle}
        />
        <Select
          label={t('country.label')}
          hint={t('country.settingsHint')}
          value={country}
          onChange={(e) => setCountry(e.target.value as CustomerCountry)}
          error={fieldErrors.country}
        >
          {CUSTOMER_COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {t(`country.${c}`)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleSaveProfile} disabled={saving}>
          {saving ? '…' : t('common.save')}
        </Button>
        {saveMsg && (
          <span
            role={saveOk ? 'status' : 'alert'}
            className={saveOk ? 'text-(--v2-okink)' : 'v2-error'}
          >
            {t(saveMsg)}
          </span>
        )}
      </div>
    </Card>
  )
}
