import { BookMarked, ScrollText, X } from 'lucide-react'
import { useEffect } from 'react'
import { useT } from '../../i18n'
import { formatDate, toMs } from '../../model/time'
import { useDemo } from '../../store'
import type { GovDocument } from '../../types'
import { G } from './strings'

export function useDocuments(ids: string[] | undefined): GovDocument[] {
  const { pack } = useT()
  const docs = pack.spec.governance?.documents ?? []
  return (ids ?? []).map((id) => docs.find((d) => d.id === id)).filter((d): d is GovDocument => !!d)
}

/** Inspectable citation chips under an answer or action. */
export function CitationChips({ ids, compact }: { ids?: string[]; compact?: boolean }) {
  const { p } = useT()
  const docs = useDocuments(ids)
  if (!docs.length) return null
  return (
    <div className={compact ? 'mt-1.5' : 'mt-3'} data-testid="citations">
      {!compact && <div className="mb-1 text-[0.7rem] font-semibold text-muted">{p(G.citations)}</div>}
      <div className="flex flex-wrap gap-1.5">
        {docs.map((d, i) => (
          <button
            key={d.id}
            type="button"
            onClick={() => useDemo.getState().openCitation(d.id)}
            className="inline-flex items-center gap-1.5 rounded-full border border-secondary/30 bg-white px-2.5 py-0.5 text-[0.74rem] font-semibold text-secondary hover:bg-secondary/10"
            data-testid={`citation-${d.id}`}
          >
            <span className="num rounded-full bg-secondary/10 px-1.5 text-[0.66rem]">{i + 1}</span>
            {p(d.ref)}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Side drawer with the cited document's excerpt. */
export function CitationDrawer() {
  const { pack, p, r, locale, t } = useT()
  const id = useDemo((s) => s.citationId)
  const doc = pack.spec.governance?.documents.find((d) => d.id === id)
  useEffect(() => {
    if (!doc) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && useDemo.getState().openCitation(undefined)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doc])
  if (!doc) return null
  const close = () => useDemo.getState().openCitation(undefined)
  return (
    <div className="fixed inset-0 z-[85] flex justify-end bg-brand/30" onClick={close}>
      <aside role="dialog" aria-modal="true" aria-label={p(doc.ref)} className="fade-up flex h-full w-full max-w-[30rem] flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} data-testid="citation-drawer">
        <header className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-secondary to-brand text-white">
            <ScrollText size={20} />
          </div>
          <div className="me-auto min-w-0">
            <div className="eyebrow">{p(doc.ref)}</div>
            <h2 className="text-[1.2rem] font-semibold leading-snug text-ink">{r(doc.title)}</h2>
            <div className="num mt-0.5 text-[0.8rem] text-muted">
              {p(G.dated)} {formatDate(toMs(doc.date), locale)}
            </div>
          </div>
          <button type="button" onClick={close} className="text-muted hover:text-ink" aria-label={t('close')} data-testid="citation-close">
            <X size={18} />
          </button>
        </header>
        <div className="scroll-thin flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <blockquote className="rounded-2xl border-s-4 border-secondary bg-surface px-4 py-3 text-[0.95rem] leading-relaxed text-body" data-testid="citation-excerpt">
            {r(doc.excerpt)}
          </blockquote>
          <div className="flex items-center gap-2 text-[0.8rem] text-muted">
            <BookMarked size={14} aria-hidden />
            {p(G.knowledgeBase)}
          </div>
          <p className="text-[0.75rem] text-muted">{p(G.synthetic)}</p>
        </div>
      </aside>
    </div>
  )
}
