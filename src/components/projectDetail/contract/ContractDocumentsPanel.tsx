import { useState, type ReactNode } from 'react'
import { projectsApi } from '../../../api/projects'
import type { ProjectDetailResponse } from '../../../api/types'
import { documentKey, documentStatusKey, selectedDocument } from '../../../data/contractDocuments'
import type { TFn } from '../../../data/i18n'
import { useAsync } from '../../../hooks/useAsync'
import { LoadError } from '../../LoadError'
import { Card } from '../../shared'
import { EmptyState, Pill } from '../../ui'
import { parseServerDate } from '../../../data/serverDate'
import { formatUiDate } from '../../../data/utils'
import { ContractPanel } from '../ContractPanel'
import { AppendixDocumentPane } from './AppendixDocumentPane'
import { ContractDocumentList } from './ContractDocumentList'
import { DOCUMENT_STATUS_TONE } from './documentTone'

interface Props {
  project: ProjectDetailResponse
  /** The customer owner gets the signer and signing panel. */
  isOwner: boolean
  t: TFn
  onChanged: () => void
  /** Admin actions of the contract steps (shown with the main contract). */
  children?: ReactNode
  /** UI v2 look (customer screen). */
  v2?: boolean
}

/** The Contract tab (US-61): every contract document with its signing status, and the one chosen. */
export function ContractDocumentsPanel({ project, isOwner, t, onChanged, children, v2 }: Props) {
  const { data, loading, error, refetch } = useAsync(
    () => projectsApi.contractDocuments(project.id),
    // Another step or signature changes the statuses.
    [project.id, project.step, project.contractAvailable, project.identityVerifiedAt],
  )
  const [chosen, setChosen] = useState<string | null>(null)
  const contract = (
    <ContractPanel v2={v2} project={project} isOwner={isOwner} t={t} onChanged={onChanged}>
      {children}
    </ContractPanel>
  )

  if (loading && !data) {
    return v2 ? (
      <div role="status" className="v2-card v2-card-pad text-center text-v2-sm text-v2-ink3">
        {t('common.loading')}
      </div>
    ) : (
      <Card pad={24}>
        <div role="status" className="text-center text-[13px] text-(--app-ink3)">
          {t('common.loading')}
        </div>
      </Card>
    )
  }
  if (error || !data) {
    return v2 ? (
      <div className="v2-card">
        <LoadError t={t} message={t('contractDocs.loadError')} onRetry={refetch} />
      </div>
    ) : (
      <Card pad={0}>
        <LoadError t={t} message={t('contractDocs.loadError')} onRetry={refetch} />
      </Card>
    )
  }
  // No document yet: the empty and generating states, and the admin generate action.
  if (data.length === 0) return contract

  const doc = selectedDocument(data, chosen)
  if (!doc) return contract
  const key = documentKey(doc)
  const changed = () => {
    refetch()
    onChanged()
  }

  if (v2) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {project.step === 'CONFIRM_CONTRACT_GENERATING' && (
          <div role="status" className="v2-card v2-card-pad text-v2-sm text-v2-ink">
            {t('projectTabs.contractGenerating')}
          </div>
        )}
        <div className="flex flex-wrap items-start gap-5">
          <div className="min-w-0 flex-[1_1_300px]">
            <ContractDocumentList v2 docs={data} selected={key} onSelect={setChosen} t={t} />
          </div>
          <section
            className="flex min-w-0 flex-[999_1_520px] flex-col gap-4"
            data-testid="contract-document"
          >
            <div className="v2-card v2-card-pad flex flex-wrap items-center gap-5">
              <div className="min-w-0 flex-[1_1_280px]">
                <div className="text-v2-xs font-semibold tracking-wider text-v2-ink3 uppercase">
                  {t('detail.contractInfo.number')}
                </div>
                <div className="my-0.5 mb-2 text-lg font-bold tracking-tight wrap-anywhere text-v2-ink">
                  {doc.code ?? t('contractDocs.main')}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-v2-sm text-v2-ink3">
                  {doc.generatedAt && (
                    <span>
                      {t('projectDetail.contract.created', {
                        date: formatUiDate(parseServerDate(doc.generatedAt), t),
                      })}
                    </span>
                  )}
                  <Pill tone={DOCUMENT_STATUS_TONE[doc.status]}>{t(documentStatusKey(doc))}</Pill>
                </div>
              </div>
            </div>
            {doc.type === 'CONTRACT' ? (
              contract
            ) : doc.changeRequestId ? (
              <AppendixDocumentPane
                key={doc.changeRequestId}
                crId={doc.changeRequestId}
                projectId={project.id}
                area={isOwner ? 'app' : 'admin'}
                t={t}
                onChanged={changed}
              />
            ) : (
              <EmptyState title={t('projectDetail.contract.empty')} />
            )}
          </section>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {project.step === 'CONFIRM_CONTRACT_GENERATING' && (
        <div
          role="status"
          className="rounded-lg border border-(--app-border) bg-(--app-surface) px-4 py-3 text-[13px] text-(--app-ink)"
        >
          {t('projectTabs.contractGenerating')}
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <ContractDocumentList docs={data} selected={key} onSelect={setChosen} t={t} />
        <div className="min-w-0" data-testid="contract-document">
          {doc.type === 'CONTRACT' ? (
            contract
          ) : doc.changeRequestId ? (
            <AppendixDocumentPane
              key={doc.changeRequestId}
              crId={doc.changeRequestId}
              projectId={project.id}
              area={isOwner ? 'app' : 'admin'}
              t={t}
              onChanged={changed}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
