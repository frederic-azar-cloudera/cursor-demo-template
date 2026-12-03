import { CheckCircle2, Gavel, Lock } from 'lucide-react'
import { useT } from '../../i18n'
import { formatTime } from '../../model/time'
import { renderText } from '../../pack'
import { useDemo } from '../../store'
import type { GovAction } from '../../types'
import { CitationChips } from './citations'
import { usePersona } from './persona'
import { G } from './strings'

/** The executive action last taken on an incident, if any. */
export function useIncidentOutcome(incidentId: string | undefined): { action: GovAction; atMs: number } | undefined {
  const { pack } = useT()
  const o = useDemo((s) => (incidentId ? s.incidentOverrides[incidentId] : undefined))
  const action = o && pack.spec.governance?.actions.find((a) => a.id === o.actionId)
  return action && o ? { action, atMs: o.atMs } : undefined
}

export function OutcomeChip({ incidentId }: { incidentId: string }) {
  const { r, locale } = useT()
  const o = useIncidentOutcome(incidentId)
  if (!o) return null
  return (
    <span className="chip mt-1.5 bg-ok-soft text-[#0a7a55]" data-testid={`incident-outcome-${incidentId}`}>
      <CheckCircle2 size={12} aria-hidden />
      {r(o.action.outcome)} · <span className="num">{formatTime(o.atMs, locale)}</span>
    </span>
  )
}

/** Buttons for the executive actions on one incident, or on every incident when none is given. */
export function ExecutiveActions({ incidentId }: { incidentId?: string }) {
  const { pack, p, r } = useT()
  const persona = usePersona()
  const taken = useDemo((s) => s.actionsTaken)
  const actions = (pack.spec.governance?.actions ?? []).filter((a) => !incidentId || a.incidentId === incidentId)
  if (!actions.length || !persona) return null
  const allowedNames = (a: GovAction) => a.personaIds.map((id) => pack.spec.governance!.personas.find((x) => x.id === id)).filter((x) => !!x).map((x) => p(x!.name))
  return (
    <ul className="space-y-2.5" data-testid="executive-actions">
      {actions.map((a) => {
        const allowed = a.personaIds.includes(persona.id)
        const done = a.id in taken
        return (
          <li key={a.id} className="rounded-2xl border border-line bg-white p-3.5" data-testid={`gov-action-${a.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <Gavel size={18} className="shrink-0 text-secondary" aria-hidden />
              <div className="me-auto min-w-0">
                <div className="font-semibold text-ink">{r(a.label)}</div>
                <div className="text-[0.78rem] text-muted">
                  {p(G.status)}: {r(a.outcome)}
                </div>
              </div>
              {allowed ? (
                <button
                  type="button"
                  className={`btn ${done ? 'btn-ghost' : 'btn-primary'} !py-1.5`}
                  onClick={() => {
                    const s = useDemo.getState()
                    s.takeAction(a.id, a.incidentId, renderText(pack, a.label))
                    s.showToast(G.actionRecorded)
                  }}
                  data-testid={`gov-action-run-${a.id}`}
                >
                  {done ? <CheckCircle2 size={15} /> : <Gavel size={15} />} {p(done ? G.done : G.run)}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-[0.75rem] font-semibold text-muted" data-testid={`gov-action-locked-${a.id}`}>
                  <Lock size={12} aria-hidden />
                  {p(G.requires)} {allowedNames(a).join(' · ')}
                </span>
              )}
            </div>
            <CitationChips ids={a.cites} compact />
          </li>
        )
      })}
    </ul>
  )
}
