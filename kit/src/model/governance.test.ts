import { describe, expect, it } from 'vitest'
import water from '../../../samples/water/demo-spec.json'
import { definePack, render } from '../pack'
import type { DemoSpec } from '../types'
import { governanceFixture } from './governance.fixture'
import { canSeeRegion, cellValue, chainEntry, maskValue, recordsAt, verifyChain, withheldRegions, type AuditEntry } from './governance'
import { toMs } from './time'

describe('masking', () => {
  it('keeps the last four digits of an ID and redacts phones', () => {
    expect(maskValue('1098763712', 'id')).toBe('XXXXXX3712')
    expect(maskValue('+966 50 123 4567', 'phone')).toBe('[REDACTED]')
    expect(maskValue('Noura Saleh', 'name')).toBe('N. S.')
    expect(maskValue('فهد ن.', 'name')).toBe('ف. ن.')
  })

  it('masks personal cells only for personas without unmask', () => {
    const spec = structuredClone(water) as DemoSpec
    const g = governanceFixture(spec)
    const row = g.records.rows[0]
    expect(cellValue(row, g.records.columns[0], g.personas[0])).toEqual({ text: 'XXXXXX3712', masked: true })
    expect(cellValue(row, g.records.columns[0], g.personas[1])).toEqual({ text: '1098763712', masked: false })
    expect(cellValue(row, g.records.columns[2], g.personas[0]).masked).toBe(false)
  })
})

describe('row-level filtering', () => {
  it('shows only arrived rows in the persona regions', () => {
    const spec = structuredClone(water) as DemoSpec
    spec.governance = governanceFixture(spec)
    definePack(spec)
    const [analyst, advisor] = spec.governance.personas
    const at = toMs('12:00')
    expect(recordsAt(spec, analyst, at)).toMatchObject({ arrived: 2, filtered: 1, visible: [{ id: 'r1' }] })
    expect(recordsAt(spec, advisor, at).visible.map((r) => r.id)).toEqual(['r2', 'r1'])
    expect(canSeeRegion(analyst, spec.regions[1].id)).toBe(false)
  })
})

describe('audit chain', () => {
  it('links each entry to the one before and detects tampering', () => {
    const entries: AuditEntry[] = []
    for (const n of [1, 2, 3]) entries.push(chainEntry(entries.at(-1), { atMs: n * 1000, personaId: 'advisor', action: { en: `Step ${n}` }, object: 'x' }))
    expect(entries[1].prev).toBe(entries[0].hash)
    expect(verifyChain(entries)).toBe(true)
    const tampered = entries.map((e, i) => (i === 1 ? { ...e, object: 'y' } : e))
    expect(verifyChain(tampered)).toBe(false)
  })
})

describe('document placeholders', () => {
  it('renders {doc.ID} as the document reference', () => {
    const spec = structuredClone(water) as DemoSpec
    spec.governance = governanceFixture(spec)
    const pack = definePack(spec)
    expect(render(pack, 'Under {doc.d1}', 'en')).toBe('Under Directive 1-A')
    expect(render(pack, 'بموجب {doc.d1}', 'ar')).toBe('بموجب التوجيه 1-A')
  })
})

describe('assistant row-level policy', () => {
  it('names the regions an answer draws on outside the persona regions', () => {
    const spec = structuredClone(water) as DemoSpec
    spec.governance = governanceFixture(spec)
    const [analyst, advisor] = spec.governance.personas
    const other = spec.sites.find((s) => s.regionId !== analyst.regionIds![0])!
    const texts = [{ en: `Look at {site.${other.id}} and {region.${analyst.regionIds![0]}}` }]
    expect(withheldRegions(spec, analyst, texts)).toEqual([other.regionId])
    expect(withheldRegions(spec, advisor, texts)).toEqual([])
  })
})
