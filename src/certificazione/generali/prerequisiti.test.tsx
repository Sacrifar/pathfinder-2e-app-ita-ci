// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import * as descrizioni from '../../components/common/RichDescription';
import { FeatBrowser } from '../../components/desktop/FeatBrowser';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import { getFeats, type LoadedFeat } from '../../data/pf2e-loader';
import { checkPrerequisites, type PrereqResult } from '../../utils/prereqValidator';
import { checkSlotFeatPrerequisites } from '../../utils/featOffers';
import { localizeUnmetPrerequisites } from '../../utils/spellText';
import { grezzi } from '../dati/grezzi';
import { verifica } from './noti';

afterEach(() => { vi.restoreAllMocks(); });

const ignoto = /unknown prerequisite|prerequisito sconosciuto|undefined|\{list\}/i;
function motivi(r: PrereqResult) {
    if (ignoto.test([...r.reasons, ...r.unmet ?? [], ...r.warnings ?? []].join(' '))) return ['motivo sconosciuto'];
    if (r.met) return [];
    if (!r.unmet?.length || r.unmet.some(s => !s.trim())) return ['blocco muto'];
    return r.unmet.flatMap(p => {
        const it = localizeUnmetPrerequisites([p], 'it');
        const en = localizeUnmetPrerequisites([p], 'en');
        if (!it.trim() || en !== p || ignoto.test(it + en)) return ['motivo non valido ' + p];
        if ((it === en && /\s/.test(it)) || /\b(trained|expert|master|legendary) (in|with)|\b(you have|your |the ability to|class feature|dedication\b)/i.test(it))
            return ['inglese ' + it];
        return [];
    });
}

function messaggio(riga: string, dettaglio: string, lingua: string) {
    const testo = riga.replace(/^(Manca|Missing):\s*/, '').trim();
    if (!riga.startsWith(lingua === 'it' ? 'Manca:' : 'Missing:') || !testo || ignoto.test(riga + dettaglio)) return 'riga ' + riga;
    if (!dettaglio.includes(lingua === 'it' ? 'Prerequisiti mancanti:' : 'Missing prerequisites:') || !dettaglio.includes(testo))
        return 'dettaglio ' + dettaglio;
}

it('spiega ogni blocco del catalogo, in riga e nel dettaglio, nelle due lingue', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const vuoto = { ...createEmptyCharacter(), level: 20 };
    const forme = new Set<string>();
    const errori = new Set<string>();
    // Come prerequisites.audit, isola la singola frase. Un altro requisito
    // mancante non deve nascondere la perdita di questa spiegazione.
    for (const voce of grezzi('feats')) {
        const requisiti = voce.system.prerequisites as { value?: { value: string }[] } | undefined;
        for (const { value } of requisiti?.value ?? []) forme.add(value);
    }
    const esempi = new Map<string, { f: LoadedFeat; mancanti: string[] }>();
    const livelli = new Map<number, LoadedFeat>();
    for (const f of getFeats()) {
        for (const p of f.prerequisites) forme.add(p);
        const r = checkSlotFeatPrerequisites(f, vuoto, vuoto);
        for (const e of motivi(r)) errori.add(f.id + ' ' + e);
        if (!r.met && r.unmet?.length) esempi.set(JSON.stringify(r.unmet), { f, mancanti: r.unmet });
        if (f.level > 1 && !f.prerequisites.length) livelli.set(f.level, f);
    }
    for (const p of forme) {
        const r = checkPrerequisites({ level: 1, prerequisites: [p] }, vuoto);
        for (const e of motivi(r)) errori.add(p + ' ' + e);
    }
    expect(forme.size).toBeGreaterThan(1000);
    expect(esempi.size).toBeGreaterThan(100);
    // Il corpo descrittivo del talento è estraneo ai due messaggi del browser.
    vi.spyOn(descrizioni, 'RichDescription').mockReturnValue(<></>);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    for (const lingua of ['en', 'it']) {
        vi.stubGlobal('localStorage', { getItem: (k: string) => k === 'pf2e-language' ? lingua : null, setItem: () => undefined });
        const nodo = document.createElement('div');
        const root = createRoot(nodo);
        try {
            for (const { f, mancanti } of esempi.values()) {
                act(() => root.render(<LanguageProvider><FeatBrowser character={vuoto} characterLevel={20}
                    allowedFeatIds={[f.id]} preSelectedFeatId={f.rawId || f.id}
                    onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>));
                const riga = nodo.querySelector('.item-prereq-missing')?.textContent ?? '';
                const dettaglio = nodo.querySelector('.detail-prereqs-unmet')?.textContent ?? '';
                const e = messaggio(riga, dettaglio, lingua);
                if (e) errori.add(f.id + ' ' + lingua + ' ' + e);
                for (const p of mancanti) {
                    const singolo = lingua === 'en' ? p : localizeUnmetPrerequisites([p], lingua);
                    if (!riga.includes(singolo)) errori.add(f.id + ' ' + lingua + ' omesso ' + p);
                }
            }
            // Il solo livello blocca su una riga distinta, senza unmet.
            expect(livelli.size).toBeGreaterThan(10);
            const basso = { ...vuoto, level: 1 };
            for (const [livello, f] of livelli) {
                act(() => root.render(<LanguageProvider><FeatBrowser character={basso} characterLevel={1}
                    allowedFeatIds={[f.id]} preSelectedFeatId={f.rawId || f.id}
                    onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>));
                const testo = (lingua === 'it' ? 'Richiede Livello ' : 'Requires Level ') + livello;
                for (const dove of ['.item-level-warning', '.detail-prereqs-unmet']) {
                    if (!Array.from(nodo.querySelectorAll(dove)).some(n => n.textContent?.trim() === testo))
                        errori.add(f.id + ' ' + dove + ' ' + testo);
                }
            }
        } finally {
            act(() => root.unmount());
        }
    }
    console.info('Prerequisiti', forme.size, 'combinazioni bloccate', esempi.size);
    expect(motivi({ met: false, reasons: [] })).toContain('blocco muto');
    expect(motivi({ met: false, reasons: ['Unknown prerequisite'] })).toContain('motivo sconosciuto');
    const omesso = messaggio('Manca: Atletica', '', 'it');
    expect(() => verifica('prerequisiti', omesso ? [omesso] : [])).toThrow('dettaglio');
    verifica('prerequisiti', [...errori]);
}, 100_000);
