import { ArrowRight, Bot, Database, EyeOff, Eye, Filter, LayoutDashboard, Link2, Lock, Radio, ShieldCheck, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Card, StatusChip } from '../components/ui'
import { ExecutiveActions } from '../features/governance/actions'
import { PersonaPicker, usePersona } from '../features/governance/persona'
import { G } from '../features/governance/strings'
import { useT } from '../i18n'
import { cellValue, personaById, recordsAt, verifyChain } from '../model/governance'
import { formatTime, MINUTE, toMs } from '../model/time'
import { fmtNumber, pick } from '../pack'
import { useDemo } from '../store'
import type { GovLineageStep } from '../types'

const LINEAGE_ICON: Record<GovLineageStep['node'], LucideIcon> = { stream: Radio, iceberg: Database, view: LayoutDashboard, ai: Bot }

function RecordsCard() {
  const { pack, p, r, t, locale } = useT()
  const persona = usePersona()
  const minute = Math.floor(useDemo((s) => s.clockMs) / MINUTE) * MINUTE
  const g = pack.spec.governance!
  const { visible, filtered, arrived } = useMemo(() => recordsAt(pack.spec, persona, minute), [pack, persona, minute])
  const limited = persona?.regionIds?.map((id) => pack.regionName(id, locale)).join(' · ')
  return (
    <Card
      testid="gov-records"
      title={
        <h2 className="section-title">
          {p(G.records)} <span className="num ms-1 text-[0.85rem] font-medium text-muted" dir="ltr">{g.records.table}</span>
        </h2>
      }
      actions={
        <span className="num text-[0.8rem] text-muted" data-testid="gov-records-count">
          {fmtNumber(visible.length, locale)} {t('ofTotal')} {fmtNumber(arrived, locale)} {p(G.arrived)} {p(G.shown)}
        </span>
      }
    >
      <p className="mb-3 text-[0.9rem] text-body">{r(g.records.label)}</p>
      <div className="mb-3 grid gap-2 md:grid-cols-2">
        <div className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-[0.85rem] ${persona?.unmask ? 'border-line bg-white' : 'border-secondary/30 bg-secondary/5'}`} data-testid="gov-mask-banner" data-masked={!persona?.unmask}>
          {persona?.unmask ? <Eye size={16} className="mt-0.5 shrink-0 text-secondary" /> : <EyeOff size={16} className="mt-0.5 shrink-0 text-secondary" />}
          <span className="font-medium text-ink">{p(persona?.unmask ? G.maskOff : G.maskOn)}</span>
        </div>
        <div className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-[0.85rem] ${limited ? 'border-secondary/30 bg-secondary/5' : 'border-line bg-white'}`} data-testid="gov-row-banner" data-filtered={filtered}>
          <Filter size={16} className="mt-0.5 shrink-0 text-secondary" />
          <span>
            <span className="font-semibold text-ink">{p(G.rowPolicy)}: </span>
            {limited ? (
              <>
                {p(G.limitedTo)} {limited}
                {filtered > 0 && (
                  <span className="num text-muted">
                    {' '}
                    · {fmtNumber(filtered, locale)} {p(G.hiddenRows)}
                  </span>
                )}
              </>
            ) : (
              p(G.allRows)
            )}
          </span>
        </div>
      </div>
      {visible.length ? (
        <div className="scroll-thin max-h-[26rem] overflow-auto">
          <table className="w-full text-[0.84rem]" data-testid="gov-records-table">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-line text-[0.74rem] text-muted">
                <th className="py-2 pe-3 text-start font-medium">{p(G.received)}</th>
                <th className="pe-3 text-start font-medium">{t('region')}</th>
                {g.records.columns.map((c) => (
                  <th key={c.id} className="pe-3 text-start font-medium">
                    <span className="inline-flex items-center gap-1">
                      {c.pii && <Lock size={11} aria-hidden />}
                      {p(c.label)}
                    </span>
                  </th>
                ))}
                <th className="text-start font-medium">{p(G.urgency)}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id} className="fade-up border-b border-line/60 align-top last:border-0" data-testid={`gov-row-${row.id}`} data-region={row.regionId}>
                  <td className="py-2 pe-3 text-muted">
                    <span className="num">{formatTime(toMs(row.at), locale)}</span>
                  </td>
                  <td className="py-2 pe-3 text-body">{pack.regionName(row.regionId, locale)}</td>
                  {g.records.columns.map((c) => {
                    const v = cellValue(row, c, persona)
                    const text = typeof v.text === 'string' ? v.text : pick(v.text, locale)
                    return (
                      <td key={c.id} className={`py-2 pe-3 ${c.pii ? 'whitespace-nowrap' : 'text-body'}`} data-testid={c.pii ? `gov-cell-${row.id}-${c.id}` : undefined} data-masked={v.masked || undefined}>
                        <span className={`${c.pii && c.pii !== 'name' ? 'num' : ''} ${v.masked ? 'rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.78rem] text-muted' : ''}`} dir={c.pii === 'name' ? 'auto' : undefined}>
                          {text}
                        </span>
                      </td>
                    )
                  })}
                  <td className="py-2">
                    <StatusChip status={row.urgency} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-6 text-center text-[0.9rem] text-muted">{p(G.noRecords)}</p>
      )}
    </Card>
  )
}

function LineageCard() {
  const { pack, p, r } = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const steps = pack.spec.governance!.lineage
  return (
    <Card title={p(G.lineage)} testid="gov-lineage" actions={
      <button type="button" className="btn btn-ghost !py-1.5 !text-[0.8rem]" onClick={() => navigate({ pathname: '/architecture', search: location.search })} data-testid="gov-lineage-open">
        <Link2 size={14} /> {p(G.playLineage)}
      </button>
    }>
      <p className="mb-3 text-[0.85rem] text-muted">{p(G.lineageHint)}</p>
      <ol className="grid gap-2 md:grid-cols-4">
        {steps.map((s, i) => {
          const Icon = LINEAGE_ICON[s.node]
          return (
            <li key={i} className="relative rounded-2xl border border-line bg-surface/60 p-3" data-testid={`gov-lineage-${s.node}`}>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <Icon size={16} />
                </span>
                <span className="text-[0.88rem] font-semibold leading-tight text-ink">{r(s.label)}</span>
              </div>
              <p className="mt-2 text-[0.78rem] leading-snug text-body">{r(s.detail)}</p>
              {i < steps.length - 1 && <ArrowRight size={16} className="absolute -end-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white text-muted md:block rtl:rotate-180" aria-hidden />}
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function PoliciesCard() {
  const { pack, p, r } = useT()
  return (
    <Card title={p(G.policies)} testid="gov-policies">
      <ul className="space-y-2">
        {pack.spec.governance!.policies.map((x) => (
          <li key={x.id} className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-3 py-2.5" data-testid={`gov-policy-${x.id}`}>
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-secondary" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{r(x.label)}</span>
                <span className="chip bg-surface-2 text-muted" dir="ltr">
                  {x.engine === 'ranger' ? 'Apache Ranger' : 'Apache Atlas'}
                </span>
              </div>
              <p className="mt-0.5 text-[0.8rem] text-body">{r(x.text)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function AuditLog({ limit }: { limit?: number }) {
  const { pack, p, locale } = useT()
  const audit = useDemo((s) => s.audit)
  const ok = useMemo(() => verifyChain(audit), [audit])
  const rows = [...audit].reverse().slice(0, limit)
  return (
    <Card
      testid="gov-audit"
      title={p(G.audit)}
      actions={
        <span className={`chip ${ok ? 'bg-ok-soft text-[#0a7a55]' : 'bg-critical-soft text-critical'}`} data-testid="gov-audit-chain" data-ok={ok}>
          <ShieldCheck size={12} aria-hidden /> {p(ok ? G.chainOk : G.chainBroken)}
        </span>
      }
    >
      <p className="mb-3 text-[0.8rem] text-muted">{p(G.auditHint)}</p>
      {rows.length ? (
        <div className="scroll-thin max-h-[24rem] overflow-auto">
          <table className="w-full text-[0.8rem]" data-testid="gov-audit-table">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-line text-[0.72rem] text-muted">
                <th className="py-2 pe-3 text-start font-medium">{p(G.when)}</th>
                <th className="pe-3 text-start font-medium">{p(G.who)}</th>
                <th className="pe-3 text-start font-medium">{p(G.what)}</th>
                <th className="pe-3 text-start font-medium">{p(G.object)}</th>
                <th className="text-start font-medium">{p(G.hash)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.seq} className="border-b border-line/60 align-top last:border-0" data-testid={`gov-audit-${e.seq}`}>
                  <td className="py-1.5 pe-3 text-muted">
                    <span className="num">{formatTime(e.atMs, locale)}</span>
                  </td>
                  <td className="py-1.5 pe-3 font-medium text-ink">
                    {p(personaById(pack.spec, e.personaId)?.name)}
                  </td>
                  <td className="py-1.5 pe-3 text-body">{pick(e.action, locale)}</td>
                  <td className="py-1.5 pe-3 text-muted">
                    <span className="num">{e.object}</span>
                  </td>
                  <td className="py-1.5 font-mono text-[0.72rem] text-muted" title={`${e.prev} → ${e.hash}`}>
                    <span className="num">{e.hash}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-4 text-center text-[0.85rem] text-muted">{p(G.noAudit)}</p>
      )}
    </Card>
  )
}

export function GovernancePage() {
  const { pack, p } = useT()
  const persona = usePersona()
  const table = pack.spec.governance?.records.table
  useEffect(() => {
    if (table) useDemo.getState().logAudit({ en: 'Queried governed records', ar: 'استعلام عن السجلات المحكومة' }, table)
  }, [table, persona?.id])
  if (!pack.spec.governance) return null
  return (
    <div className="space-y-5 p-6" data-testid="governance-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[52rem]">
          <h1 className="text-[clamp(1.9rem,2.3vw,2.5rem)] font-semibold leading-tight tracking-tight text-ink">{p(G.title)}</h1>
          <p className="mt-1 text-[1rem] text-muted">{p(G.subtitle)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[0.75rem] font-semibold text-muted">{p(G.viewingAs)}</span>
          <PersonaPicker />
          {persona && (
            <span className="text-[0.78rem] text-muted" data-testid="gov-clearance">
              {p(G.clearance)}: <span className="font-semibold text-ink">{p(persona.clearance)}</span>
            </span>
          )}
        </div>
      </div>
      <RecordsCard />
      <LineageCard />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={p(G.actions)} testid="gov-actions">
          <p className="mb-3 text-[0.85rem] text-muted">{p(G.actionsHint)}</p>
          <ExecutiveActions />
        </Card>
        <PoliciesCard />
      </div>
      <AuditLog />
    </div>
  )
}
