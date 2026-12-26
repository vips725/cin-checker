import { useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  ShieldCheck, Building2, Landmark, Download, Copy, Check, Sparkles,
  Eraser, CircleCheck, CircleX, TriangleAlert, FileSearch, Lock,
  ArrowRight, ListChecks, Scale,
} from 'lucide-react'
import { parseList, toCSV } from './lib/parser.js'
import { Button } from './components/ui/button.jsx'
import { Badge } from './components/ui/badge.jsx'
import { Card } from './components/ui/card.jsx'
import { cn } from './lib/utils.js'

const SAMPLE = `L17110MH1973PLC019786
U72900KA2015PTC123456
AAA-1234
u74999mh2018ptc123456
U72900ZZ2015XYZ123456
AAB9032
L72900DL2099PLC000001
not-a-cin`

const SEG_COLORS = ['#0b3b5e','#2563eb','#0e7c5b','#b45309','#7c3aed','#475569']

function SegmentBreakdown({ segments }) {
  if (!segments?.length) return null
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Number breakdown">
      {segments.map((s, i) => (
        <div key={s.label} title={`${s.label}: ${s.meaning}`}
          className={cn('rounded-lg border px-2 py-1 text-center min-w-[52px]',
            s.ok ? 'bg-white border-[#dce5ec]' : 'bg-[#fdecec] border-[#f5c6c2]')}>
          <div className="font-mono text-[13px] font-bold tracking-wide"
            style={{ color: s.ok ? SEG_COLORS[i % SEG_COLORS.length] : '#b3261e' }}>{s.value}</div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-[#6b8296]">{s.label}</div>
        </div>
      ))}
    </div>
  )
}

function ResultCard({ r, index }) {
  const reduce = useReducedMotion()
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.3 }}
      className={cn('rounded-2xl border bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,59,94,.05)]',
        r.valid ? 'border-[#dce5ec]' : 'border-[#f0c9c5]')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[15px] sm:text-base font-bold break-all text-[#0b2c46]">{r.value || r.raw}</span>
            {r.valid
              ? <Badge tone="valid"><CircleCheck size={13}/> Valid format</Badge>
              : <Badge tone="invalid"><CircleX size={13}/> Invalid</Badge>}
            <Badge tone="neutral">{r.kind === 'LLP' ? <><Landmark size={12}/> LLP</> : <><Building2 size={12}/> Company</>}</Badge>
            {r.duplicateOf && <Badge tone="warn">Duplicate of line {r.duplicateOf}</Badge>}
          </div>
          {r.raw !== r.value && <p className="mt-1 text-xs text-[#6b8296]">You entered: <span className="font-mono">{r.raw}</span></p>}
        </div>
        <span className="text-xs font-medium text-[#93a8ba]">Line {r.line}</span>
      </div>

      <div className="mt-4"><SegmentBreakdown segments={r.segments} /></div>

      <dl className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-sm">
        {[
          ['Entity', r.fields.entity], ['Listed / Unlisted', r.fields.listing],
          ['State', r.fields.state], ['Year of incorporation', r.fields.year],
          ...(r.kind === 'Company' ? [['Company type', r.fields.type], ['Industry (NIC)', r.fields.industry]] : [['Company type', r.fields.type]]),
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#7d95ab]">{k}</dt>
            <dd className="mt-0.5 font-medium text-[#16344c] leading-snug">{v || '—'}</dd>
          </div>
        ))}
      </dl>

      {(r.errors?.length > 0 || r.warnings?.length > 0 || r.notes?.length > 0) && (
        <ul className="mt-4 space-y-1.5 text-sm">
          {r.errors?.map(e => (
            <li key={e} className="flex gap-2 text-[#b3261e]"><CircleX size={16} className="mt-0.5 shrink-0"/><span>{e}</span></li>
          ))}
          {r.warnings?.map(w => (
            <li key={w} className="flex gap-2 text-[#8a5a00]"><TriangleAlert size={16} className="mt-0.5 shrink-0"/><span>{w}</span></li>
          ))}
          {r.notes?.map(n => (
            <li key={n} className="flex gap-2 text-[#5b7489]"><Check size={16} className="mt-0.5 shrink-0 text-[#0e7c5b]"/><span>{n}</span></li>
          ))}
        </ul>
      )}
    </motion.article>
  )
}

export default function App() {
  const [input, setInput] = useState('')
  const [checked, setChecked] = useState(null) // null = not checked yet
  const [copied, setCopied] = useState(false)
  const reduce = useReducedMotion()

  const results = useMemo(() => checked ?? [], [checked])
  const stats = useMemo(() => ({
    total: results.length,
    valid: results.filter(r => r.valid).length,
    invalid: results.filter(r => !r.valid).length,
    companies: results.filter(r => r.kind === 'Company').length,
    llps: results.filter(r => r.kind === 'LLP').length,
  }), [results])

  const runCheck = (text = input) => setChecked(parseList(text))
  const loadSample = () => { setInput(SAMPLE); setChecked(parseList(SAMPLE)) }
  const clear = () => { setInput(''); setChecked(null) }

  const downloadCSV = () => {
    const blob = new Blob([toCSV(results)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'cin-llpin-check.csv'; a.click()
    URL.revokeObjectURL(a.href)
  }
  const copySummary = async () => {
    const text = results.map(r =>
      `${r.value}\t${r.valid ? 'VALID' : 'INVALID'}\t${r.kind}\t${r.fields.listing}\t${r.fields.state}\t${r.fields.year}\t${r.fields.type}`).join('\n')
    await navigator.clipboard.writeText(text)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#dce5ec]/80 bg-[#f6f8f7]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5">
            <span className="grid place-items-center size-9 rounded-[10px] bg-[#0b3b5e] text-[#7ee2b8]">
              <ShieldCheck size={20} />
            </span>
            <span className="leading-tight">
              <span className="block font-serif text-lg font-bold text-[#0b2c46]">CIN Checker</span>
              <span className="block text-[11px] font-medium tracking-wide text-[#6b8296] -mt-0.5">CIN &amp; LLPIN VALIDATOR</span>
            </span>
          </a>
          <div className="hidden sm:flex items-center gap-2 text-sm text-[#35566e]">
            <Badge tone="valid"><Lock size={12}/> Private — runs in your browser</Badge>
            <Badge tone="neutral">Free · No sign-up</Badge>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-[#0b3b5e] text-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-20">
            <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <p className="text-sm font-semibold tracking-wide text-[#7ee2b8]">FOR CAs, LAWYERS &amp; BUSINESS OWNERS</p>
              <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.05] max-w-3xl">
                Is that company number<br className="hidden sm:block"/> actually valid?
              </h1>
              <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-[#c7d9e6]">
                Paste CINs and LLPINs — one per line, as many as you like. We check the format,
                decode listing status, state, incorporation year and company type, and tell you
                exactly what is wrong with the ones that fail.
              </p>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#a9c4d8]">
                <span className="flex items-center gap-1.5"><ListChecks size={16} className="text-[#7ee2b8]"/> Bulk lists, 100+ at once</span>
                <span className="flex items-center gap-1.5"><FileSearch size={16} className="text-[#7ee2b8]"/> Segment-by-segment decoding</span>
                <span className="flex items-center gap-1.5"><Lock size={16} className="text-[#7ee2b8]"/> Nothing leaves your device</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Checker */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 -mt-8 pb-16">
          <Card className="p-4 sm:p-6">
            <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6">
              <div>
                <label htmlFor="numbers" className="text-sm font-semibold text-[#0b2c46]">
                  Paste CINs / LLPINs <span className="font-normal text-[#6b8296]">(one per line)</span>
                </label>
                <textarea id="numbers" value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') runCheck() }}
                  placeholder={'L17110MH1973PLC019786\nU72900KA2015PTC123456\nAAA-1234'}
                  rows={10} spellCheck={false} autoCapitalize="characters"
                  className="mt-2 w-full resize-y rounded-xl border border-[#cbd8e2] bg-[#fbfdfc] p-4 font-mono text-[15px] leading-7 text-[#0b2c46] placeholder:text-[#a7bccb] focus:border-[#0e7c5b] focus:ring-4 focus:ring-[#0e7c5b]/15 transition" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="accent" onClick={() => runCheck()} disabled={!input.trim()} className="h-11 px-5">
                    Check numbers <ArrowRight size={16}/>
                  </Button>
                  <Button variant="outline" onClick={loadSample} className="h-11"><Sparkles size={16}/> Try a sample list</Button>
                  {input && <Button variant="ghost" onClick={clear} className="h-11"><Eraser size={16}/> Clear</Button>}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#6b8296]">
                  Lowercase, stray spaces and a missing LLPIN hyphen are handled for you — and flagged,
                  so you know what was corrected. <span className="hidden sm:inline">Tip: Ctrl/⌘ + Enter to check.</span>
                </p>
                <div className="mt-5 rounded-xl bg-[#eef4f1] border border-[#d8e8df] p-4 text-sm leading-relaxed text-[#274b3d]">
                  <p className="font-semibold flex items-center gap-1.5"><Scale size={15}/> What this check can and cannot do</p>
                  <p className="mt-1.5">
                    It validates <strong>format</strong> and decodes what the number encodes. It cannot confirm a
                    company exists or is active — that lives in MCA master data. A perfectly formatted
                    CIN can still belong to a struck-off company.
                  </p>
                </div>
              </div>

              <div aria-live="polite">
                {checked === null ? (
                  <div className="h-full min-h-[320px] grid place-items-center rounded-xl border-2 border-dashed border-[#d7e2ea] bg-[#fbfdfc] p-8 text-center">
                    <div>
                      <FileSearch size={36} className="mx-auto text-[#93a8ba]"/>
                      <p className="mt-3 font-serif text-xl font-semibold text-[#0b2c46]">Results will appear here</p>
                      <p className="mt-1.5 text-sm text-[#6b8296] max-w-sm">
                        Paste a list and press <strong>Check numbers</strong> — or load the sample list
                        to see valid, invalid and tricky cases side by side.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-1.5 font-mono text-xs">
                        {['L','17110','MH','1973','PLC','019786'].map((s, i) => (
                          <span key={i} className="rounded-md border border-[#dce5ec] bg-white px-2 py-1 font-bold" style={{ color: SEG_COLORS[i] }}>{s}</span>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] text-[#93a8ba]">Listed · Industry · State · Year · Type · ROC number</p>
                    </div>
                  </div>
                ) : results.length === 0 ? (
                  <div className="h-full min-h-[320px] grid place-items-center rounded-xl border-2 border-dashed border-[#f0ddae] bg-[#fdfaf2] p-8 text-center">
                    <div>
                      <TriangleAlert size={32} className="mx-auto text-[#b45309]"/>
                      <p className="mt-3 font-serif text-xl font-semibold text-[#0b2c46]">Nothing to check yet</p>
                      <p className="mt-1.5 text-sm text-[#6b8296]">The box was empty or only blank lines. Paste at least one CIN or LLPIN.</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="navy" className="text-[13px] px-3 py-1">{stats.total} checked</Badge>
                      <Badge tone="valid" className="text-[13px] px-3 py-1"><CircleCheck size={14}/> {stats.valid} valid</Badge>
                      {stats.invalid > 0 && <Badge tone="invalid" className="text-[13px] px-3 py-1"><CircleX size={14}/> {stats.invalid} invalid</Badge>}
                      <Badge tone="neutral" className="text-[13px] px-3 py-1">{stats.companies} companies · {stats.llps} LLPs</Badge>
                      <span className="ms-auto flex gap-2">
                        <Button variant="outline" onClick={copySummary} className="h-9">
                          {copied ? <Check size={15} className="text-[#0e7c5b]"/> : <Copy size={15}/>} {copied ? 'Copied' : 'Copy'}
                        </Button>
                        <Button variant="outline" onClick={downloadCSV} className="h-9"><Download size={15}/> CSV</Button>
                      </span>
                    </div>
                    <div className="mt-4 space-y-3 max-h-[760px] overflow-y-auto pe-1">
                      <AnimatePresence>
                        {results.map((r, i) => <ResultCard key={`${r.line}-${r.value}`} r={r} index={i} />)}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </section>

        {/* How it works */}
        <section className="border-t border-[#e2eaef] bg-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
            <h2 className="font-serif text-3xl font-bold text-[#0b2c46]">How to read these numbers</h2>
            <div className="mt-8 grid md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="flex items-center gap-2 font-semibold text-[#0b2c46]"><Building2 size={18} className="text-[#0e7c5b]"/> CIN — companies, 21 characters</h3>
                <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-sm">
                  {['L','17110','MH','1973','PLC','019786'].map((s, i) => (
                    <span key={i} className="rounded-lg border border-[#dce5ec] bg-[#fbfdfc] px-2.5 py-1.5 font-bold" style={{ color: SEG_COLORS[i] }}>{s}</span>
                  ))}
                </div>
                <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[#35566e]">
                  <li><strong className="text-[#0b2c46]">L / U</strong> — listed or unlisted on a stock exchange</li>
                  <li><strong className="text-[#0b2c46]">17110</strong> — industry (NIC) code of the main activity</li>
                  <li><strong className="text-[#0b2c46]">MH</strong> — state of the registered office (Maharashtra)</li>
                  <li><strong className="text-[#0b2c46]">1973</strong> — year of incorporation</li>
                  <li><strong className="text-[#0b2c46]">PLC</strong> — company type (public limited; PTC = private, OPC = one person)</li>
                  <li><strong className="text-[#0b2c46]">019786</strong> — ROC registration number</li>
                </ul>
              </Card>
              <Card className="p-6">
                <h3 className="flex items-center gap-2 font-semibold text-[#0b2c46]"><Landmark size={18} className="text-[#0e7c5b]"/> LLPIN — LLPs, AAA-1234</h3>
                <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-sm">
                  <span className="rounded-lg border border-[#dce5ec] bg-[#fbfdfc] px-2.5 py-1.5 font-bold text-[#0b3b5e]">AAA</span>
                  <span className="rounded-lg border border-[#dce5ec] bg-[#fbfdfc] px-2.5 py-1.5 font-bold text-[#0e7c5b]">1234</span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#35566e]">
                  Three letters, a hyphen, four digits — and that is all it says. Unlike a CIN, an LLPIN is
                  a <strong className="text-[#0b2c46]">plain serial number</strong>: it encodes no state, no year and no
                  listing status. Any tool that reads a state or year out of an LLPIN is guessing.
                  To know where an LLP is registered or when it was formed, check its MCA master data.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#35566e]">
                  LLPs are also never “listed” — listing is a company concept, so we mark it not applicable
                  rather than inventing an answer.
                </p>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0b2c46] text-[#a9c4d8]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row justify-between gap-4 text-sm">
          <div>
            <p className="font-serif text-lg font-bold text-white">CIN Checker</p>
            <p className="mt-1 max-w-md leading-relaxed">
              Format validation and decoding for Indian CINs and LLPINs. Runs entirely in your
              browser — numbers you paste are never sent anywhere.
            </p>
          </div>
          <p className="max-w-sm leading-relaxed">
            Not legal advice and not a substitute for MCA master data. Always confirm a
            company’s existence and status on the MCA portal before acting on it.
          </p>
        </div>
      </footer>
    </div>
  )
}
