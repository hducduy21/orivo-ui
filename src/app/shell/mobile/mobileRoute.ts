/** Top bar of a customer route on phones: a tab root (logo) or a sub-page (back + title). */
export type MobileRoute =
  | { kind: 'root' }
  | { kind: 'sub'; back: string; titleKey: string }

export function mobileRoute(pathname: string): MobileRoute {
  const path = pathname.replace(/\/+$/, '')
  if (path === '/app/projects/new') return { kind: 'sub', back: '/app/projects', titleKey: 'nav.newProject' }
  const match = path.match(/^\/app\/projects\/([^/]+)(?:\/(.+))?$/)
  if (!match) return { kind: 'root' }
  const [, id, rest] = match
  const project = `/app/projects/${id}`
  if (!rest) return { kind: 'sub', back: '/app/projects', titleKey: 'nav.projects' }
  if (rest === 'contract') return { kind: 'sub', back: `${project}?tab=contract`, titleKey: 'contractView.title' }
  const crTab = `${project}?tab=change-requests`
  if (rest === 'change-requests/new') return { kind: 'sub', back: crTab, titleKey: 'cr.new' }
  return { kind: 'sub', back: crTab, titleKey: 'cr.detail.title' }
}
