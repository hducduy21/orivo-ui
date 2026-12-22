import { Link } from 'react-router-dom'
import type { TFn } from '../../../data/i18n'
import { Ico, OrivoMark } from '../../../components/shared'
import { Avatar } from '../../../components/ui'
import { useChatWidget } from '../../../components/ChatWidgetContext'
import type { MobileRoute } from './mobileRoute'

const BTN =
  'flex size-11 flex-none cursor-pointer items-center justify-center rounded-v2-sm border-0 bg-transparent text-[18px] text-v2-ink'

/** 56px top bar: logo on tab roots, back + one-line title on sub-pages; chat, theme and account. */
export function MobileTopBar({
  t,
  route,
  title,
  rootTitle,
  onBack,
  userName,
  avatarSrc,
  dark,
  setDark,
}: {
  t: TFn
  route: MobileRoute
  title: string | null
  /** Name of a tab root, for assistive technology (the screen draws its own heading). */
  rootTitle: string
  onBack: (() => void) | null
  userName: string
  avatarSrc: string | null
  dark?: boolean
  setDark?: (d: boolean) => void
}) {
  const { open, openWidget, closeWidget } = useChatWidget()
  return (
    <header className="v2-topbar">
      {route.kind === 'sub' ? (
        <>
          <Link
            to={route.back}
            aria-label={t('shell.back')}
            className={BTN}
            onClick={(e) => {
              if (!onBack) return
              e.preventDefault()
              onBack()
            }}
          >
            <Ico.arrow style={{ transform: 'rotate(180deg)' }} />
          </Link>
          <h1 className="m-0 min-w-0 flex-1 truncate text-[16px] font-bold tracking-[-0.01em]">
            {title ?? t(route.titleKey)}
          </h1>
        </>
      ) : (
        <>
          <Link to="/app/dashboard" aria-label="Orivo" className="flex min-h-11 min-w-11 items-center justify-center">
            <OrivoMark size={32} />
          </Link>
          <h1 className="sr-only">{rootTitle}</h1>
          <span className="flex-1" />
        </>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('shell.chat')}
        onClick={() => (open ? closeWidget() : openWidget())}
        className={BTN}
      >
        <Ico.msg />
      </button>
      {setDark && (
        <button
          type="button"
          aria-label={dark ? t('shell.themeLight') : t('shell.themeDark')}
          aria-pressed={!!dark}
          onClick={() => setDark(!dark)}
          className={BTN}
        >
          <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
        </button>
      )}
      <Link to="/app/settings" aria-label={t('shell.account')} className="flex size-11 flex-none items-center justify-center rounded-full">
        <Avatar name={userName || '?'} src={avatarSrc} size={32} />
      </Link>
    </header>
  )
}
