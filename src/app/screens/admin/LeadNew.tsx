import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { adminLeadsApi } from '../../../api/leads'
import { LeadForm } from '../../../components/leads/LeadForm'
import type { ProjectLeadRequest } from '../../../api/types'
import type { TFn } from '../../../data/i18n'
import { emptyLeadForm } from '../../../data/leadForm'

export function ScreenAdminLeadNew({ t }: { t: TFn }) {
  const navigate = useNavigate()
  const [initial] = useState(emptyLeadForm)

  async function create(request: ProjectLeadRequest) {
    const result = await adminLeadsApi.create(request)
    if (!result.success || !result.data) throw new Error(result.message)
    navigate(`/admin/leads/${result.data.id}`)
  }

  return (
    <div className="rsp-page-md">
      <Link
        to="/admin/leads"
        className="mb-3 inline-block text-[13px] font-semibold text-(--blue-600)"
      >
        {t('leads.back')}
      </Link>
      <h2 className="m-0 mb-4 text-[22px] font-bold text-(--app-ink)">{t('leads.createTitle')}</h2>
      <LeadForm
        initial={initial}
        submitLabel={t('leads.save')}
        onSubmit={create}
        onCancel={() => navigate('/admin/leads')}
        t={t}
      />
    </div>
  )
}
