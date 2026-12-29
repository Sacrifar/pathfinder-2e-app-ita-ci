/**
 * Banco, controlli su tutti i dati: i danni che non stanno in `system.damage`. (1) Gli incantesimi senza danno nei dati ma con `@Damage[...]` nel
 * testo: i dadi che la finestra dei tiri offre sono quelli del testo, a ogni rango. (2) Le cure che dipendono dalle azioni spese (Heal, Harm,
 * Heal Animal): dadi e parte fissa della versione a 2 azioni contro le varianti del JSON grezzo. Scarti noti uno per uno in `eccezioniDanniTesto.ts`.
 */
import { describe, expect, it } from 'vitest';
import { getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter } from '../../types/character';
import { getSpellTextRolls } from '../../utils/spellTextRolls';
import { getSpellVariant } from '../../utils/spellVariants';
import { dannoAtteso, dannoDiverso, formula, leggiDanno, mostraParte, rangoBase, type Parte } from './danni';
import { aumentoDelDannoFermo, danniNelTesto, fissoDueAzioni, parteAnnotata } from './danniTesto';
import { fuoriRegistro } from './eccezioni';
import { SCARTI_DANNI_TESTO } from './eccezioniDanniTesto';
import { descrizione, grezzi, type Grezzo } from './grezzi';

const etichetta = (v: Grezzo): string => `spells/${v._id} ${v.name}`;
const ranghi = (v: Grezzo): number[] => Array.from({ length: 11 - rangoBase(v) }, (_, i) => rangoBase(v) + i);
const caricati = () => new Map(getSpells().map(s => [s.id, s]));

/** Ogni parte una volta sola: l'app unisce i doppioni, il testo ripete lo stesso danno per gli esiti */
const distinte = (parti: readonly Parte[]): Parte[] => [...new Map(parti.map(p => [mostraParte(p), p])).values()];

describe('banco dati: danni scritti solo nel testo e versioni a più azioni', () => {
    it('i tiri offerti sono quelli del testo, a ogni rango', () => {
        const app = caricati();
        const pg = createEmptyCharacter();
        const voci = grezzi('spells').filter(v => !Object.keys((v.system.damage as object | undefined) ?? {}).length && /@Damage\[/.test(descrizione(v)));
        expect(voci.length).toBeGreaterThan(90);
        let confrontati = 0;
        const trovati: Record<string, string[]> = {};
        for (const v of voci) {
            const spell = app.get(v._id);
            if (!spell) { trovati[etichetta(v)] = ['assente nell\'app']; continue; }
            if (spell.damage) continue;
            const scarti = ranghi(v).flatMap(r => {
                const parti = danniNelTesto(v, r);
                if (!parti) return [];
                confrontati++;
                const fermo = aumentoDelDannoFermo(v);
                const passi = fermo ? Math.floor((r - rangoBase(v)) / fermo.intervallo) : 0;
                const aumento = passi ? formula(fermo!.aumento) : undefined;
                const attesi = parti.filter(p => !(spell.persistentOnly && p.persistente))
                    .map(p => aumento && p.facce === aumento.facce && !p.persistente ? { ...p, dadi: p.dadi + aumento.dadi * passi } : p);
                if (v.name === 'Elemental Breath') {
                    // Ogni componente di acqua e legno può ricevere da zero a tutti gli aumenti.
                    for (const p of parti.filter(p => p.dadi === 3)) {
                        for (let i = 0; i < passi; i++) attesi.push({ ...p, dadi: p.dadi + i });
                    }
                }
                if (v.name === 'Rusting Grasp') {
                    attesi.push(...leggiDanno(`${8 + 2 * (r - 4)}d6 + 2d6`));
                }
                const mostrati = getSpellTextRolls(pg, { ...spell, rank: r, baseRank: rangoBase(v) }, r).flatMap(t => leggiDanno(t.damage));
                const d = dannoDiverso(distinte(attesi), distinte(mostrati));
                return d ? [`${r}°: ${d}`] : [];
            });
            if (scarti.length) trovati[etichetta(v)] = [`${scarti.length} ranghi, dal ${scarti[0]}`];
        }
        expect(confrontati).toBeGreaterThan(400);
        expect(fuoriRegistro(trovati, SCARTI_DANNI_TESTO, /^spells\//)).toEqual([]);
    });

    it('Heal, Harm e Heal Animal: i dadi e gli 8 Punti Ferita in più della versione a 2 azioni, a ogni rango', () => {
        const app = caricati();
        const trovati = ['Heal', 'Harm', 'Heal Animal'].flatMap(nome => {
            const v = grezzi('spells').find(x => x.name === nome)!;
            const spell = app.get(v._id)!;
            return ranghi(v).flatMap(r => {
                const [base] = dannoAtteso(v, r);
                const due = getSpellVariant({ ...spell, rank: r, baseRank: rangoBase(v), damage: spell.damage && `${r}d${base.facce}` }, 2, r);
                const letto = leggiDanno(due.damage)[0];
                const mostrato = `${letto.dadi}d${letto.facce}+${letto.fisso + (due.extraHealing ?? 0)}`;
                const atteso = `${base.dadi}d${base.facce}+${fissoDueAzioni(v, r)}`;
                return mostrato === atteso ? [] : [`${nome} ${r}°: atteso ${atteso}, mostrato ${mostrato}`];
            });
        });
        expect(trovati).toEqual([]);
    });
});

describe('banco dati: i controlli sui danni del testo vedono gli errori (prove sintetiche)', () => {
    const voce = (testo: string, system: Record<string, unknown> = {}): Grezzo => ({ file: 'x', _id: 'x', name: 'X', type: 'spell', system: { level: { value: 3 }, traits: { value: [] }, description: { value: testo }, ...system } });
    const mostra = (v: Grezzo, r: number) => danniNelTesto(v, r)?.map(mostraParte);

    it('le annotazioni si leggono al rango; quelle che dipendono dal personaggio no', () => {
        expect(mostra(voce('takes @Damage[(@item.rank)d6[fire],2[persistent,acid]] damage'), 4)).toEqual(['4d6 fire', '2 persistente acid']);
        expect(parteAnnotata('(@actor.level)d6[fire]', 4)).toBeUndefined();
        expect(mostra(voce('takes @Damage[(@actor.level)d6[fire]] damage'), 4)).toBeUndefined();
    });

    it('un rango fisso sostituisce il danno, un «+N» lo aumenta', () => {
        const fisso = voce('<p>takes @Damage[3d6[cold]]</p><p><strong>Heightened (5th)</strong> takes @Damage[6d6[cold]]</p>');
        expect([4, 5].map(r => mostra(fisso, r))).toEqual([['3d6 cold'], ['6d6 cold']]);
        const soloDopo = voce('<p>You sense plants.</p><p><strong>Heightened (4th)</strong> Strikes deal @Damage[3d8[bludgeoning]] damage.</p>');
        expect([3, 4].map(r => mostra(soloDopo, r))).toEqual([[], ['3d8 bludgeoning']]);
        expect(aumentoDelDannoFermo(voce('@Damage[3d6[cold]]<p><strong>Heightened (+2)</strong> The damage increases by 1d6.</p>'))).toEqual({ intervallo: 2, aumento: '1d6' });
        expect(aumentoDelDannoFermo(voce('@Damage[(@item.rank)d6[cold]]<p><strong>Heightened (+1)</strong> The damage increases by 1d6.</p>'))).toBeUndefined();
    });

    it.each([['dadi', '2d6 cold'], ['tipo', '3d6 fire'], ['persistente', '3d6 persistent cold'], ['assente', null]])('%s sbagliato: rosso', (_nome, mostrato) => {
        const attesi = danniNelTesto(voce('takes @Damage[3d6[cold]]'), 3)!;
        expect(dannoDiverso(attesi, leggiDanno('3d6 cold'))).toBe('');
        expect(dannoDiverso(attesi, leggiDanno(mostrato))).not.toBe('');
    });

    it('la parte fissa delle 2 azioni sale coi ranghi', () => {
        const cura = voce('', { level: { value: 1 }, overlays: { a: { system: { damage: { 0: { formula: '1d8+8' } }, heightening: { interval: 1, damage: { 0: '1d8+8' } } } } } });
        expect([1, 2, 5].map(r => fissoDueAzioni(cura, r))).toEqual([8, 16, 40]);
        expect(fissoDueAzioni(voce(''), 3)).toBeUndefined();
    });
});
