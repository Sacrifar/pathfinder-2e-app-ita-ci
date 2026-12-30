import { describe, it, expect } from 'vitest';
import { findRemoteCssImports, remoteCssImportMessages } from '../../scripts/checkDelegato/remoteCssImport.mjs';

describe('check-delegato: @import remoti nei CSS', () => {
  it('segnala url() con virgolette', () => {
    const r = findRemoteCssImports("@import url('https://fonts.googleapis.com/css2?family=X');");
    expect(r).toHaveLength(1);
    expect(r[0].line).toBe(1);
  });
  it('segnala url() senza virgolette e http', () => {
    expect(findRemoteCssImports('@import url(http://a.b/c.css)')).toHaveLength(1);
  });
  it('segnala la forma con stringa nuda, doppie e singole virgolette', () => {
    expect(findRemoteCssImports('@import "http://a.b/c.css";')).toHaveLength(1);
    expect(findRemoteCssImports("@import 'https://a.b/c.css';")).toHaveLength(1);
  });
  it('permette gli import locali e relativi', () => {
    expect(findRemoteCssImports("@import './local.css';")).toHaveLength(0);
    expect(findRemoteCssImports('@import url(../a.css);')).toHaveLength(0);
  });
  it('ignora i commenti (anche su più righe) e mantiene i numeri di riga', () => {
    expect(findRemoteCssImports('/* @import url(https://x) */')).toHaveLength(0);
    const r = findRemoteCssImports('/* a\nb */\n.x{}\n@import url(https://x.y/z.css);');
    expect(r.map(f => f.line)).toEqual([4]);
  });
  it('il messaggio ha file:riga e il rimedio', () => {
    const m = remoteCssImportMessages('src/styles/a.css', '\n@import url(https://x.y/z.css);');
    expect(m).toHaveLength(1);
    expect(m[0]).toContain('src/styles/a.css:2');
    expect(m[0]).toContain('media="print"');
  });
});
