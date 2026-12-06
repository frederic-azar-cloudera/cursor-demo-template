import { Cpu, ShieldCheck, Sparkles } from 'lucide-react'
import { useT } from '../../i18n'
import { useDemo } from '../../store'
import { G } from '../governance/strings'
import { S } from './strings'

/** Whether answers come from the connected model, the local engine, or the pack's sovereign model. */
export function ModelPill({ compact }: { compact?: boolean }) {
  const { p, pack } = useT()
  const mode = useDemo((s) => s.expertMode)
  const model = mode.kind === 'model'
  const sovereign = !model ? pack.spec.governance?.model : undefined
  const size = compact ? 'px-1.5 py-px text-[0.66rem]' : 'px-2.5 py-1 text-[0.72rem]'
  if (sovereign)
    return (
      <span className={`inline-flex items-center gap-1 shrink-0 rounded-full bg-ok-soft font-semibold text-[#0a7a55] ${size}`} data-testid="model-pill" data-mode="sovereign" title={`${p(sovereign.residency)} · ${p(G.zeroExternal)}`}>
        <ShieldCheck size={12} aria-hidden />
        {p(sovereign.label)}
        {!compact && <span className="font-medium opacity-80">· {p(G.zeroExternal)}</span>}
      </span>
    )
  return (
    <span className={`inline-flex items-center gap-1 shrink-0 rounded-full font-semibold ${size} ${model ? 'bg-secondary/10 text-secondary' : 'bg-surface-2 text-muted'}`} data-testid="model-pill" data-mode={mode.kind} dir="ltr">
      {model ? <Sparkles size={12} aria-hidden /> : <Cpu size={12} aria-hidden />}
      {model ? `OpenAI · ${mode.model ?? ''}`.replace(/ · $/, '') : p(S.localEngine)}
    </span>
  )
}
