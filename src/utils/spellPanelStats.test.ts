import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellcastingStats } from './spellStats';
import { getFocusSpellStats, getFocusStatsGroups, getInnateStripRows, spellRowTradition, spellRowTraditionMismatch } from './spellPanelStats';

// SR17 (lotto 3 di SR7): numeri e segnalazioni della scheda incantesimi per fonte. Regola: Player Core p.403 / p.298.

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const cf = (name: string, level: number, choiceMap?: Record<string, string>, source: 'class' | 'ancestry' | 'archetype' = 'class') => ({
    featId: feat(name).id, level, source, slotType: source, ...(choiceMap ? { choiceMap } : {}),
});
const mk = (className: string, level: number, feats: unknown[] = [], extra: Partial<Character> = {}): Character => ({
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classes.find(c => c.name === className)!.id, level, feats, ...extra,
}) as unknown as Character;

const LAY_ON_HANDS = 'zNN9212H2FGfM7VS';
const blessed = () => cf('Blessed One Dedication', 2, undefined, 'archetype');
const roseWarden = () => cf('Rose Warden Dedication', 2, undefined, 'archetype');
const efreeti = () => cf('Efreeti Magic', 1, undefined, 'ancestry');
const ded = cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' }, 'archetype');
const pk = (level: number) => [cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10), cf('Perfect Ki Exemplar', 14), cf('Perfect Ki Grandmaster', 18)].filter(f => f.level <= level);

describe('SR17 punto 1: intestazione e tiri dei focus dalla fonte (B419)', () => {
    it('Guerriero 12 + Blessed One + Efreeti Magic: Lay on Hands è divino/Car (non il blocco neutro) con il grado della statistica base (esperto: l\'innato è esperto dal 12°)', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti()]));
        const st = getFocusSpellStats(c, LAY_ON_HANDS);
        expect(st.source).toMatchObject({ kind: 'devotion', tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(st.keyAbility).toBe('cha');
        expect(st.proficiency).toBe('expert');
        // modello «una statistica base unica» (coordinatore 2026-11-19): esperto al 12° = 12 + 4 + Car (prima: addestrato, 12 + 2)
        const cha = Math.floor(((c.abilityScores?.cha ?? 10) - 10) / 2);
        expect(st.profBonus).toBe(16);
        expect(st.baseSpellAttack).toBe(cha + 16);
        expect(st.baseSpellDC).toBe(10 + cha + 16);
        // la finestra dadi e la striscia leggono questa stessa funzione: coincidono con i numeri della fonte
        expect(st.spellAttack).toBe(getSpellcastingStats(c, { kind: 'source', source: st.source! }).spellAttack);
        // l'innato arcano resta a parte (esperto)
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'arcane' }).proficiency).toBe('expert');
    });

    it('le righe d\'intestazione dei focus sono una per fonte, con la tradizione della fonte', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti()]));
        const groups = getFocusStatsGroups(c, [LAY_ON_HANDS]);
        expect(groups).toHaveLength(1);
        expect(groups[0]).toMatchObject({ key: 'devotion:blessed-one-dedication', tradition: 'divine', spellIds: [LAY_ON_HANDS] });
        expect(groups[0].stats.proficiency).toBe('expert'); // la base (innato esperto al 12°), 2026-11-19
    });

    it('due fonti focus (Blessed One divino/Car + Holy Bloom divino/Sag): due righe con le proprie caratteristiche', () => {
        const c = recalculateCharacter(mk('Fighter', 10, [blessed(), roseWarden(), cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]));
        const bloomSpell = c.spellcasting!.focusSpells!.find(id => id !== LAY_ON_HANDS)!;
        const groups = getFocusStatsGroups(c, [LAY_ON_HANDS, bloomSpell]);
        expect(groups.map(g => [g.tradition, g.stats.keyAbility])).toEqual([['divine', 'cha'], ['divine', 'wis']]);
    });

    it('senza fonte propria il focus usa il blocco (comportamento di prima)', () => {
        const c = recalculateCharacter(mk('Monk', 9, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        const st = getFocusSpellStats(c, spellId('Inner Upheaval'));
        expect(st.keyAbility).toBe('wis');
        expect(st.proficiency).toBe('expert');
        expect(st.spellAttack).toBe(getSpellcastingStats(c, { kind: 'class' }).spellAttack);
        expect(getFocusSpellStats(c, 'non-esiste').source?.kind).toBe('class');
    });
});

describe('SR21 punto 2: strisce focus uguali raggruppate per valori', () => {
    it('Guerriero 10 con Blessed One + Student of Perfection + Perfect Ki Adept/Expert: una sola striscia occulta (non due identiche)', () => {
        const c = recalculateCharacter(mk('Fighter', 10, [blessed(), ded, ...pk(10)]));
        const groups = getFocusStatsGroups(c, c.spellcasting!.focusSpells!);
        const occult = groups.filter(g => g.tradition === 'occult');
        expect(occult).toHaveLength(1);
        expect(occult[0].stats).toMatchObject({ keyAbility: 'wis', proficiency: 'expert' });
        // gli incantesimi di entrambe le fonti (Adept ed Expert) stanno nell'unico gruppo, senza doppioni
        expect(new Set(occult[0].spellIds).size).toBe(occult[0].spellIds.length);
        // nessuna coppia di gruppi con gli stessi valori (tradizione + caratteristica + grado)
        const sig = groups.map(g => `${g.tradition}|${g.stats.keyAbility}|${g.stats.proficiency}`);
        expect(new Set(sig).size).toBe(sig.length);
    });

    it('SR21 punto 1 (superato, statistica base unica 2026-11-19): Guerriero 10 con innati reali (retaggio occulto, background divino) e Perfect Ki Expert: una sola striscia, occulta e divina esperte', () => {
        const c = recalculateCharacter({
            ...mk('Fighter', 10, [blessed(), ded, ...pk(10)]),
            heritageId: '3F5ffk7cmnrBhPcT', backgroundId: 'zodiac-bound', backgroundChoice: 'underworld-dragon',
        } as Character);
        const innate = c.spellcasting!.innateSpells!;
        expect(innate.map(s => s.tradition).sort()).toEqual(['divine', 'occult']);
        const rows = getInnateStripRows(c, innate);
        expect(rows).toHaveLength(1); // prima: due strisce (occulta esperta, divina addestrata): stesso grado, una riga sola
        expect(rows[0].traditions.sort()).toEqual(['divine', 'occult']);
        const cha = Math.floor(((c.abilityScores?.cha ?? 10) - 10) / 2);
        expect(rows[0].stats).toMatchObject({ proficiency: 'expert', spellAttack: cha + 14, spellDC: 10 + cha + 14 });
    });

    it('fonti con valori diversi restano separate (Blessed One divino/Car, Holy Bloom divino/Sag)', () => {
        const c = recalculateCharacter(mk('Fighter', 10, [blessed(), roseWarden(), cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]));
        const bloomSpell = c.spellcasting!.focusSpells!.find(id => id !== LAY_ON_HANDS)!;
        expect(getFocusStatsGroups(c, [LAY_ON_HANDS, bloomSpell])).toHaveLength(2);
    });
});

describe('SR17 punto 2: striscia innata con la tradizione (B092, Perfect Ki)', () => {
    const jewelEntry = () => {
        const jewel = feat('Awakened Jewel');
        return { featId: jewel.rawId || jewel.id, level: 1, source: 'ancestry' as const, choices: [spellId('Detect Magic')], choiceMap: { spell: spellId('Detect Magic') } };
    };

    it('Guerriero 10 con innato occulto (Awakened Jewel) + Perfect Ki Expert: occulta e divina esperte (una statistica base: la regola «solo occulto» e\' superata), una sola riga', () => {
        const c = recalculateCharacter(mk('Fighter', 10, [blessed(), jewelEntry(), ded, ...pk(10)]));
        const rows = getInnateStripRows(c, [{ tradition: 'occult' }, { tradition: 'divine' }]);
        expect(rows).toHaveLength(1); // prima: due righe (occulta esperta, divina addestrata)
        expect(rows[0].stats.proficiency).toBe('expert');
        // la finestra dadi chiama la stessa funzione con la tradizione della riga
        expect(getSpellcastingStats(c, { kind: 'innate', keyAbility: 'cha', tradition: 'occult' }).proficiency).toBe('expert');
        expect(getSpellcastingStats(c, { kind: 'innate', keyAbility: 'cha', tradition: 'divine' }).proficiency).toBe('expert');
    });

    it('Monaco con qi + Perfect Ki: l\'occulto vale esperto, un innato divino non scende sotto il grado di classe', () => {
        // Monaco 10: qi esperto (classe, 9°). Per gli innati vale la regola storica "il grado più alto del personaggio": divino = esperto.
        const c = recalculateCharacter(mk('Monk', 10, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' }), ded, ...pk(10), jewelEntry()]));
        const rows = getInnateStripRows(c, [{ tradition: 'occult' }, { tradition: 'divine' }]);
        expect(rows.find(r => r.traditions.includes('occult'))!.stats.proficiency).toBe('expert');
        // stesso grado per le due tradizioni: una sola riga, senza etichetta di tradizione obbligata
        expect(rows).toHaveLength(1);
        expect(rows[0].traditions.sort()).toEqual(['divine', 'occult']);
    });

    it('senza voci con tradizione resta la riga unica di prima (numeri innati senza tradizione)', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [efreeti()]));
        const rows = getInnateStripRows(c, []);
        expect(rows).toHaveLength(1);
        expect(rows[0].stats).toEqual(getSpellcastingStats(c, { kind: 'innate' }));
    });

    it('le voci con un\'altra caratteristica (Esoterica: Int) non entrano nella riga con Carisma', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [efreeti()]));
        const rows = getInnateStripRows(c, [{ tradition: 'arcane', keyAbility: 'int' }, { tradition: 'occult' }]);
        expect(rows).toHaveLength(1);
        expect(rows[0].traditions).toEqual(['occult']);
    });
});

describe('SR17 punto 3: incompatibilità di tradizione dalla fonte della riga', () => {
    // Un Guerriero con la dedica del Mago (blocco arcano) + Blessed One: Lay on Hands è un focus divino della fonte Blessed One
    const withArcaneBlock = () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti()]));
        return { ...c, spellcasting: { ...c.spellcasting!, archetypeCasting: 'Wizard Archetype', tradition: 'arcane' as const } } as Character;
    };
    const layOnHands = (traditions: string[]) => ({ id: LAY_ON_HANDS, traditions });

    it('un focus divino con elenco di tradizione divino non è segnato dal blocco arcano della dedica', () => {
        const c = withArcaneBlock();
        const spell = layOnHands(['divine']);
        // il vecchio confronto (blocco) lo segnava: arcano ≠ divino
        expect(spell.traditions.some(t => t === c.spellcasting!.tradition)).toBe(false);
        expect(spellRowTraditionMismatch(c, spell, true)).toBe(false);
        expect(spellRowTradition(c, LAY_ON_HANDS, true)).toBe('divine');
    });

    it('lo stesso incantesimo fuori dalla fonte (riga normale del blocco arcano) è segnato, come prima', () => {
        const c = withArcaneBlock();
        expect(spellRowTraditionMismatch(c, layOnHands(['divine']), false)).toBe(true);
        expect(spellRowTradition(c, LAY_ON_HANDS, false)).toBe('arcane');
        expect(spellRowTraditionMismatch(c, layOnHands(['arcane']), false)).toBe(false);
    });

    it('il Guerriero 12 con Blessed One + Efreeti Magic (nessun blocco di dedica) non segna mai Lay on Hands', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti()]));
        expect(spellRowTraditionMismatch(c, { id: LAY_ON_HANDS, traditions: [] }, true)).toBe(false);
        expect(spellRowTraditionMismatch(c, { id: LAY_ON_HANDS, traditions: ['divine'] }, true)).toBe(false);
    });

    it('un focus senza elenco di tradizioni (Lay on Hands reale) non è mai segnato', () => {
        const c = withArcaneBlock();
        const real = getSpells().find(s => s.id === LAY_ON_HANDS)!;
        expect(real.traditions).toEqual([]);
        expect(spellRowTraditionMismatch(c, real, true)).toBe(false);
    });
});
