/**
 * Fase 7, lotto L7b: voci con regole scritte a mano (`source.type === 'rules'`) nel catalogo dei buff degli alleati.
 * Ogni voce: offerta -> `acceptAllyOffer` -> `recalculateCharacter` -> i numeri della descrizione Foundry (citata nel catalogo).
 * Piu' i casi di rifiuto: regole non valide, voce senza regole, doppia accettazione.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { EFFECT_RULE_KEYS } from '../utils/effectInstances';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, allyRulesEffectId, getAllyBuffEntry } from './allyBuffCatalog';
import { effectNameIt, getEffectById, getEffectLibrary } from './effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBuffBonus } from '../utils/conditionModifiers';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyEntry, acceptAllyOffer, ROUNDS_MARGIN } from '../utils/allyEffects';
import { addManualAllyOffer, getAllyOffers, isValidAllyRules } from '../utils/allyOffers';
import type { AllyBuffEntry, ReceivedOffer } from '../utils/allyOffers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    } as Character);

const offer = (key: string, extra: Partial<ReceivedOffer> = {}): ReceivedOffer =>
    ({ key, kind: 'spell', fromUid: 'u-anna', fromName: 'Anna', ...extra });
const receive = (o: ReceivedOffer, from: Character = base()): Character => recalculateCharacter(acceptAllyOffer(from, o));
const resistance = (c: Character, type: string) => c.resistances.filter(r => r.type === type && r.source?.kind === 'effect').map(r => r.value);
const effectBuff = (c: Character, selector: string) => c.buffs.find(b => b.selector === selector && b.source?.startsWith('effect:'));

const L7B_KEYS = [
    'composition:rallying-anthem', 'composition:song-of-strength', 'composition:triple-time', 'spell:valiant-anthem',
    'spell:benediction', 'spell:entwined-roots', 'ability:necromancer:ectoplasmic-aura',
];
// Scudi Frantumati era una voce `rules` (lotto L7b): dal Lotto 3 degli impulsi e' una voce di libreria (stessa chiave, stesso effetto: +1 di circostanza alla CA)
const SHATTERSHIELDS_KEY = 'ability:kineticist:shattershields';

describe('catalogo L7b: forma delle voci', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('le sette voci ci sono, tutte con regole scritte a mano valide; Scudi Frantumati e\' ora di libreria', () => {
        expect(getAllyBuffEntry(SHATTERSHIELDS_KEY)!.source.type).toBe('library');
        for (const key of L7B_KEYS) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(e.source.type, key).toBe('rules');
            expect(isValidAllyRules(e.source.type === 'rules' ? e.source.rules : undefined), key).toBe(true);
        }
        // (le tre giunzioni d'aura del lotto L7c sono voci `rules` come queste: le prova allyBuffCatalogL7c.test.ts; i bonus di scudo: utils/allyShieldOffers.test.ts)
        const shieldLot = ['ability:guardian:blanket-defense', 'ability:guardian:shield-from-arrows', 'ability:commander:shielded-recovery', 'spell:shields-of-the-spirit', 'ability:champion:security', 'ability:champion:greater-security'];
        // le tattiche del Comandante (`ownedBy.tactic`) le prova utils/tacticOffers.test.ts
        const tactic = (e: (typeof ALLY_BUFF_CATALOG)[number]) => !!e.ownedBy && 'tactic' in e.ownedBy;
        expect(ALLY_BUFF_CATALOG.filter(e => !tactic(e) && e.source.type === 'rules' && !e.grantedByJunction && !e.grantedBy && !e.grantedByItem && !e.grantedByClass && !e.grantedByHeritage && !e.grantedByFeature && !e.grantedByParagon && !e.extraRuleKeys && !shieldLot.includes(e.key)).map(e => e.key)).toEqual(L7B_KEYS);
    });

    it('round come nelle descrizioni (1 round = 1, 1 minuto = 10, 10 minuti = 100); le posture non hanno durata', () => {
        const rounds = Object.fromEntries(L7B_KEYS.map(k => [k, getAllyBuffEntry(k)!.rounds]));
        expect(rounds).toEqual({
            'composition:rallying-anthem': 1,
            'composition:song-of-strength': 1,
            'composition:triple-time': 1,
            'spell:valiant-anthem': 1,
            'spell:benediction': 10,
            'spell:entwined-roots': 100,
            'ability:necromancer:ectoplasmic-aura': 100,
        });
    });

    it('solo le voci con numeri che salgono col grado hanno minRank/maxRank, e il minimo e\' il grado base dell\'effetto', () => {
        for (const key of L7B_KEYS) {
            const e = getAllyBuffEntry(key)!;
            const def = getEffectById(allyRulesEffectId(key))!;
            expect(def.rankable, key).toBe(['composition:rallying-anthem', 'spell:entwined-roots'].includes(key));
            expect(e.maxRank !== undefined, key).toBe(def.rankable);
            if (def.rankable) expect(e.minRank, key).toBe(def.level);
        }
    });

    it('l\'effetto ha nome e descrizione della voce, nome italiano delle traduzioni, e non entra nella libreria del selettore', () => {
        for (const key of L7B_KEYS) {
            const e = getAllyBuffEntry(key)!;
            const def = getEffectById(allyRulesEffectId(key))!;
            expect(def.name, key).toBe(e.name);
            expect(def.description, key).toBe(e.description);
            expect(e.description?.trim(), key).toBeTruthy();
            expect(effectNameIt(def), key).toBe(e.nameIt);
            expect(getEffectLibrary().some(l => l.id === def.id), key).toBe(false);
        }
        expect(getEffectById('ally-rules:non-esiste')).toBeUndefined();
    });

    it('portate italiane: metri, mai piedi', () => {
        for (const key of L7B_KEYS) expect(getAllyBuffEntry(key)!.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
    });
});

describe('Inno di Raccolta: +1 stato a CA e TS, resistenza fisica pari a meta\' del grado', () => {
    const key = 'composition:rallying-anthem';

    it('grado 2: +1 stato a CA e ai tre TS, resistenza fisica 1; sorgente effect:Rallying Anthem; round 1 + margine', () => {
        const c = receive(offer(key, { kind: 'composition', rank: 2 }));
        expect(effectBuff(c, 'ac')).toMatchObject({ source: 'effect:Rallying Anthem', type: 'status', bonus: 1 });
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(getBuffBonus(c.buffs, save), save).toBe(1);
        expect(resistance(c, 'physical')).toEqual([1]);
        expect(c.activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
        expect(c.activeEffects![0].fromAlly).toEqual({ uid: 'u-anna', name: 'Anna', key });
        expect(c.activeEffects![0].effectId).toBe(allyRulesEffectId(key));
    });

    it('grado 4 -> 2, grado 5 -> 2, grado 10 -> 5', () => {
        const at = (rank: number) => resistance(receive(offer(key, { rank })), 'physical');
        expect([at(4), at(5), at(10)]).toEqual([[2], [2], [5]]);
    });

    it('grado assente, sotto il minimo (1) o oltre il massimo (99): vale 2 (1 di resistenza), 2 e 10 (5)', () => {
        expect(resistance(receive(offer(key)), 'physical')).toEqual([1]);
        expect(resistance(receive(offer(key, { rank: 1 })), 'physical')).toEqual([1]);
        expect(resistance(receive(offer(key, { rank: 99 })), 'physical')).toEqual([5]);
    });

    it('il +1 di stato non si somma a un altro bonus di stato alla CA (stesso tipo: vale il piu\' alto)', () => {
        const withBenediction = receive(offer('spell:benediction', { fromUid: 'u-bea', fromName: 'Bea' }));
        const both = receive(offer(key, { rank: 2 }), withBenediction);
        expect(both.activeEffects).toHaveLength(2);
        expect(getBuffBonus(both.buffs, 'ac')).toBe(1);
    });
});

describe('Canto della Forza: +1 stato alle prove di Atletica', () => {
    const key = 'composition:song-of-strength';

    it('+1 stato ad Atletica, round 1 + margine, nessun grado salvato', () => {
        const start = base();
        const c = receive(offer(key, { kind: 'composition' }));
        // selettore «athletics» di Foundry = bonus «skill-athletics» della scheda
        expect(effectBuff(c, 'skill-athletics')).toMatchObject({ source: 'effect:Song of Strength', type: 'status', bonus: 1 });
        expect(getBuffBonus(start.buffs, 'skill-athletics')).toBe(0);
        expect(getBuffBonus(c.buffs, 'skill-athletics')).toBe(1);
        expect(getBuffBonus(c.buffs, 'skill-acrobatics')).toBe(0);
        expect(c.activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
        expect(c.activeEffects![0].rank).toBeUndefined();
    });

    it('il +1 alle CD contro Disarmare/Riposizionare/Spingere/Sgambettare non e\' un bonus sempre attivo a Tempra e Riflessi', () => {
        const c = receive(offer(key, { kind: 'composition' }));
        expect(getBuffBonus(c.buffs, 'fortitude')).toBe(0);
        expect(getBuffBonus(c.buffs, 'reflex')).toBe(0);
    });

    it('il grado dalla rete e\' ignorato (voce non scalabile)', () => {
        const c = receive(offer(key, { kind: 'composition', rank: 7 }));
        expect(getBuffBonus(c.buffs, 'skill-athletics')).toBe(1);
        expect(c.activeEffects![0].rank).toBeUndefined();
    });

    it('le CD contro le azioni di Atletica sono un modificatore opzionale sul tiro: +1 stato a Tempra/Riflessi, con le quattro azioni come condizione', () => {
        const mods = listOptionalRollModifiers(receive(offer(key, { kind: 'composition' }))).filter(m => m.source === 'Song of Strength');
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status', selectors: ['fortitude', 'reflex'] });
        expect(mods[0].conditions).toEqual(['action:disarm', 'action:reposition', 'action:trip', 'action:shove']);
    });
});

describe('Tempo Triplo e Inno Valoroso: +10 piedi di stato a tutte le Velocita\' (+1 stato ai tiri per colpire)', () => {
    it('Tempo Triplo: Velocita\' di terra +3 m (10 ft) e nient\'altro', () => {
        const start = base();
        const c = receive(offer('composition:triple-time', { kind: 'composition' }));
        expect(c.speed.land).toBe(start.speed.land + 10);
        expect(c.buffs.filter(b => b.source?.startsWith('effect:'))).toEqual([]);
        expect(c.activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
    });

    it('Inno Valoroso: +10 ft alla Velocita\' e +1 stato ai tiri per colpire', () => {
        const start = base();
        const c = receive(offer('spell:valiant-anthem'));
        expect(c.speed.land).toBe(start.speed.land + 10);
        // selettore «attack-roll» di Foundry = bonus «attack» della scheda
        expect(effectBuff(c, 'attack')).toMatchObject({ source: 'effect:Valiant Anthem', type: 'status', bonus: 1 });
        expect(getBuffBonus(start.buffs, 'attack')).toBe(0);
    });

    it('i due bonus di stato alla Velocita\' non si sommano (+10, non +20)', () => {
        const start = base();
        const one = receive(offer('composition:triple-time', { kind: 'composition' }));
        const both = receive(offer('spell:valiant-anthem', { fromUid: 'u-bea', fromName: 'Bea' }), one);
        expect(both.activeEffects).toHaveLength(2);
        expect(both.speed.land).toBe(start.speed.land + 10);
    });
});

describe('Benedizione: +1 stato alla CA (10 round)', () => {
    it('+1 stato alla CA e niente ai tiri salvezza; round 10 + margine', () => {
        const start = base();
        const c = receive(offer('spell:benediction'));
        expect(effectBuff(c, 'ac')).toMatchObject({ source: 'effect:Benediction', type: 'status', bonus: 1 });
        expect(getBuffBonus(start.buffs, 'ac')).toBe(0);
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(getBuffBonus(c.buffs, save), save).toBe(0);
        expect(c.activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
    });
});

describe('Radici Intrecciate (grado 5+, fino a 5 creature): resistenza 5 a contundente e perforante, 10 dal grado 7, 15 dal 9', () => {
    const key = 'spell:entwined-roots';
    const both = (c: Character) => [resistance(c, 'bludgeoning'), resistance(c, 'piercing')];

    it('grado 5: 5 a contundente e perforante, niente ai tagli; round 100 + margine', () => {
        const c = receive(offer(key, { rank: 5 }));
        expect(both(c)).toEqual([[5], [5]]);
        expect(resistance(c, 'slashing')).toEqual([]);
        expect(c.activeEffects![0].roundsRemaining).toBe(100 + ROUNDS_MARGIN);
    });

    it('grado 6 -> 5; grado 7 -> 10; grado 8 -> 10; grado 9 -> 15; grado 10 -> 15', () => {
        const at = (rank: number) => both(receive(offer(key, { rank }))).map(r => r[0]);
        // [contundente, perforante] per ogni grado
        expect([6, 7, 8, 9, 10].map(at)).toEqual([[5, 5], [10, 10], [10, 10], [15, 15], [15, 15]]);
    });

    it('grado assente o sotto il minimo (1): vale 5 -> 5, mai meno', () => {
        expect(both(receive(offer(key)))).toEqual([[5], [5]]);
        expect(both(receive(offer(key, { rank: 1 })))).toEqual([[5], [5]]);
    });
});

describe('Scudi Frantumati e Aura Ectoplasmatica: +1 di circostanza alla CA', () => {
    it('Scudi Frantumati: +1 circostanza alla CA, nessuna durata (postura)', () => {
        const c = receive(offer('ability:kineticist:shattershields', { kind: 'ability' }));
        expect(effectBuff(c, 'ac')).toMatchObject({ source: 'effect:Shattershields', type: 'circumstance', bonus: 1 });
        expect(c.activeEffects![0].roundsRemaining).toBeUndefined();
        expect(c.activeEffects![0].fromAlly).toMatchObject({ key: 'ability:kineticist:shattershields' });
    });

    it('Aura Ectoplasmatica: +1 circostanza alla CA per 10 minuti (100 round + margine)', () => {
        const c = receive(offer('ability:necromancer:ectoplasmic-aura', { kind: 'ability' }));
        expect(effectBuff(c, 'ac')).toMatchObject({ source: 'effect:Ectoplasmic Aura', type: 'circumstance', bonus: 1 });
        expect(c.activeEffects![0].roundsRemaining).toBe(100 + ROUNDS_MARGIN);
    });

    it('bonus di circostanza e di stato alla CA sono tipi diversi e si sommano', () => {
        const c = receive(offer('ability:necromancer:ectoplasmic-aura', { kind: 'ability' }), receive(offer('spell:benediction', { fromUid: 'u-bea', fromName: 'Bea' })));
        expect(c.activeEffects).toHaveLength(2);
        expect(getBuffBonus(c.buffs, 'ac')).toBe(2);
    });
});

describe('accettazione delle voci `rules`: rifiuti e idempotenza', () => {
    const entryWith = (rules: unknown): AllyBuffEntry => ({
        key: 'spell:finto', name: 'Finto', nameIt: 'Finto', category: 'spell', range: 'x', rangeIt: 'x', rounds: 1,
        source: { type: 'rules', rules: rules as never, level: 1 },
    });
    const o = offer('spell:finto');

    it('una voce con regole valide si accetta (controprova per i rifiuti sotto)', () => {
        const start = base();
        // l'effetto della voce finta non e' nel catalogo: serve solo a provare che la strada `rules` non e' bloccata dalla forma
        const c = acceptAllyEntry(start, entryWith([{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 }]), o);
        expect(c).not.toBe(start);
        expect(c.activeEffects).toHaveLength(1);
    });

    it('regole non valide non si accettano: chiave non applicabile, FlatModifier senza selettore o tipo, Resistance senza valore, lista vuota, non array', () => {
        const start = base();
        const invalid: unknown[] = [
            [{ key: 'DamageDice', selector: 'strike-damage', value: 1 }],
            [{ key: 'FlatModifier', type: 'status', value: 1 }],
            [{ key: 'FlatModifier', selector: 'ac', value: 1 }],
            [{ key: 'FlatModifier', selector: 'ac', type: 'status' }],
            [{ key: 'Resistance', type: 'fire' }],
            [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 }, { key: 'Strike' }],
            [],
            'FlatModifier',
            undefined,
        ];
        for (const rules of invalid) {
            const c = acceptAllyEntry(start, entryWith(rules), o);
            expect(c, JSON.stringify(rules)).toBe(start);
        }
    });

    it('lista vuota: rifiutata se arriva senza promemoria, accettata solo per una voce di catalogo solo-promemoria (noteKeys)', () => {
        const start = base();
        expect(acceptAllyEntry(start, { ...entryWith([]), noteKeys: [] }, o)).toBe(start);
        const noteOnly = acceptAllyEntry(start, { ...entryWith([]), noteKeys: ['effects.note.restfulBanner1'] }, o);
        expect(noteOnly).not.toBe(start);
        expect(noteOnly.activeEffects).toHaveLength(1);
        // un elenco rovinato resta un rifiuto anche con noteKeys
        expect(acceptAllyEntry(start, { ...entryWith(undefined), noteKeys: ['effects.note.restfulBanner1'] }, o)).toBe(start);
    });

    it('offerta senza concedente o chiave sconosciuta: nessun effetto', () => {
        const start = base();
        expect(acceptAllyOffer(start, offer('composition:triple-time', { fromUid: '' }))).toBe(start);
        expect(acceptAllyOffer(start, offer('spell:non-esiste'))).toBe(start);
    });

    it('doppia accettazione della stessa (concedente, chiave): una sola istanza; concedenti diversi: due istanze', () => {
        const once = acceptAllyOffer(base(), offer('spell:benediction'));
        expect(acceptAllyOffer(once, offer('spell:benediction'))).toBe(once);
        const other = acceptAllyOffer(once, offer('spell:benediction', { fromUid: 'u-bea', fromName: 'Bea' }));
        expect(other.activeEffects).toHaveLength(2);
        expect(new Set(other.activeEffects!.map(e => e.id)).size).toBe(2);
    });

    it('l\'offerta non porta regole: i campi extra della rete (rules, source) sono ignorati', () => {
        const hostile = { ...offer('spell:benediction'), rules: [{ key: 'FlatModifier', selector: 'ac', type: 'untyped', value: 99 }], source: { type: 'rules', rules: [] } } as unknown as ReceivedOffer;
        const c = receive(hostile);
        expect(getBuffBonus(c.buffs, 'ac')).toBe(1);
    });
});

describe('offerta manuale -> accettazione di una voce `rules` (grado limitato dal livello del concedente)', () => {
    it('un concedente di 8° livello offre Inno di Raccolta al grado 10: viaggia al grado 4, chi riceve ha resistenza 2', () => {
        let giver = base();
        giver = addManualAllyOffer(giver, { key: 'composition:rallying-anthem', rank: 10 });
        const published = getAllyOffers(giver).find(p => p.key === 'composition:rallying-anthem')!;
        expect(published).toMatchObject({ kind: 'composition', rank: 4, rounds: 1 });
        const c = receive({ ...published, fromUid: 'u-anna', fromName: 'Anna' });
        expect(resistance(c, 'physical')).toEqual([2]);
    });

    it('Radici Intrecciate (grado minimo 5): un concedente di 8° livello (grado massimo 4) non puo\' lanciarle, l\'offerta e\' rifiutata', () => {
        const giver = base();
        expect(addManualAllyOffer(giver, { key: 'spell:entwined-roots', rank: 9 })).toBe(giver);
        // pubblicazione di un'offerta gia' salvata prima di un calo di livello: non esce
        expect(getAllyOffers({ ...giver, manualAllyOffers: [{ key: 'spell:entwined-roots', rank: 5 }] })).toEqual([]);
    });

    it('Radici Intrecciate a 10° livello: grado 5 (richiesto 9, limitato a 5); a 18° livello il grado 9 viaggia e da\' 15', () => {
        const at = (level: number, rank: number) => addManualAllyOffer({ ...base(), level }, { key: 'spell:entwined-roots', rank });
        const low = getAllyOffers(at(10, 9)).find(p => p.key === 'spell:entwined-roots')!;
        expect([low.rank, low.rounds]).toEqual([5, 100]);
        const high = getAllyOffers(at(18, 9)).find(p => p.key === 'spell:entwined-roots')!;
        expect(high.rank).toBe(9);
        expect(resistance(receive({ ...high, fromUid: 'u-anna', fromName: 'Anna' }), 'piercing')).toEqual([15]);
    });

    it('Inno di Raccolta e\' un trucchetto che si potenzia da solo: il grado e\' sempre ceil(livello/2), anche se ne chiedi uno piu\' basso o nessuno', () => {
        const rankAt = (level: number, rank?: number) =>
            getAllyOffers(addManualAllyOffer({ ...base(), level }, { key: 'composition:rallying-anthem', ...(rank !== undefined ? { rank } : {}) })).find(p => p.key === 'composition:rallying-anthem')?.rank;
        expect([rankAt(4), rankAt(8, 2), rankAt(9, 2), rankAt(20, 2), rankAt(20)]).toEqual([2, 4, 5, 10, 10]);
        const bard20 = getAllyOffers(addManualAllyOffer({ ...base(), level: 20 }, { key: 'composition:rallying-anthem', rank: 2 })).find(p => p.key === 'composition:rallying-anthem')!;
        expect(resistance(receive({ ...bard20, fromUid: 'u-anna', fromName: 'Anna' }), 'physical')).toEqual([5]);
    });

    it('Inno di Raccolta sotto il 3° livello (grado massimo 1 < minimo 2): non si offre', () => {
        const giver = { ...base(), level: 2 };
        expect(addManualAllyOffer(giver, { key: 'composition:rallying-anthem' })).toBe(giver);
    });
});

describe('una sola composizione attiva per volta', () => {
    const keys = (c: Character) => (c.manualAllyOffers ?? []).map(o => o.key);

    it('offrire Inno di Raccolta dopo Inno Coraggioso toglie il primo', () => {
        let c = addManualAllyOffer(base(), { key: 'composition:courageous-anthem' });
        expect(keys(c)).toEqual(['composition:courageous-anthem']);
        c = addManualAllyOffer(c, { key: 'composition:rallying-anthem' });
        expect(keys(c)).toEqual(['composition:rallying-anthem']);
        expect(getAllyOffers(c).map(p => p.key)).toEqual(['composition:rallying-anthem']);
    });

    it('incantesimi e capacita\' non sono composizioni: restano (anche Inno Valoroso, che non ha il tratto composizione)', () => {
        let c = addManualAllyOffer(base(), { key: 'spell:valiant-anthem' });
        c = addManualAllyOffer(c, { key: 'spell:benediction' });
        c = addManualAllyOffer(c, { key: 'composition:triple-time' });
        c = addManualAllyOffer(c, { key: 'composition:song-of-strength' });
        expect(keys(c).sort()).toEqual(['composition:song-of-strength', 'spell:benediction', 'spell:valiant-anthem']);
    });

    it('rilanciare la stessa composizione la sostituisce, non la duplica', () => {
        let c = addManualAllyOffer(base(), { key: 'composition:triple-time' });
        c = addManualAllyOffer(c, { key: 'composition:triple-time' });
        expect(keys(c)).toEqual(['composition:triple-time']);
    });
});

describe('le regole scritte a mano coincidono con quelle dell\'effetto Foundry corrispondente', () => {
    const read = (path: string) => JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/pf2e', path), 'utf8')) as { system: { rules: Array<Record<string, unknown>> } };
    // Foundry: solo le regole che la scheda applica, senza `slug`, e una regola per tipo di resistenza (l'effetto di Radici Intrecciate ne ha una con due tipi)
    const comparable = (rules: Array<Record<string, unknown>>) =>
        rules
            .filter(r => EFFECT_RULE_KEYS.has(String(r.key)))
            .map(r => { const { slug: _slug, ...rest } = r; return rest; })
            .flatMap(r => (Array.isArray(r.type) ? r.type.map(type => ({ ...r, type })) : [r]));
    const FOUNDRY: Record<string, string> = {
        'composition:rallying-anthem': 'spell-effects/spell-effect-rallying-anthem.json',
        'composition:song-of-strength': 'spell-effects/spell-effect-song-of-strength.json',
        'composition:triple-time': 'spell-effects/spell-effect-triple-time.json',
        'spell:valiant-anthem': 'spell-effects/spell-effect-valiant-anthem.json',
        'spell:benediction': 'spell-effects/spell-effect-benediction.json',
        'spell:entwined-roots': 'spell-effects/spell-effect-entwined-roots.json',
        // Aura Ectoplasmatica: nessun effetto Foundry (il talento non ha regole), il +1 viene dal testo: provato sopra
    };

    it('ogni voce `rules` con un effetto Foundry ha le stesse regole applicabili', () => {
        const withoutEffect = L7B_KEYS.filter(k => !(k in FOUNDRY));
        expect(withoutEffect).toEqual(['ability:necromancer:ectoplasmic-aura']);
        for (const [key, path] of Object.entries(FOUNDRY)) {
            const entry = getAllyBuffEntry(key)!;
            if (entry.source.type !== 'rules') throw new Error(key);
            expect(comparable(entry.source.rules as Array<Record<string, unknown>>), key).toEqual(comparable(read(path).system.rules));
        }
    });

    it('il livello base della voce e\' quello dell\'effetto Foundry (grado dell\'incantesimo)', () => {
        for (const [key, path] of Object.entries(FOUNDRY)) {
            const j = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/pf2e', path), 'utf8')) as { system: { level?: { value?: number } } };
            const entry = getAllyBuffEntry(key)!;
            if (entry.source.type !== 'rules' || !j.system.level?.value) continue;
            // gli effetti di feat (Scudi Frantumati) hanno livello 0/1 nel JSON: il livello del talento (12) e' piu' utile e non si confronta
            if (key.startsWith('ability:')) continue;
            expect(entry.source.level, key).toBe(j.system.level.value);
        }
    });
});
