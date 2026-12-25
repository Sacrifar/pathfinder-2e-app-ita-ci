import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// Regola di vitest.config.ts: `unstubGlobals: true`. Con isolate:false i vi.stubGlobal restano nel worker e
// rompevano i file successivi (B469, B477). Qui NON c'è nessun vi.unstubAllGlobals() manuale: il ripristino lo fa
// la configurazione, prima di ogni test.
const g = globalThis as Record<string, unknown>

describe('unstubGlobals: ripristino automatico fra i test', () => {
  beforeAll(() => {
    g.__unstubRuleProbe = 'originale'
    g.__unstubRuleAssente = undefined
  })

  afterAll(() => {
    delete g.__unstubRuleProbe
    delete g.__unstubRuleAssente
  })

  it('lo stub vive nel test che lo fa (anche di `window`, assente in node)', () => {
    expect(typeof window).toBe('undefined')
    vi.stubGlobal('window', { fake: true })
    vi.stubGlobal('__unstubRuleProbe', 'stub')
    expect((globalThis as unknown as { window: { fake: boolean } }).window.fake).toBe(true)
    expect(g.__unstubRuleProbe).toBe('stub')
  })

  it('il test successivo dello stesso file ritrova i globali ripristinati (senza unstubAllGlobals manuale)', () => {
    expect(typeof window).toBe('undefined')
    expect(g.__unstubRuleProbe).toBe('originale')
  })

  it('uno stub fatto nel test non trapela in quello successivo', () => {
    vi.stubGlobal('__unstubRuleProbe', 'dal-test')
    expect(g.__unstubRuleProbe).toBe('dal-test')
  })

  it('...il successivo lo ritrova ripristinato', () => {
    expect(g.__unstubRuleProbe).toBe('originale')
  })
})

describe('unstubGlobals: ordine rispetto agli hook', () => {
  beforeEach(() => {
    vi.stubGlobal('__unstubRuleProbe', 'da-beforeEach')
  })

  it('uno stub fatto in beforeEach è visibile nel test (il ripristino precede gli hook)', () => {
    expect(g.__unstubRuleProbe).toBe('da-beforeEach')
  })

  it('e vale di nuovo nel test seguente perché beforeEach rigira', () => {
    expect(g.__unstubRuleProbe).toBe('da-beforeEach')
  })
})

describe('unstubGlobals: stub in beforeAll (non supportato)', () => {
  beforeAll(() => {
    g.__unstubRuleProbeAll = 'originale'
    vi.stubGlobal('__unstubRuleProbeAll', 'da-beforeAll')
  })

  afterAll(() => {
    delete g.__unstubRuleProbeAll
  })

  it('uno stub fatto in beforeAll viene tolto prima del primo test: va fatto in beforeEach', () => {
    expect(g.__unstubRuleProbeAll).toBe('originale')
  })
})
