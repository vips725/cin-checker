import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseEntry, parseList, toCSV } from './parser.js'

test('valid listed CIN decodes every segment', () => {
  const r = parseEntry('L17110MH1973PLC019786')
  assert.equal(r.valid, true); assert.equal(r.kind, 'Company')
  assert.equal(r.fields.listing, 'Listed')
  assert.match(r.fields.state, /Maharashtra/)
  assert.equal(r.fields.year, '1973')
  assert.match(r.fields.type, /Public limited/)
})
test('valid unlisted private CIN', () => {
  const r = parseEntry('U72900KA2015PTC123456')
  assert.equal(r.valid, true); assert.equal(r.fields.listing, 'Unlisted')
  assert.match(r.fields.state, /Karnataka/)
})
test('lowercase and spaces normalised with notes', () => {
  const r = parseEntry('  u72900 ka2015ptc123456 ')
  assert.equal(r.valid, true); assert.ok(r.notes.length >= 2)
})
test('short CIN reports length and segment problems', () => {
  const r = parseEntry('U72900KA2015PTC12345')
  assert.equal(r.valid, false); assert.match(r.errors.join(' '), /exactly 21/)
})
test('invalid state and type codes flagged', () => {
  const r = parseEntry('U72900ZZ2015XYZ123456')
  assert.equal(r.valid, false)
  assert.match(r.errors.join(' '), /not a recognised state/)
  assert.match(r.errors.join(' '), /not a known company type/)
})
test('future and ancient years flagged', () => {
  assert.equal(parseEntry('U72900KA2099PTC123456').valid, false)
  assert.equal(parseEntry('U72900KA1200PTC123456').valid, false)
})
test('bad listing letter flagged', () => {
  const r = parseEntry('X72900KA2015PTC123456')
  assert.equal(r.valid, false); assert.match(r.errors.join(' '), /must be L/)
})
test('listed private mismatch warned, OPC pre-2013 warned', () => {
  assert.ok(parseEntry('L72900KA2015PTC123456').warnings.length)
  assert.ok(parseEntry('U72900KA2005OPC123456').warnings.length)
})
test('valid LLPIN, state/year honestly not encoded', () => {
  const r = parseEntry('AAA-1234')
  assert.equal(r.valid, true); assert.equal(r.kind, 'LLP')
  assert.match(r.fields.state, /Not encoded/)
  assert.match(r.fields.year, /Not encoded/)
})
test('LLPIN missing hyphen fixed with note', () => {
  const r = parseEntry('aab9032')
  assert.equal(r.valid, true); assert.equal(r.value, 'AAB-9032')
})
test('malformed LLPIN flagged', () => {
  assert.equal(parseEntry('AA-123').valid, false)
  assert.equal(parseEntry('AAA-12345').valid, false)
})
test('garbage gets useful errors', () => {
  const r = parseEntry('hello world!')
  assert.equal(r.valid, false); assert.ok(r.errors.length >= 2)
})
test('list: blanks skipped, duplicates marked, 150 rows fine', () => {
  const rows = parseList('AAA-1234\n\nAAA-1234\n' + Array(150).fill('U72900KA2015PTC123456').join('\n'))
  assert.equal(rows.length, 152)
  assert.ok(rows[1].duplicateOf)
})
test('CSV export has header and rows', () => {
  const csv = toCSV(parseList('L17110MH1973PLC019786\nAAA-1234'))
  assert.match(csv, /Input/); assert.equal(csv.split('\n').length, 3)
})
