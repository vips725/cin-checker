import { cn } from '../../lib/utils'
export const Card = ({ className, ...p }) => <div className={cn('rounded-2xl border border-[#dce5ec] bg-white shadow-[0_1px_2px_rgba(11,59,94,.05),0_10px_30px_-18px_rgba(11,59,94,.25)]', className)} {...p} />
