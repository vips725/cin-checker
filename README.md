# CIN & LLPIN Checker

Paste Indian company numbers (CINs and LLPINs), one per line, and instantly see
which are valid, what each one encodes, and exactly what is wrong with the rest.

**Live:** see repository homepage / deployment link below.
**Built for:** CAs, lawyers and business owners checking counterparty numbers in bulk.

## What it does

- Bulk input — 100+ numbers at once, mixed CINs, LLPINs and garbage
- Per entry: valid/invalid, Company vs LLP, Listed/Unlisted, state, year of
  incorporation, company type (public/private/OPC/government/Section 8/…)
- Segment-by-segment breakdown of every number, colour-coded and labelled
- Precise error messages ("Character 1 must be L or U", "ZZ is not a recognised
  state code", "incorporation year 2099 is in the future", …) — all problems at once
- Forgiving input: lowercase, stray/internal spaces, missing LLPIN hyphen and
  blank lines are handled and reported; duplicates are flagged
- Cross-checks: listed-but-private type mismatch, OPC before 2013, unusual codes
- Summary counts, copy-to-clipboard and CSV export
- Runs 100% in the browser — pasted numbers never leave the device

## The formats (researched, not assumed)

**CIN — 21 characters, six segments**

| Segment | Example | Meaning |
|---|---|---|
| 1 letter | `L` | Listed (`L`) or unlisted (`U`) |
| 5 digits | `17110` | Industry code (NIC) of main activity |
| 2 letters | `MH` | State of registered office (incl. legacy OR/UR/TG and ROC codes like PN, TZ, and the Feb-2026 DC/MR/ME/UW/WR) |
| 4 digits | `1973` | Year of incorporation |
| 3 letters | `PLC` | Company type: PLC public, PTC private, OPC one-person, NPL Section 8, GOI/SGC government, FTC/FLC foreign subsidiary, GAP/GAT guarantee, ULL/ULT unlimited, PLN Nidhi |
| 6 digits | `019786` | ROC registration number |

**LLPIN — `AAA-1234`**

Three letters, a hyphen, four digits. It is a plain serial number: it encodes
**no state, no year and no listing status**. Tools (and AI models) commonly
invent a state/year for LLPINs by analogy with CINs — that is wrong, so this
checker explicitly reports those fields as "Not encoded in an LLPIN".

> Format validation cannot confirm a company exists or is active. That lives in
> MCA master data; a perfectly formatted CIN can belong to a struck-off company.
> The UI says this up front.

## Run locally

```bash
npm install
npm run dev     # local dev server
npm test        # parser unit tests (node --test, 14 tests)
npm run build   # production build
```

## Tech & design decisions

- React + Vite, Tailwind CSS, shadcn/ui-style components (button/badge/card
  built on the shadcn pattern with cva-style variants), Framer Motion for
  subtle entrance motion (reduced-motion respected), Lucide icons.
- The parser (`src/lib/parser.js`) is a pure, dependency-free module with its
  own test suite (`src/lib/parser.test.js`) covering valid/invalid/tricky
  inputs: lowercase, spaces, short/long, bad state/type codes, impossible
  years, duplicates, 150-row lists, CSV export.
- Design: a trustworthy legal/fintech identity — deep navy, emerald accent,
  warm paper background, serif display type with tabular mono for the numbers
  themselves. No gradients/glow decoration; colour is used to encode the six
  CIN segments consistently across the page. Mobile-first, first-use clarity:
  the empty state itself teaches the format.

## AI usage note

Built with AI assistance (research, code and design), as the brief allowed and
expected. Format rules were verified against multiple published sources on
CIN/LLPIN structure rather than taken from model memory, and the parser is
covered by unit tests. One thing AI commonly gets wrong here: treating the
LLPIN like a mini-CIN and decoding a state/year from it — it encodes neither.
