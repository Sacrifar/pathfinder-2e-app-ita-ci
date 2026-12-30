import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lotto = nome => JSON.parse(readFileSync(new URL(
  `../../../../src/data/i18n/deities/${nome}.it.json`, import.meta.url,
), 'utf8'))
const guardia = lotto('080-159')['deity-graveladys-guard']
const orcus = lotto('240-319')['deity-orcus']
const termini = [guardia.edicts, guardia.anathema, orcus.edicts]
  .map(testo => testo.match(/ne[gc]roman\w+/)?.[0])
assert.deepEqual(termini, ['necromanzia', 'necromanzia', 'necromantica'])
