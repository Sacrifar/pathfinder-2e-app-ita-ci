/**
 * Risucchiato con Sanguine Tenacity e PF temporanei del Pacchetto personale da due fonti, sulla stessa scheda: le due regole stanno nello stesso
 * passo (`recalculateHP`) e nessuna deve toccare i numeri dell'altra. L'atteso viene da due schede separate: una senza le fonti, una senza Risucchiato.
 * I PF di Risucchiato non passano dai temporanei: «Losing these Hit Points doesn't count as taking damage» (Drained, Player Core).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '../certificazione/banco/seme';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getConditions, getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { applyLongRestToConditions } from './conditionModifiers';
import { applyHPDelta } from './hpAdjust';
import { applyLongRestToHitPoints } from './longRest';
import { prepareStoredCharacter } from './prepareStoredCharacter';

/** Dieci PF temporanei dal 10°, sei dal 1° */
const FONTI = [{ nome: 'dieci', livello: 10, pf: 10 }, { nome: 'sei', livello: 1, pf: 6 }];

beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    resetCustomPackCache();
    setCustomPack({ ...emptyCustomPack(), feats: FONTI.map(f => ({
        id: `custom:${f.nome}`, name: f.nome, description: '', traits: ['general'], effects: [{ kind: 'temp-hp' as const, value: f.pf }],
        actionType: 'passive' as const, level: 1, timesTakable: 1, requirements: [],
    })) });
});
afterEach(() => { vi.restoreAllMocks(); resetCustomPackCache(); });

const FORME = ['slug', '_id'] as const;
type Forma = typeof FORME[number];
const tenacia = (forma: Forma): CharacterFeat => {
    const feat = getFeats().find(f => f.name === 'Sanguine Tenacity')!;
    return { featId: forma === '_id' ? feat.rawId! : feat.id, level: 11, source: 'general', slotType: 'general' };
};
const fonti = (): CharacterFeat[] => FONTI.map(f => ({ featId: `custom:${f.nome}`, level: f.livello, source: 'general', slotType: 'general' }));

/** Guerriero Umano 12°, Cos +2: 8 + 12 × (10 + 2) = 152 PF; al 9° 116 */
const crea = (feats: CharacterFeat[]) => salva(prepareStoredCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, ancestryId: ancestries.find(x => x.name === 'Human')!.id, level: 12,
    abilityBaseScores: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, feats,
} as Character));
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const a = (c: Character, level: number) => salva({ ...c, level });
const conPf = (c: Character, pf: Partial<Character['hitPoints']>) => salva({ ...c, hitPoints: { ...c.hitPoints, ...pf } });
const danno = (c: Character, quanto: number) => conPf(c, applyHPDelta(c.hitPoints, -quanto));
const risucchiato = (c: Character, value: number) =>
    salva({ ...c, conditions: value ? [{ id: getConditions().find(x => x.name === 'Drained')!.id, value }] : [] });
/** Nell'ordine di RestModal: le condizioni, il ricalcolo, poi le cure */
const riposa = (c: Character) => {
    const dopo = salva({ ...c, conditions: applyLongRestToConditions(c.conditions) });
    return salva({ ...dopo, hitPoints: applyLongRestToHitPoints(dopo.hitPoints, dopo.abilityScores.con, dopo.level) });
};
const pf = ({ hitPoints: h }: Character) => `${h.current}/${h.max} +${h.temporary}`;

const STRADE = [['', (c: Character) => c], [', riaprendo a ogni passo', riaperto]] as const;

describe.each(FORME)('Risucchiato con Sanguine Tenacity (%s) e due fonti di PF temporanei', forma => {
    describe.each(STRADE)('sulla stessa scheda%s', (_, poi) => {
        it('ferita: Risucchiato 2 toglie 12 PF e non i temporanei, la spesa resta alla sua fonte, su e giù di livello', () => {
            let c = crea([tenacia(forma), ...fonti()]);
            expect(pf(c)).toBe('152/152 +10');
            c = poi(danno(c, 59)); // 10 temporanei, poi 49 PF
            expect(pf(c)).toBe('103/152 +0');
            c = poi(conPf(c, { current: 100, temporary: 3 }));
            c = poi(risucchiato(c, 2));
            expect(pf(c)).toBe('88/140 +3');
            // Al 9° il talento non vale (116 − 18) e la fonte da 10 nemmeno: restano i 6 dell'altra, interi
            const giu = poi(a(c, 9));
            expect(pf(giu)).toBe('88/98 +6');
            expect(pf(poi(a(giu, 12)))).toBe('88/140 +3');
            // Spesi 4 dei 6 al 9°: ognuna ritrova la propria spesa
            const speso = poi(danno(giu, 4));
            expect(pf(speso)).toBe('88/98 +2');
            expect(pf(poi(a(speso, 12)))).toBe('88/140 +3');
            expect(pf(poi(a(poi(a(speso, 12)), 9)))).toBe('88/98 +2');
        });

        it('piena: Risucchiato 2 e poi tolto, i temporanei non si muovono', () => {
            let c = poi(danno(crea([tenacia(forma), ...fonti()]), 7));
            expect(pf(c)).toBe('152/152 +3');
            c = poi(risucchiato(c, 2));
            expect(pf(c)).toBe('140/140 +3');
            expect(pf(poi(a(poi(a(c, 9)), 12)))).toBe('140/140 +3');
            expect(pf(poi(risucchiato(c, 1)))).toBe('140/152 +3');
            expect(pf(poi(risucchiato(c, 0)))).toBe('140/152 +3');
        });

        it('riposo: Risucchiato cala di 1, si curano 24 PF, i temporanei rimasti restano e il ricordo di quelli nascosti no', () => {
            const c = poi(risucchiato(poi(conPf(crea([tenacia(forma), ...fonti()]), { current: 100, temporary: 3 })), 2));
            const alto = poi(riposa(c));
            expect(pf(alto)).toBe('112/152 +3');
            expect(pf(poi(a(poi(a(alto, 9)), 12)))).toBe('112/152 +3');
            // La notte al 9° (cura 18, Risucchiato 1 costa 9): la spesa della fonte che lì non vale è dimenticata
            const basso = poi(riposa(poi(a(c, 9))));
            expect(pf(basso)).toBe('106/107 +6');
            expect(pf(poi(a(basso, 12)))).toBe('106/152 +10');
        });

        it('una fonte messa da parte (Archetipo Gratuito spento) ritrova la propria spesa, anche se intanto Risucchiato cambia', () => {
            const variante = (c: Character, freeArchetype: boolean) => salva({ ...c, variantRules: { ...c.variantRules, freeArchetype } } as Character);
            const [dieci, sei] = fonti();
            const base = variante(crea([tenacia(forma), { ...dieci, source: 'class', slotType: 'archetype' }, sei]), true);
            expect(pf(base)).toBe('152/152 +10');
            const c = poi(risucchiato(poi(conPf(base, { current: 100, temporary: 3 })), 2));
            expect(pf(c)).toBe('88/140 +3');
            const spento = poi(variante(c, false));
            expect(pf(spento)).toBe('88/140 +6');
            expect(pf(poi(variante(spento, true)))).toBe('88/140 +3');
            const peggio = poi(risucchiato(spento, 3));
            expect(pf(peggio)).toBe('76/128 +6');
            expect(pf(poi(variante(peggio, true)))).toBe('76/128 +3');
        });
    });
});

describe('Risucchiato e PF temporanei personali: una regola non tocca i numeri dell\'altra', () => {
    it('12 partite di 24 mosse: PF come sulla scheda senza le fonti, temporanei come su quella senza Risucchiato', () => {
        for (const forma of FORME) for (let seme = 1; seme <= 6; seme++) {
            const dado = mulberry32(seme);
            const tira = (n: number) => Math.floor(dado() * n);
            let insieme = crea([tenacia(forma), ...fonti()]);
            let senzaFonti = crea([tenacia(forma)]);
            let senzaRisucchiato = crea(fonti());
            const tutte = (mossa: (c: Character) => Character) => {
                [insieme, senzaFonti, senzaRisucchiato] = [mossa(insieme), mossa(senzaFonti), mossa(senzaRisucchiato)];
            };
            const diario = [`${forma}, seme ${seme}`];
            for (let i = 0; i < 24; i++) {
                const mossa = tira(6);
                if (mossa === 0) {
                    const quanto = 1 + tira(20);
                    diario.push(`danno ${quanto}`);
                    insieme = danno(insieme, quanto);
                    senzaFonti = conPf(senzaFonti, { current: insieme.hitPoints.current });
                    senzaRisucchiato = conPf(senzaRisucchiato, { temporary: insieme.hitPoints.temporary });
                } else if (mossa === 1) {
                    const quanto = 1 + tira(30);
                    diario.push(`cura ${quanto}`);
                    insieme = conPf(insieme, applyHPDelta(insieme.hitPoints, quanto));
                    senzaFonti = conPf(senzaFonti, applyHPDelta(senzaFonti.hitPoints, quanto));
                } else if (mossa === 2) {
                    const valore = tira(5);
                    diario.push(`Risucchiato ${valore}`);
                    insieme = risucchiato(insieme, valore);
                    senzaFonti = risucchiato(senzaFonti, valore);
                } else if (mossa === 3) {
                    const livello = [1, 9, 10, 11, 12, 20][tira(6)];
                    diario.push(`livello ${livello}`);
                    tutte(c => a(c, livello));
                } else if (mossa === 4) {
                    diario.push('riposo');
                    tutte(riposa);
                } else {
                    diario.push('riapre');
                    tutte(riaperto);
                }
                const { current, max } = senzaFonti.hitPoints;
                expect(pf(insieme), diario.join(' → ')).toBe(`${current}/${max} +${senzaRisucchiato.hitPoints.temporary}`);
                // Un secondo ricalcolo non cambia nulla
                expect(salva(insieme).hitPoints, diario.join(' → ')).toEqual(insieme.hitPoints);
            }
        }
    });
});
