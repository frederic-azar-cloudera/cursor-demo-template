import { Lock, ShieldCheck } from 'lucide-react'
import { useEffect } from 'react'
import { Segmented } from '../../components/ui'
import { useT } from '../../i18n'
import { personaById } from '../../model/governance'
import { useDemo } from '../../store'
import type { GovPersona } from '../../types'
import { G } from './strings'

export function usePersona(): GovPersona | undefined {
  const { pack } = useT()
  const id = useDemo((s) => s.personaId)
  return personaById(pack.spec, id)
}

/** Follows `?persona=` in the route, so a link that changes only the hash still switches the viewer. */
export function usePersonaFromUrl(search: string) {
  const { pack } = useT()
  const asked = new URLSearchParams(search).get('persona')
  useEffect(() => {
    if (asked && personaById(pack.spec, asked)) useDemo.getState().setPersona(asked)
  }, [asked, pack])
}

/** Top-bar persona switch; each press moves to the next persona and is audited. */
export function PersonaSwitch() {
  const { pack, p } = useT()
  const persona = usePersona()
  const g = pack.spec.governance
  if (!g || !persona) return null
  const next = g.personas[(g.personas.indexOf(persona) + 1) % g.personas.length]
  const Icon = persona.unmask ? ShieldCheck : Lock
  return (
    <button
      type="button"
      className="btn btn-ghost !gap-2 !px-2 min-[1500px]:!px-3"
      onClick={() => useDemo.getState().setPersona(next.id)}
      title={`${p(G.viewingAs)}: ${p(persona.name)} · ${p(persona.clearance)}`}
      aria-label={`${p(G.persona)}: ${p(persona.name)}`}
      data-testid="persona-switch"
      data-persona={persona.id}
    >
      <Icon size={16} className={persona.unmask ? 'text-secondary' : 'text-muted'} aria-hidden />
      <span className="hidden max-w-[10rem] truncate text-[0.82rem] font-semibold min-[1500px]:inline">{p(persona.name)}</span>
    </button>
  )
}

/** Full persona picker for the governance page. */
export function PersonaPicker() {
  const { pack, p } = useT()
  const persona = usePersona()
  const g = pack.spec.governance
  if (!g || !persona) return null
  return (
    <Segmented<string>
      ariaLabel={p(G.persona)}
      value={persona.id}
      onChange={(id) => useDemo.getState().setPersona(id)}
      testid="persona-select"
      options={g.personas.map((x) => ({ value: x.id, label: p(x.name) }))}
    />
  )
}
