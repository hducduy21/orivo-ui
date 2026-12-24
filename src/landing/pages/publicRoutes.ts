import type { Lang } from '../../data/copy'

/** Public company/legal routes. A footer link is rendered only for a page listed here (no dead links). */
export type PublicPageId = 'about' | 'careers' | 'team'

export const PUBLIC_PATH: Record<PublicPageId, string> = {
  about: '/company#about',
  careers: '/company#careers',
  team: '/company#team',
}

export const COMPANY_PAGES: PublicPageId[] = ['about', 'team', 'careers']

export const COMPANY_PATH = '/company'

export const PAGE_LABEL: Record<Lang, Record<PublicPageId, string>> = {
  vi: {
    about: 'Giới thiệu',
    careers: 'Tuyển dụng',
    team: 'Đội ngũ',
  },
  en: {
    about: 'About',
    careers: 'Careers',
    team: 'Team',
  },
}

export const GROUP_LABEL: Record<Lang, { company: string }> = {
  vi: { company: 'Công ty' },
  en: { company: 'Company' },
}
