import { useLocation } from 'react-router-dom'
import type { Lang } from '../data/copy'
import { LANDING_META } from './landingMeta'
import { isNoindexPath } from './noindexRoutes'
import { usePageMeta } from './usePageMeta'

/**
 * Marks app/auth/admin routes `noindex, nofollow` and titles them in the UI language; renders
 * nothing. Mount once inside the router. The invite page sets its own title.
 */
export function RouteMeta({ lang }: { lang: Lang }) {
  const { pathname } = useLocation()
  const noindex = isNoindexPath(pathname)
  const title =
    noindex && !pathname.startsWith('/project-invite') ? LANDING_META[lang].title : undefined
  usePageMeta({ title, noindex })
  return null
}
