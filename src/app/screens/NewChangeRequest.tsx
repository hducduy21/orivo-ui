import { useNavigate, useParams } from 'react-router-dom'
import { ChangeRequestForm } from '../../components/changeRequests/ChangeRequestForm'
import type { TFn } from '../../data/i18n'

export function ScreenNewChangeRequest({ t }: { t: TFn }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const project = `/app/projects/${id}`

  return (
    <div className="v2-page mx-auto flex w-full max-w-[1140px] flex-wrap gap-x-14 gap-y-8 px-8 pt-8 pb-14 compact:gap-y-[18px]">
      <div className="max-w-[340px] min-w-[240px] flex-[1_1_240px] compact:max-w-none compact:flex-[1_1_100%]">
        <h2 className="m-0 text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-balance text-v2-ink compact:sr-only">
          {t('cr.new')}
        </h2>
        <p className="mt-3 mb-[26px] text-base leading-[1.55] text-v2-ink2 compact:mt-0 compact:mb-[18px]">{t('cr.form.intro')}</p>
        <h2 className="m-0 mb-2.5 text-[15px] font-bold text-v2-ink">
          {t('changeRequest.afterTitle')}
        </h2>
        <ol className="m-0 flex flex-col gap-2 pl-5 leading-normal text-v2-ink2">
          <li>{t('changeRequest.after1')}</li>
          <li>{t('changeRequest.after2')}</li>
          <li>{t('changeRequest.after3')}</li>
        </ol>
      </div>
      <ChangeRequestForm
        projectId={id}
        t={t}
        onCancel={() => navigate(`${project}?tab=change-requests`)}
        onCreated={(crId) => navigate(`${project}/change-requests/${crId}`, { replace: true })}
      />
    </div>
  )
}
