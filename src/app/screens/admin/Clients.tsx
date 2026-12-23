import { Card, Avatar } from '../../../components/shared'
import { stageIndex, formatDate, projectColor } from '../../../data/utils'
import { stageFromStep } from '../../../data/projectStep'
import { currencyRows } from '../../../data/money'
import { MoneyTotals } from '../../../components/MoneyTotals'
import { LoadError } from '../../../components/LoadError'
import { useAsync } from '../../../hooks/useAsync'
import { adminApi } from '../../../api/admin'
import type { TFn } from '../../../data/i18n'

function Spinner({ t }: { t: TFn }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80, color: 'var(--app-ink3)' }}>
      {t('common.loading')}
    </div>
  )
}

export function ScreenAdminClients({ t }: { t: TFn }) {
  const { data: clients, loading, error, refetch } = useAsync(adminApi.clients)

  if (loading) return <Spinner t={t} />
  if (error !== null) return <LoadError t={t} message={error} onRetry={refetch} />

  const list = clients ?? []

  return (
    <div className="rsp-page">
      <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--app-ink2)' }}>{t('admin.clients.sub')}</p>

      {list.length === 0 ? (
        <Card pad={40}>
          <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--app-ink3)' }}>{t('admin.clients.noClients')}</div>
        </Card>
      ) : (
        <div className="rsp-grid-2" style={{ gap: 14 }}>
          {list.map((c) => (
            <Card key={c.id} pad={20}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <Avatar name={c.fullName} size={44} hue={c.avatarHue} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--app-ink)', letterSpacing: '-0.01em' }}>{c.fullName}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--app-ink2)', marginTop: 3 }}>{c.email}</div>
                  <div style={{ fontSize: 12, color: 'var(--app-ink3)', marginTop: 2 }}>
                    {c.companyName ? c.companyName + ' · ' : ''}{t('admin.clients.since')} {formatDate(c.createdAt)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--app-ink2)', marginTop: 2 }}>
                    {t('country.label')}: {t(`country.${c.country ?? 'VIETNAM'}`)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--app-border)' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--app-ink2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{t('admin.clients.col_projects')}</div>
                  <div className="orivo-display" style={{ fontSize: 20, fontWeight: 700, color: 'var(--app-ink)', marginTop: 3 }}>{c.projectCount}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--app-ink2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{t('admin.clients.col_active')}</div>
                  <div className="orivo-display" style={{ fontSize: 20, fontWeight: 700, color: c.activeProjectCount ? 'var(--blue-600)' : 'var(--app-ink3)', marginTop: 3 }}>{c.activeProjectCount}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--app-ink2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{t('admin.clients.col_spent')}</div>
                  <div className="orivo-display" style={{ fontSize: 15, fontWeight: 700, color: 'var(--app-ink)', marginTop: 3 }}>
                    <MoneyTotals rows={currencyRows(c.byCurrency, (v) => v.totalPaid)} />
                  </div>
                </div>
              </div>

              {(c.projects ?? []).length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
                  {(c.projects ?? []).map((p) => {
                    const idx = stageIndex(stageFromStep(p.step))
                    return (
                      <span key={p.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 9px', background: 'var(--ink-50)', border: '1px solid var(--app-border)', borderRadius: 999, fontSize: 12, color: 'var(--app-ink)' }}>
                        <span style={{ width: 7, height: 7, borderRadius: 4, background: projectColor(idx, p.status) }} />{p.name}
                        {p.status === 'PAUSED' && <span className="text-(--app-ink2)">· {t('projectStatus.PAUSED')}</span>}
                      </span>
                    )
                  })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
