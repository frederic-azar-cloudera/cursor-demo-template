import type { DemoSpec, GovPersona, GovRow, PiiKind } from '../types'
import { toMs } from './time'

export interface AuditEntry {
  seq: number
  atMs: number
  personaId: string
  /** Plain text in the locale it was recorded in, or a bilingual pair from the pack. */
  action: { en: string; ar?: string }
  object: string
  hash: string
  prev: string
}

export const GENESIS = '00000000'

/** Masks a personal value the way the access policy does: IDs keep the last four digits, phones are redacted, names keep an initial. */
export function maskValue(value: string, kind: PiiKind): string {
  if (kind === 'id') {
    const digits = value.replace(/\D/g, '')
    return `${'X'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`
  }
  if (kind === 'phone') return '[REDACTED]'
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${[...w][0]}${'*'.repeat(Math.max(2, [...w].length - 1))}`)
    .join(' ')
}

export function personaById(spec: DemoSpec, id: string | undefined): GovPersona | undefined {
  const g = spec.governance
  if (!g) return undefined
  return g.personas.find((p) => p.id === id) ?? g.personas.find((p) => p.id === g.defaultPersonaId) ?? g.personas[0]
}

export function canSeeRegion(persona: GovPersona | undefined, regionId: string): boolean {
  return !persona?.regionIds || persona.regionIds.includes(regionId)
}

/** Records that have arrived by the clock, newest first, split into those the persona may and may not see. */
export function recordsAt(spec: DemoSpec, persona: GovPersona | undefined, clockMs: number): { visible: GovRow[]; filtered: number; arrived: number } {
  const rows = (spec.governance?.records.rows ?? []).filter((r) => toMs(r.at) <= clockMs).sort((a, b) => toMs(b.at) - toMs(a.at))
  const visible = rows.filter((r) => canSeeRegion(persona, r.regionId))
  return { visible, filtered: rows.length - visible.length, arrived: rows.length }
}

export function cellValue(row: GovRow, column: { id: string; pii?: PiiKind }, persona: GovPersona | undefined): { text: string | { en: string; ar?: string }; masked: boolean } {
  const v = row.values[column.id] ?? ''
  if (column.pii && typeof v === 'string' && !persona?.unmask) return { text: maskValue(v, column.pii), masked: true }
  return { text: v, masked: false }
}

/** Short FNV-1a digest, so each audit entry is chained to the one before it. */
export function digest(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export function chainEntry(prev: AuditEntry | undefined, e: Omit<AuditEntry, 'seq' | 'hash' | 'prev'>): AuditEntry {
  const prevHash = prev?.hash ?? GENESIS
  const seq = (prev?.seq ?? 0) + 1
  return { ...e, seq, prev: prevHash, hash: digest(`${prevHash}|${seq}|${e.atMs}|${e.personaId}|${e.action.en}|${e.object}`) }
}

/** Whether every entry still points at the hash of the one before it. */
export function verifyChain(entries: AuditEntry[]): boolean {
  let prev: AuditEntry | undefined
  for (const e of entries) {
    const expect = chainEntry(prev, { atMs: e.atMs, personaId: e.personaId, action: e.action, object: e.object })
    if (expect.hash !== e.hash || expect.prev !== e.prev) return false
    prev = e
  }
  return true
}

/** Regions an answer draws on, from its {site.ID} and {region.ID} placeholders, that the persona may not see. */
export function withheldRegions(spec: DemoSpec, persona: GovPersona | undefined, texts: { en: string; ar?: string }[]): string[] {
  if (!persona?.regionIds) return []
  const out = new Set<string>()
  for (const t of texts)
    for (const m of `${t.en} ${t.ar ?? ''}`.matchAll(/\{(site|region)\.([A-Za-z0-9_-]+)\}/g)) {
      const region = m[1] === 'region' ? m[2] : spec.sites.find((s) => s.id === m[2])?.regionId
      if (region && !persona.regionIds.includes(region)) out.add(region)
    }
  return [...out]
}

export function seedAudit(spec: DemoSpec): AuditEntry[] {
  const out: AuditEntry[] = []
  for (const s of spec.governance?.audit ?? []) out.push(chainEntry(out.at(-1), { atMs: toMs(s.at), personaId: s.personaId, action: s.action, object: s.object }))
  return out
}
