import { cn } from '../../lib/utils'
export function Button({ className, variant='default', ...p }) {
  const styles = {
    default:'bg-[#0b3b5e] text-white hover:bg-[#0e4a76] shadow-sm',
    accent:'bg-[#0e7c5b] text-white hover:bg-[#0a6a4d] shadow-sm',
    outline:'border border-[#cbd8e2] bg-white text-[#123a56] hover:bg-[#eef4f8]',
    ghost:'text-[#35566e] hover:bg-[#e8eff4]',
  }
  return <button className={cn('inline-flex items-center justify-center gap-2 rounded-lg px-4 h-10 text-sm font-semibold transition-all active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7c5b]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer', styles[variant], className)} {...p} />
}
