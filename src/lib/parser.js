// CIN & LLPIN format parser.
// CIN (21 chars): [L|U] + 5-digit NIC industry + 2-letter state/ROC code +
//                 4-digit incorporation year + 3-letter company type + 6-digit ROC number
// LLPIN: 3 letters + hyphen + 4 digits. It is a serial only — it encodes
//        NO state, year, listing status or type. We say so instead of inventing.

export const STATE_CODES = {
  AN:'Andaman & Nicobar Islands', AP:'Andhra Pradesh', AR:'Arunachal Pradesh',
  AS:'Assam', BR:'Bihar', CH:'Chandigarh', CG:'Chhattisgarh',
  DD:'Dadra & Nagar Haveli and Daman & Diu', DL:'Delhi', GA:'Goa', GJ:'Gujarat',
  HR:'Haryana', HP:'Himachal Pradesh', JK:'Jammu & Kashmir', JH:'Jharkhand',
  KA:'Karnataka', KL:'Kerala', LA:'Ladakh', LD:'Lakshadweep',
  MP:'Madhya Pradesh', MH:'Maharashtra', MN:'Manipur', ML:'Meghalaya',
  MZ:'Mizoram', NL:'Nagaland', OD:'Odisha', OR:'Odisha (legacy code)',
  PY:'Puducherry', PB:'Punjab', RJ:'Rajasthan', SK:'Sikkim',
  TN:'Tamil Nadu', TS:'Telangana', TG:'Telangana (legacy code)',
  TR:'Tripura', UP:'Uttar Pradesh', UT:'Uttarakhand', UR:'Uttarakhand (legacy code)',
  UK:'Uttarakhand', WB:'West Bengal',
  // ROC-jurisdiction codes that appear in CINs instead of a plain state code
  PN:'Pune, Maharashtra (ROC Pune)', TZ:'Coimbatore, Tamil Nadu (ROC Coimbatore)',
  DC:'Delhi-II (ROC, from Feb 2026)', MR:'Mumbai-II / Navi Mumbai (ROC, from Feb 2026)',
  ME:'Nagpur, Maharashtra (ROC, from Feb 2026)', UW:'Uttar Pradesh-II / Noida (ROC, from Feb 2026)',
  WR:'Kolkata-II, West Bengal (ROC, from Feb 2026)',
}

export const TYPE_CODES = {
  PLC:'Public limited company', PTC:'Private limited company',
  OPC:'One Person Company', NPL:'Not-for-profit (Section 8) company',
  FTC:'Private subsidiary of a foreign company',
  FLC:'Financial lease company (public limited)',
  GOI:'Government of India company', SGC:'State Government company',
  GAP:'General association — public (limited by guarantee)',
  GAT:'General association — private (limited by guarantee)',
  ULL:'Public company, unlimited liability', ULT:'Private company, unlimited liability',
  PLN:'Public Nidhi company',
}

const CURRENT_YEAR = new Date().getFullYear()
const MIN_YEAR = 1850 // companies predate the Companies Act; older = typo territory

function seg(label, value, meaning, ok = true) { return { label, value, meaning, ok } }

export function parseEntry(rawInput, seen = new Map()) {
  const raw = String(rawInput ?? '')
  const trimmed = raw.trim()
  const notes = []
  if (trimmed !== raw) notes.push('Surrounding spaces were trimmed.')
  // Internal spaces are common when copying from PDFs — remove and say so.
  let value = trimmed.replace(/\s+/g, '')
  if (value !== trimmed) notes.push('Internal spaces were removed.')
  const upper = value.toUpperCase()
  if (upper !== value) notes.push('Lowercase letters were converted to uppercase.')
  value = upper

  const base = { raw: trimmed, value, notes, duplicateOf: null }
  if (seen.has(value) && value) base.duplicateOf = seen.get(value)
  else if (value) seen.set(value, seen.size + 1)

  if (!value) return { ...base, kind:'Empty', valid:false, errors:['Empty line.'], fields:{}, segments:[] }

  // LLPIN shape (with or without hyphen) is much shorter than a CIN.
  const llpinLike = /^[A-Z]{3}-?\d{4}$/.test(value) || (value.includes('-') && value.length <= 10)
  if (llpinLike) return parseLLPIN(base, value)
  if (value.length >= 15 || /^[LU]\d/.test(value)) return parseCIN(base, value)
  if (/^[A-Z]{3}/.test(value) && value.length <= 10) return parseLLPIN(base, value)
  return parseCIN(base, value) // default: explain against the CIN format, most useful errors
}

function parseLLPIN(base, value) {
  const errors = []
  const notes = [...base.notes]
  let v = value
  if (/^[A-Z]{3}\d{4}$/.test(v)) { v = `${v.slice(0,3)}-${v.slice(3)}`; notes.push('Hyphen was missing — shown in standard AAA-1234 form.') }
  const m = v.match(/^([A-Z]{3})-(\d{4})$/)
  if (!m) {
    if (!/^[A-Z]{3}/.test(v)) errors.push('An LLPIN starts with 3 letters (e.g. AAA-1234).')
    if (v.length !== 8) errors.push(`An LLPIN is 8 characters including the hyphen (AAA-1234); this has ${v.length}.`)
    if (!/-\d{4}$/.test(v)) errors.push('An LLPIN ends with a hyphen and exactly 4 digits.')
    if (/[^A-Z0-9-]/.test(v)) errors.push('Contains characters other than letters, digits and a hyphen.')
  }
  const valid = errors.length === 0
  return {
    ...base, value: v, notes, kind:'LLP', valid, errors,
    fields: {
      entity:'Limited Liability Partnership (LLP)',
      listing:'Not applicable — LLPs are not listed',
      state:'Not encoded in an LLPIN',
      year:'Not encoded in an LLPIN',
      type:'LLP',
    },
    segments: valid ? [
      seg('Letter series', m[1], 'Sequential series allotted by MCA — encodes no state or year'),
      seg('Serial number', m[2], 'Number within the series'),
    ] : [],
  }
}

function parseCIN(base, value) {
  const errors = []
  const warnings = []
  const v = value
  if (v.length !== 21)
    errors.push(`A CIN is exactly 21 characters; this has ${v.length} (${v.length < 21 ? `${21 - v.length} short` : `${v.length - 21} too many`}).`)
  if (/[^A-Z0-9]/.test(v)) errors.push('Contains characters other than letters and digits — a CIN has no hyphens or symbols.')

  // Segment checks run on whatever is present so users see every problem at once.
  const listing = v[0] || ''
  const industry = v.slice(1, 6)
  const state = v.slice(6, 8)
  const year = v.slice(8, 12)
  const type = v.slice(12, 15)
  const reg = v.slice(15, 21)

  if (listing && !'LU'.includes(listing))
    errors.push(`Character 1 must be L (listed) or U (unlisted); found “${listing}”.`)
  if (industry && !/^\d{5}$/.test(industry))
    errors.push(`Characters 2–6 are the 5-digit industry (NIC) code; “${industry}” is not 5 digits.`)
  if (industry === '00000') warnings.push('Industry code 00000 is unusual — check it against the certificate.')
  if (state && !/^[A-Z]{2}$/.test(state))
    errors.push(`Characters 7–8 are the 2-letter state code; “${state}” contains non-letters.`)
  else if (state.length === 2 && !STATE_CODES[state])
    errors.push(`“${state}” is not a recognised state/ROC code in a CIN (e.g. MH, DL, KA, TN).`)
  if (year && !/^\d{4}$/.test(year))
    errors.push(`Characters 9–12 are the 4-digit incorporation year; “${year}” is not 4 digits.`)
  else if (year.length === 4) {
    const y = Number(year)
    if (y > CURRENT_YEAR) errors.push(`Incorporation year ${y} is in the future.`)
    else if (y < MIN_YEAR) errors.push(`Incorporation year ${y} is implausibly early (before ${MIN_YEAR}) — likely a typo.`)
  }
  if (type && !/^[A-Z]{3}$/.test(type))
    errors.push(`Characters 13–15 are the 3-letter company type code; “${type}” contains non-letters.`)
  else if (type.length === 3 && !TYPE_CODES[type])
    errors.push(`“${type}” is not a known company type code (e.g. PTC private, PLC public, OPC, NPL, GOI).`)
  if (reg && v.length >= 21 && !/^\d{6}$/.test(reg))
    errors.push(`Last 6 characters are the ROC registration number (digits only); found “${reg}”.`)
  if (reg === '000000') warnings.push('Registration number 000000 is unusual — check it against the certificate.')

  // Cross-checks professionals actually catch
  if (listing === 'L' && ['PTC','OPC','ULT','GAT','FTC'].includes(type))
    warnings.push(`Starts with L (listed) but type ${type} is a private-form company — listed companies are normally PLC. Verify.`)
  if (type === 'OPC' && year && Number(year) < 2013)
    warnings.push('OPC (One Person Company) exists only since the Companies Act, 2013 — year looks too early.')

  const valid = errors.length === 0
  return {
    ...base, kind:'Company', valid, errors, warnings,
    fields: {
      entity:'Company',
      listing: listing === 'L' ? 'Listed' : listing === 'U' ? 'Unlisted' : '—',
      state: STATE_CODES[state] ? `${STATE_CODES[state]} (${state})` : state || '—',
      year: /^\d{4}$/.test(year) ? year : '—',
      type: TYPE_CODES[type] ? `${TYPE_CODES[type]} (${type})` : type || '—',
      industry: /^\d{5}$/.test(industry) ? industry : '—',
      registration: /^\d{6}$/.test(reg) ? reg : '—',
    },
    segments: [
      seg('Listing', listing || '·', listing === 'L' ? 'Listed' : listing === 'U' ? 'Unlisted' : 'Must be L or U', 'LU'.includes(listing)),
      seg('Industry (NIC)', industry || '·····', 'Main business activity code', /^\d{5}$/.test(industry)),
      seg('State', state || '··', STATE_CODES[state] || 'Unknown code', !!STATE_CODES[state]),
      seg('Year', year || '····', 'Year of incorporation', /^\d{4}$/.test(year) && Number(year) >= MIN_YEAR && Number(year) <= CURRENT_YEAR),
      seg('Company type', type || '···', TYPE_CODES[type] || 'Unknown code', !!TYPE_CODES[type]),
      seg('ROC number', reg || '······', 'Registration number', /^\d{6}$/.test(reg)),
    ],
  }
}

export function parseList(text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const seen = new Map()
  const results = []
  lines.forEach((line, i) => {
    if (!line.trim()) return // blank lines ignored, counted by caller if needed
    results.push({ line: i + 1, ...parseEntry(line, seen) })
  })
  return results
}

export function toCSV(results) {
  const esc = s => `"${String(s ?? '').replaceAll('"','""')}"`
  const head = ['Input','Normalised','Kind','Valid','Listed/Unlisted','State','Year','Company type','Industry code','ROC number','Problems']
  const rows = results.map(r => [
    r.raw, r.value, r.kind, r.valid ? 'Valid' : 'Invalid',
    r.fields.listing || '', r.fields.state || '', r.fields.year || '',
    r.fields.type || '', r.fields.industry || '', r.fields.registration || '',
    [...(r.errors||[]), ...(r.warnings||[])].join(' '),
  ].map(esc).join(','))
  return [head.map(esc).join(','), ...rows].join('\n')
}
