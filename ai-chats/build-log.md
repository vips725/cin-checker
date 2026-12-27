# Build log — CIN & LLPIN Checker

> This is a truthful summary/build log of how this project was built with an
> AI agent (Muse, by Meta). It is **not** a verbatim chat export — see
> [`README.md`](./README.md) for why the full chat cannot be published.
> Nothing here is a fabricated prompt or transcript.

## The assignment

Build a public web page where a user pastes CINs and LLPINs, one per line, and
for each entry gets back:

- valid or invalid, with the **exact error** when it fails,
- Company or LLP,
- Listed or Unlisted,
- State,
- Year of incorporation,
- Company type.

No API, dataset, or starter code was provided. Design counted as much as
code: it had to look launchable for CAs, lawyers, and business owners, be
clear on first use, and handle empty, wrong, and very long inputs on both
mobile and laptop. Examples given: CIN `L17110MH1973PLC019786`, LLPIN
`AAA-1234`.

Live: https://cin-checker-eight.vercel.app

## Approach

**Parser first, no API.** A CIN carries its information inside the number
itself, so the core is a pure JavaScript parser (`src/lib/parser.js`) that
splits and checks it — no backend, no dataset, nothing leaves the browser.

- A CIN is 21 characters in six segments: listing status (`L`/`U`), a
  five-digit NIC industry code, a two-letter state code, a four-digit year, a
  three-letter company type, and a six-digit ROC number.
- Each segment is checked against lookup tables: state/UT codes, company
  types (PLC, PTC, OPC, NPL, FTC, FLC, GOI, SGC, GAP, GAT, ULL, ULT, PLN,
  and others), and sensible year bounds.
- An LLPIN (`AAA-1234`) is validated as a format only; a missing hyphen is
  auto-fixed and flagged.
- **Honesty rule built into the UI:** a valid format does not prove a company
  exists or is active. MCA master data is the source of truth, and the page
  says so.

**Stack:** React + Vite, Tailwind CSS, shadcn-style components, Framer Motion
(subtle), Lucide icons. Summary counts, copy-to-clipboard, and CSV export for
bulk lists.

## Design decision

**Colour encodes the six CIN segments.** Each segment chip keeps the same
colour everywhere it appears — in the result breakdown and in the
"How to read these numbers" section — so a CA scanning a long list can read
listing / industry / state / year / type / ROC number at a glance instead of
re-reading labels on every row. Deep navy and emerald on warm paper, serif
display type, monospace for the numbers themselves.

## AI mistakes caught and fixed

These actually happened during the build and were caught by testing against
tricky inputs:

1. **Treating an LLPIN like a mini-CIN.** The first pass risked decoding
   state, year, and listing status out of an LLPIN. That is wrong: an LLPIN
   is a plain serial number and encodes none of those. The UI now says
   "Not encoded in an LLPIN" and "Not applicable — LLPs are not listed"
   instead of inventing answers.
2. **Incomplete state-code list.** The first lookup table missed legacy codes
   (OR, UR, TG), ROC codes (PN, TZ), and newer codes (DC, MR, ME, UW, WR).
   Real older companies would have been falsely marked invalid. The table now
   covers full state/UT codes plus those legacy/ROC/new codes.
3. **Reporting only the first error.** A number with two problems (for
   example a bad state code *and* a bad company type) originally risked
   showing just one. The parser now reports **all** problems per entry, each
   in plain language.
4. **Missing cross-checks.** Segment-by-segment validity is not enough, so
   combination checks were added: listed status vs private company type
   mismatch, OPC before 2013 (OPCs did not exist), and all-zero industry/ROC
   codes flagged as suspicious.

## Checks actually run

- **14/14 unit tests pass** (`npm test`, Node's built-in test runner) against
  the parser.
- Tricky inputs verified by hand and in tests: lowercase (auto-corrected and
  flagged), stray spaces, too short / too long values, invalid state code,
  invalid company type, impossible/future years, duplicates, blank lines,
  mixed CIN + LLPIN lists, garbage text, and bulk lists of 150+ rows.
- The sample list in the app itself exercises these cases side by side:
  valid listed/unlisted CINs, a valid LLPIN, a lowercase CIN, a bad
  state/type CIN, an LLPIN missing its hyphen, a future-year CIN, and a
  non-CIN string.

## What I would do next

- Optional MCA master-data lookup (needs an API/dataset, which the assignment
  did not provide) to go from "valid format" to "this company exists".
- A shareable results link for sending a checked list to a client.
