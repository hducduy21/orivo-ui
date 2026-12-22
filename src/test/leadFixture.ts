import type { ProjectLeadDetail } from '../api/types'

export function leadDetail(over: Partial<ProjectLeadDetail> = {}): ProjectLeadDetail {
  return {
    id: 'l1',
    source: 'ADMIN',
    status: 'DRAFT',
    contactEmail: 'a@b.vn',
    name: 'Shop',
    type: 'WEBSITE',
    description: 'A shop',
    budgetCurrency: 'VND',
    nda: false,
    features: [],
    featureSpecs: [],
    nonFunctional: [],
    links: {},
    link: { state: 'NONE' },
    createdAt: '2026-12-22T00:00:00',
    ...over,
  }
}
