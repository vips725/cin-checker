import { cn } from '../../lib/utils'
export function Badge({ className, tone='neutral', ...p }) {
  const tones = {
    valid:'bg-[#e2f4ec] text-[#0a6a4d] border-[#b7e3d0]',
    invalid:'bg-[#fdecec] text-[#b3261e] border-[#f5c6c2]',
    warn:'bg-[#fdf3e0] text-[#8a5a00] border-[#f0ddae]',
    neutral:'bg-[#eef3f7] text-[#35566e] border-[#d7e2ea]',
    navy:'bg-[#0b3b5e] text-white border-[#0b3b5e]',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)} {...p} />
}
