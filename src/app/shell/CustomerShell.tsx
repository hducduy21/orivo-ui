import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { SheetContext, V2Root } from '../../components/ui'
import { ChatWidget } from '../../components/ChatWidget'
import { useAuth } from '../../auth/AuthContext'
import { useUserProfile } from '../../auth/UserProfileContext'
import { useAvatar } from '../../hooks/useAvatar'
import { useIsCompact } from '../../hooks/useIsCompact'
import type { AppLang, TFn } from '../../data/i18n'
import { CustomerRail } from './CustomerRail'
import { CustomerHeader } from './CustomerHeader'
import { BottomNav } from './mobile/BottomNav'
import { MobileTopBar } from './mobile/MobileTopBar'
import { mobileRoute } from './mobile/mobileRoute'
import { ShellTitleContext } from './mobile/shellTitle'

/** `viewport-fit=cover` only while the phone shell is up, so public and admin pages keep theirs. */
function useViewportCover(on: boolean) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    if (!on || !meta) return
    const before = meta.content
    meta.content = `${before}, viewport-fit=cover`
    return () => {
      meta.content = before
    }
  }, [on])
}

/**
 * UI v2 layout of the customer app (`/app/*`). Desktop: left rail, header, content.
 * Phones (<= 820px): top bar, scrolling content, bottom navigation. `main` keeps its place in the
 * tree across both, so rotating the device does not remount the screen.
 */
export function CustomerShell({
  t,
  title,
  breadcrumbs,
  unread,
  onNotificationsChange,
  lang,
  setLang,
  dark,
  setDark,
  children,
}: {
  t: TFn
  title: string
  breadcrumbs?: string[]
  unread: number
  onNotificationsChange: () => void
  lang?: AppLang
  setLang?: (l: AppLang) => void
  dark?: boolean
  setDark?: (d: boolean) => void
  children: ReactNode
}) {
  const { session } = useAuth()
  const { profile } = useUserProfile()
  const { src } = useAvatar(profile?.id, profile?.avatarUrl)
  const compact = useIsCompact()
  const { pathname } = useLocation()
  const [pageTitle, setPageTitle] = useState<string | null>(null)
  const [onBack, setOnBack] = useState<(() => void) | null>(null)
  const header = useMemo(
    () => ({
      setTitle: setPageTitle,
      // Stored through an updater so the callback itself is not treated as one.
      setBack: (back: (() => void) | null) => setOnBack(() => back),
    }),
    [],
  )
  const mainRef = useRef<HTMLElement>(null)
  useViewportCover(compact)

  useLayoutEffect(() => {
    if (compact && mainRef.current) mainRef.current.scrollTop = 0
  }, [compact, pathname])

  const userName = session?.fullName ?? ''

  return (
    <SheetContext.Provider value={compact}>
      <V2Root dark={dark} className={compact ? 'v2-shell-compact' : 'flex min-h-screen'}>
        {!compact && <CustomerRail t={t} unread={unread} userName={userName} avatarSrc={src} />}
        <div className={`flex min-w-0 flex-1 flex-col ${compact ? 'min-h-0' : ''}`}>
          {compact ? (
            <MobileTopBar
              t={t}
              route={mobileRoute(pathname)}
              title={pageTitle}
              rootTitle={title}
              onBack={onBack}
              userName={userName}
              avatarSrc={src}
              dark={dark}
              setDark={setDark}
            />
          ) : (
            <CustomerHeader
              t={t}
              title={title}
              breadcrumbs={breadcrumbs}
              unread={unread}
              onNotificationsChange={onNotificationsChange}
              lang={lang}
              setLang={setLang}
              dark={dark}
              setDark={setDark}
            />
          )}
          <main
            ref={mainRef}
            className={`flex-1 overflow-y-auto ${compact ? 'min-h-0 overscroll-contain' : ''}`}
          >
            <ShellTitleContext.Provider value={header}>{children}</ShellTitleContext.Provider>
          </main>
        </div>
        {compact && <BottomNav t={t} unread={unread} />}
        <ChatWidget embedded />
      </V2Root>
    </SheetContext.Provider>
  )
}
