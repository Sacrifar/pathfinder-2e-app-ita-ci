import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// Regola di vitest.config.ts: `unstubGlobals: true`. Con isolate:false i vi.stubGlobal restano nel worker e
// rompevano i file successivi (B469, B477). Qui NON c'è nessun vi.unstubAllGlobals() manuale: il ripristino lo fa
// la configurazione, prima di ogni test.
//
// I test valgono in qualunque ordine (`--sequence.shuffle.tests`): dove serve «il test dopo», le prove sono due uguali, e la seconda
// a girare trova quello che ha lasciato la prima. Ogni gruppo ha i suoi globali, perché lo stub dell'ultimo test di un gruppo
// si toglie solo prima del primo test di quello seguente, cioè dopo il suo beforeAll.
const g = globalThis as Record<string, unknown>

describe('unstubGlobals: ripristino automatico fra i test', () => {
  beforeAll(() => { g.__unstubRuleProbe = 'originale' })
  afterAll(() => { delete g.__unstubRuleProbe })

  it.each(['una prova', 'l\'altra'])('%s trova i globali originali (anche `window`, assente in node) e lascia i suoi stub', () => {
    expect(typeof window).toBe('undefined')
    expect(g.__unstubRuleProbe).toBe('originale')
    vi.stubGlobal('window', { fake: true })
    vi.stubGlobal('__unstubRuleProbe', 'stub')
    expect((globalThis as unknown as { window: { fake: boolean } }).window.fake).toBe(true)
    expect(g.__unstubRuleProbe).toBe('stub')
  })
})

describe('unstubGlobals: ordine rispetto agli hook', () => {
  beforeEach(() => {
    expect(g.__unstubRuleProbeHook).toBeUndefined()
    vi.stubGlobal('__unstubRuleProbeHook', 'da-beforeEach')
  })

  it.each(['una prova', 'l\'altra'])('%s vede lo stub fatto in beforeEach, che parte ogni volta dal globale ripristinato', () => {
    expect(g.__unstubRuleProbeHook).toBe('da-beforeEach')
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
