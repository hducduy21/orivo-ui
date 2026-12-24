import { useNavigate } from 'react-router-dom'
import { Card, Avatar, Ico, StageBadge } from '../../../components/shared'
import { activityText } from '../../../data/systemText'
import { STAGES } from '../../../data/mock'
import { STAGE_ORDER, nameHue, relativeTime, stageIndex } from '../../../data/utils'
import { stageFromStep } from '../../../data/projectStep'
import { currencyRows, formatMoney, formatTotals } from '../../../data/money'
import { MoneyTotals } from '../../../components/MoneyTotals'
import { LoadError } from '../../../components/LoadError'
import { useAsync } from '../../../hooks/useAsync'
import { useAuth } from '../../../auth/AuthContext'
import { adminApi } from '../../../api/admin'
import type { TFn } from '../../../data/i18n'

function Spinner({ t }: { t: TFn }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80, color: 'var(--app-ink3)' }}>
      {t('common.loading')}
    </div>
  )
}

function RevenueRow({
  t,
  currency,
  collected,
  total,
  outstanding,
}: {
  t: TFn
  currency: string
  collected: number
  total: number
  outstanding: number
}) {
  const percent = total > 0 ? Math.min((collected / total) * 100, 100) : 0
  return (
    <section aria-label={currency} className="mb-4">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-2">
        <span className="orivo-display text-2xl font-bold text-(--app-ink)">
          {formatMoney(collected, currency)}
        </span>
        <span className="text-sm text-(--app-ink2)">/ {formatMoney(total, currency)}</span>
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded bg-(--ink-100)">
        <div
          className="h-full bg-linear-to-r from-(--stage-handover) to-cyan-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <dl className="m-0 flex flex-col gap-2 text-[13px]">
        <div className="flex items-center justify-between">
          <dt className="inline-flex items-center gap-2 text-(--app-ink)">
            <span className="size-[9px] rounded-[3px] bg-(--stage-handover)" />
            {t('admin.dash.collected')}
          </dt>
          <dd className="m-0 font-semibold tabular-nums text-(--app-ink)">
            {formatMoney(collected, currency)}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="inline-flex items-center gap-2 text-(--app-ink2)">
            <span className="size-[9px] rounded-[3px] bg-(--ink-200)" />
            {t('admin.dash.outstanding')}
          </dt>
          <dd className="m-0 font-semibold tabular-nums text-(--app-ink)">
            {formatMoney(outstanding, currency)}
          </dd>
        </div>
      </dl>
    </section>
  )
}

export function ScreenAdminDashboard({ t }: { t: TFn }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { data, loading, error, refetch } = useAsync(adminApi.dashboard)

  if (error !== null) return <LoadError t={t} message={error} onRetry={refetch} />
  if (loading || !data) return <Spinner t={t} />

  const firstName = session?.fullName?.split(' ')[0] ?? ''
  const collected = currencyRows(data.byCurrency, (c) => c.collectedAmount)
  const totalValue = currencyRows(data.byCurrency, (c) => c.totalValue)
  const outstanding = currencyRows(data.byCurrency, (c) => c.outstandingAmount)
  const needsAttention = data.needsAttention ?? []
  const recentActivity = data.recentActivity ?? []
  const counts = STAGE_ORDER.map((s) => data.pipelineCounts?.[s] ?? 0)
  const maxCount = Math.max(...counts, 1)

  const kpis = [
    { label: t('admin.dash.kpi_collected'), value: <MoneyTotals rows={collected} />, sub: t('admin.dash.kpi_collected_sub', { n: formatTotals(totalValue) }), accent: 'var(--stage-handover)' },
    { label: t('admin.dash.kpi_active'), value: data.activeProjectCount ?? 0, sub: t('admin.dash.kpi_active_sub', { n: data.totalProjectCount ?? 0 }), accent: 'var(--blue-600)' },
    { label: t('admin.dash.kpi_attention'), value: needsAttention.length, sub: t('admin.dash.kpi_attention_sub', { n: data.reviewCount ?? 0 }), accent: 'var(--stage-confirm)' },
    { label: t('admin.dash.kpi_clients'), value: data.clientCount ?? 0, sub: t('admin.dash.kpi_clients_sub', { n: data.activeClientCount ?? 0 }), accent: 'var(--accent-violet)' },
  ]

  return (
    <div className="rsp-page">
      <div style={{ marginBottom: 22 }}>
        <h1 className="orivo-display" style={{ margin: 0, fontSize: 30, fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--app-ink)' }}>
          {t('admin.dash.greeting')}, {firstName}.
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--app-ink2)' }}>
          {t('admin.dash.summary', { n: data.reviewCount ?? 0, amt: formatTotals(outstanding) })}
        </p>
      </div>

      {/* KPIs */}
      <div className="rsp-grid-4" style={{ gap: 14, marginBottom: 18 }}>
        {kpis.map((s, i) => (
          <Card key={i} pad={18}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ width: 7, height: 7, borderRadius: 4, background: s.accent }} />
              <span style={{ fontSize: 12, color: 'var(--app-ink2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{s.label}</span>
            </div>
            <div className="orivo-display" style={{ fontSize: typeof s.value === 'number' ? 28 : 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--app-ink)', lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--app-ink3)', marginTop: 6 }}>{s.sub}</div>
          </Card>
        ))}
      </div>

      {/* Pipeline + revenue */}
      <div className="rsp-grid-side" style={{ gap: 14, marginBottom: 18 }}>
        <Card pad={22}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--app-ink)', letterSpacing: '-0.01em' }}>{t('admin.dash.pipeline_title')}</h3>
            <button onClick={() => navigate('/admin/projects')} style={{ background: 'transparent', border: 'none', color: 'var(--blue-600)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {t('admin.dash.viewProjects')} <Ico.arrow style={{ fontSize: 12 }} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${counts.length}, 1fr)`, gap: 12, alignItems: 'end', height: 120, marginBottom: 14 }}>
            {counts.map((c, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--app-ink)', fontVariantNumeric: 'tabular-nums' }}>{c}</div>
                <div style={{ width: '100%', height: `${Math.max((c / maxCount) * 100, 6)}%`, background: STAGES[i].color, borderRadius: '6px 6px 0 0', minHeight: 6, opacity: c ? 1 : 0.25 }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${counts.length}, 1fr)`, gap: 12 }}>
            {STAGES.map((s, i) => (
              <div key={i} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 600, color: counts[i] ? s.color : 'var(--app-ink3)', letterSpacing: '-0.005em' }}>{t('stage.' + s.key)}</div>
            ))}
          </div>
        </Card>

        <Card pad={22}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: 'var(--app-ink)', letterSpacing: '-0.01em' }}>{t('admin.dash.revenue_title')}</h3>
          {collected.map(([code, amount], i) => (
            <RevenueRow
              key={code}
              t={t}
              currency={code}
              collected={amount}
              total={totalValue[i][1]}
              outstanding={outstanding[i][1]}
            />
          ))}
          <button onClick={() => navigate('/admin/payments')} style={{
            marginTop: 18, width: '100%', padding: '9px 12px', background: 'var(--app-surface)',
            border: '1px solid var(--app-border)', borderRadius: 8, color: 'var(--app-ink)',
            fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}><Ico.card style={{ fontSize: 14 }} /> {t('admin.dash.managePayments')}</button>
        </Card>
      </div>

      {/* Attention + Activity */}
      <div className="rsp-grid-2" style={{ gap: 14 }}>
        <Card pad={0}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--app-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--app-ink)' }}>{t('admin.dash.attention_title')}</h3>
            <span style={{ fontSize: 12, color: 'var(--app-ink2)', fontWeight: 600 }}>{needsAttention.length}</span>
          </div>
          <div>
            {needsAttention.length === 0 && (
              <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--app-ink3)', textAlign: 'center' }}>{t('admin.dash.noAttention')}</div>
            )}
            {needsAttention.map((p, i) => (
              <div key={p.id} onClick={() => navigate('/admin/projects')} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '13px 20px',
                borderBottom: i < needsAttention.length - 1 ? '1px solid var(--app-border)' : 'none', cursor: 'pointer',
              }}>
                <Avatar name={p.customerName} size={34} hue={nameHue(p.customerName)} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--app-ink)', letterSpacing: '-0.005em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--app-ink2)', marginTop: 1 }}>{p.customerName}</div>
                </div>
                {p.status === 'PAUSED' && <StageBadge stage={stageIndex(stageFromStep(p.step))} status={p.status} size="sm" t={t} />}
              </div>
            ))}
          </div>
        </Card>

        <Card pad={0}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--app-border)' }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--app-ink)' }}>{t('admin.dash.activity_title')}</h3>
          </div>
          <div style={{ padding: '6px 0' }}>
            {recentActivity.length === 0 && (
              <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--app-ink3)', textAlign: 'center' }}>{t('admin.dash.noActivity')}</div>
            )}
            {recentActivity.map((a) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px' }}>
                <Avatar name={a.actorName} size={28} hue={nameHue(a.actorName)} />
                <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: 'var(--app-ink)', lineHeight: 1.4 }}>
                  <span style={{ fontWeight: 600 }}>{a.actorName}</span> <span style={{ color: 'var(--app-ink2)' }}>{activityText(a.action, t)}</span> <span style={{ color: 'var(--app-ink3)' }}>· {a.projectName}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--app-ink3)', flexShrink: 0, whiteSpace: 'nowrap' }}>{relativeTime(a.createdAt, t)}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
