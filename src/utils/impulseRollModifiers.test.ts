import { describe, it, expect, afterEach } from 'vitest';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import {
    armImpulseDamage,
    splitImpulseDamage,
    getImpulseAttackModifier,
    getImpulseDamageBuffs,
    getBlastDamageModifier,
    appendImpulseDamageFlat,
    extractImpulseDamageParts,
    buildImpulseDamageFormula,
    isImpulseInitialDamagePart,
    getImpulseAttackBreakdown,
    getImpulseSecondaryDamage,
    cleanImpulseFormula,
    hasDiscardedExtraDamage,
    healingRollFormula,
    getImpulseDamageButtons,
} from './impulseRollModifiers';
import { getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import { getCourageousAnthemScopedRollModifiers } from './bardComposition';
import type { Buff, Character } from '../types/character';
import { simplifyFoundryFormula, extractDamageFromDescription, ProficiencyRank } from './pf2e-math';

const buff = (over: Partial<Buff> & Pick<Buff, 'bonus' | 'type' | 'selector'>): Buff => ({
    id: Math.random().toString(36).slice(2),
    name: 'Buff',
    ...over,
});

/** Bardo di livello 18 (con Dedica del Cineticista l'Inno di Coraggio offre la spunta sugli impulsi). */
const bardL18 = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18 });

describe('getImpulseAttackModifier (condizioni e buff sull\'attacco d\'impulso)', () => {
    it('Spaventato 1 → −1', () => {
        expect(getImpulseAttackModifier({ conditions: [{ id: 'frightened', value: 1 }], buffs: [] })).toBe(-1);
    });
    it('Maldestro 2 → invariato (Des, non Cos)', () => {
        expect(getImpulseAttackModifier({ conditions: [{ id: 'clumsy', value: 2 }], buffs: [] })).toBe(0);
    });
    it('Risucchiato 2 → −2 (l\'attacco d\'impulso usa Cos)', () => {
        expect(getImpulseAttackModifier({ conditions: [{ id: 'drained', value: 2 }], buffs: [] })).toBe(-2);
    });
    it('Spaventato 2 + Risucchiato 1 → −2 (stesse penalità di stato: vale la peggiore)', () => {
        expect(getImpulseAttackModifier({
            conditions: [{ id: 'frightened', value: 2 }, { id: 'drained', value: 1 }], buffs: [],
        })).toBe(-2);
    });
    it('Eroismo + Benedizione (stato +1 e +1) → +1, non +2; impulse-attack e attack condividono il pool', () => {
        const buffs = [
            buff({ bonus: 1, type: 'status', selector: 'attack' }),
            buff({ bonus: 1, type: 'status', selector: 'impulse-attack' }),
        ];
        expect(getImpulseAttackModifier({ conditions: [], buffs })).toBe(1);
    });
    it('bonus di tipi diversi si sommano; senza tipo si somma', () => {
        const buffs = [
            buff({ bonus: 1, type: 'status', selector: 'attack' }),
            buff({ bonus: 2, type: 'circumstance', selector: 'attack' }),
            buff({ bonus: 1, type: 'penalty', selector: 'attack' }),
            buff({ bonus: 1, type: 'penalty', selector: 'attack' }),
        ];
        expect(getImpulseAttackModifier({ conditions: [], buffs })).toBe(1 + 2 + 2);
    });
    it('buff condizionali o filtrati per tratti d\'arma non entrano', () => {
        const buffs = [
            buff({ bonus: 2, type: 'status', selector: 'attack', condition: 'contro paura' }),
            buff({ bonus: 2, type: 'item', selector: 'attack', weaponTraits: ['agile'] }),
        ];
        expect(getImpulseAttackModifier({ conditions: [], buffs })).toBe(0);
    });
    it('due penalità di circostanza −1 e −2 → −2', () => {
        const buffs = [
            buff({ bonus: -1, type: 'circumstance', selector: 'attack' }),
            buff({ bonus: -2, type: 'circumstance', selector: 'attack' }),
        ];
        expect(getImpulseAttackModifier({ conditions: [], buffs })).toBe(-2);
    });
});

describe('getBlastDamageModifier (Esplosione Elementale)', () => {
    const base = { conMod: 4, consumePower: 0, usesStrength: false, strDamage: 0, forcefulDamage: 0 };
    const none = { conditions: [], buffs: [] as Buff[] };

    it('2 azioni: Cos 4 → +4; 1 azione → 0', () => {
        expect(getBlastDamageModifier(none, { ...base, isTwoActions: true })).toBe(4);
        expect(getBlastDamageModifier(none, { ...base, isTwoActions: false })).toBe(0);
    });
    it('liv 10, Cos +4, Consume Power (5): 2 azioni → +5 (non +9); 1 azione → +5', () => {
        expect(getBlastDamageModifier(none, { ...base, isTwoActions: true, consumePower: 5 })).toBe(5);
        expect(getBlastDamageModifier(none, { ...base, isTwoActions: false, consumePower: 5 })).toBe(5);
    });
    it('buff di stato +1: 1 azione senza Consume Power → +1', () => {
        const buffs = [buff({ bonus: 1, type: 'status', selector: 'damage' })];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false })).toBe(1);
    });
    it('buff di stato +1 con 2 azioni Cos +4 → +4 (non +5)', () => {
        const buffs = [buff({ bonus: 1, type: 'status', selector: 'damage' })];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: true })).toBe(4);
    });
    it('buff di stato +1 e +2: vale il più alto; con Consume Power 5 vale 5', () => {
        const buffs = [
            buff({ bonus: 1, type: 'status', selector: 'damage' }),
            buff({ bonus: 2, type: 'status', selector: 'damage' }),
        ];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false })).toBe(2);
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false, consumePower: 5 })).toBe(5);
    });
    it('buff di circostanza +1 si somma in entrambi i casi', () => {
        const buffs = [buff({ bonus: 1, type: 'circumstance', selector: 'damage' })];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false })).toBe(1);
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: true })).toBe(5);
    });
    it('forceful (circostanza) compete con un buff di circostanza ai danni', () => {
        const buffs = [buff({ bonus: 1, type: 'circumstance', selector: 'damage' })];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false, forcefulDamage: 2 })).toBe(2);
    });
    it('Forza si somma (non ha tipo); Indebolito 1 in mischia → −1 sulla parte di Forza', () => {
        const melee = { ...base, isTwoActions: false, usesStrength: true, strDamage: 3 };
        expect(getBlastDamageModifier(none, melee)).toBe(3);
        expect(getBlastDamageModifier({ conditions: [{ id: 'enfeebled', value: 1 }], buffs: [] }, melee)).toBe(2);
    });
    it('Indebolito 1 a distanza (senza Forza) → invariato', () => {
        expect(getBlastDamageModifier({ conditions: [{ id: 'enfeebled', value: 1 }], buffs: [] }, { ...base, isTwoActions: false })).toBe(0);
    });
    it('buff senza tipo si sommano; buff non "damage" non contano', () => {
        const buffs = [
            buff({ bonus: 1, type: 'penalty', selector: 'damage' }),
            buff({ bonus: 1, type: 'penalty', selector: 'damage' }),
            buff({ bonus: 5, type: 'status', selector: 'attack' }),
        ];
        expect(getBlastDamageModifier({ conditions: [], buffs }, { ...base, isTwoActions: false })).toBe(2);
    });
});

describe('getImpulseDamageBuffs (impulsi con danno)', () => {
    it('stato +1 e +2 → +2; circostanza +1 si somma → +3; nessun buff → 0', () => {
        expect(getImpulseDamageBuffs({ buffs: [] })).toBe(0);
        const buffs = [
            buff({ bonus: 1, type: 'status', selector: 'damage' }),
            buff({ bonus: 2, type: 'status', selector: 'damage' }),
            buff({ bonus: 1, type: 'circumstance', selector: 'damage' }),
        ];
        expect(getImpulseDamageBuffs({ buffs })).toBe(3);
    });
});

describe('appendImpulseDamageFlat', () => {
    it('0 → formula invariata; vuota → vuota', () => {
        expect(appendImpulseDamageFlat('2d6+4', 0)).toBe('2d6+4');
        expect(appendImpulseDamageFlat('', 2)).toBe('');
    });
    it('somma al modificatore finale o lo aggiunge', () => {
        expect(appendImpulseDamageFlat('2d6+4', 1)).toBe('2d6+5');
        expect(appendImpulseDamageFlat('2d6', 2)).toBe('2d6+2');
        expect(appendImpulseDamageFlat('2d6+4', -4)).toBe('2d6');
        expect(appendImpulseDamageFlat('2d6', -1)).toBe('2d6-1');
        // lavora su una sola formula: con più termini il modificatore va in coda (la scelta della parte spetta a buildImpulseDamageFormula)
        expect(appendImpulseDamageFlat('2d6 + 1d4', 1)).toBe('2d6 + 1d4+1');
    });
});

describe('Consume Power sugli impulsi di metallo con @Damage (getImpulseDamageBuffs)', () => {
    // Consume Power: bonus di stato pari a metà livello ai danni del prossimo impulso di metallo (effetto Foundry: selettori
    // inline-damage + impulse-damage, tratti metal + impulse), non solo all'Esplosione.
    it('senza buff: il bonus previsto dal testo (metà livello)', () => {
        expect(getImpulseDamageBuffs({ buffs: [] }, 5)).toBe(5);
    });
    it('con Inno +1 di stato: due bonus di stato non si sommano, vale il più alto', () => {
        const buffs = [buff({ bonus: 1, type: 'status', selector: 'damage' })];
        expect(getImpulseDamageBuffs({ buffs }, 5)).toBe(5);
        expect(getImpulseDamageBuffs({ buffs }, 0)).toBe(1);
        expect(getImpulseDamageBuffs({ buffs: [buff({ bonus: 7, type: 'status', selector: 'damage' })] }, 5)).toBe(7);
    });
    it('un bonus di circostanza si somma a Consume Power', () => {
        const buffs = [buff({ bonus: 1, type: 'circumstance', selector: 'damage' })];
        expect(getImpulseDamageBuffs({ buffs }, 5)).toBe(6);
    });
});

describe('extractImpulseDamageParts + buildImpulseDamageFormula (danno persistente)', () => {
    const desc = 'Deals @Damage[2d6[fire]] damage and the target takes @Damage[1d4[persistent,fire]] damage.';
    it('riconosce la parte persistente', () => {
        expect(extractImpulseDamageParts(desc)).toEqual([
            { formula: '2d6', persistent: false },
            { formula: '1d4', persistent: true },
        ]);
    });
    it('+1 di stato ai danni: sul danno iniziale, il persistente resta invariato', () => {
        expect(buildImpulseDamageFormula(extractImpulseDamageParts(desc), 1)).toBe('2d6+1 + 1d4');
    });
    it('penalità: stessa regola (prima parte non persistente)', () => {
        expect(buildImpulseDamageFormula(extractImpulseDamageParts(desc), -1)).toBe('2d6-1 + 1d4');
    });
    it('persistente scritto per primo: il bonus va alla prima parte non persistente', () => {
        const d = '@Damage[1d4[persistent,fire]] and @Damage[2d6[fire]]';
        expect(buildImpulseDamageFormula(extractImpulseDamageParts(d), 2)).toBe('1d4 + 2d6+2');
    });
    it('solo danno persistente: nessun modificatore', () => {
        expect(buildImpulseDamageFormula(extractImpulseDamageParts('@Damage[1d4[persistent,fire]]'), 3)).toBe('1d4');
    });
    it('più tipi nello stesso tag (virgola di primo livello): una sola parte iniziale riceve il bonus', () => {
        expect(buildImpulseDamageFormula(extractImpulseDamageParts('@Damage[2d4[slashing],1d6[piercing]]'), 1)).toBe('2d4+1 + 1d6');
    });
    it('parti già semplificate col personaggio (es. @actor.level) e flat 0: formula invariata', () => {
        const parts = extractImpulseDamageParts('@Damage[(floor((@actor.level -6)/4)+2)d6[slashing]] @Damage[2d6[persistent,cold]]');
        expect(buildImpulseDamageFormula(parts, 0)).toBe('(floor((@actor.level -6)/4)+2)d6 + 2d6');
    });
    it('virgole dentro le parentesi (ternary, max) non separano le parti', () => {
        const hell = '@Damage[(ternary(gte(@actor.level,20),17,13))d6[piercing]|options:area-damage] damage';
        expect(extractImpulseDamageParts(hell)).toEqual([{ formula: '(ternary(gte(@actor.level,20),17,13))d6', persistent: false }]);
        const razors = '@Damage[(floor((@actor.level -12)/2)+9)d6[slashing]|options:area-damage] and @Damage[(floor((max(12,@actor.level)-12)/2)+3)[slashing]]';
        expect(extractImpulseDamageParts(razors)).toEqual([
            { formula: '(floor((@actor.level -12)/2)+9)d6', persistent: false },
            { formula: '(floor((max(12,@actor.level)-12)/2)+3)', persistent: false },
        ]);
    });
    it('Hell of 1,000,000 Needles al 18°: il bonus (Consume Power incluso) va sull\'unica parte, formula valutata', () => {
        const hell = '@Damage[(ternary(gte(@actor.level,20),17,13))d6[piercing]|options:area-damage] damage';
        const parts = extractImpulseDamageParts(hell).map(p => ({ ...p, formula: simplifyFoundryFormula(p.formula, { level: 18 } as Character) }));
        expect(parts).toHaveLength(1);
        expect(buildImpulseDamageFormula(parts, getImpulseDamageBuffs({ buffs: [] }, 9))).toBe('13d6+9');
    });
    it('extractDamageFromDescription (SpellsPanel): stessa correzione, una sola parte per Hell of 1,000,000 Needles', () => {
        expect(extractDamageFromDescription('@Damage[(ternary(gte(@actor.level,20),17,13))d6[piercing]|options:area-damage] damage'))
            .toEqual(['(ternary(gte(@actor.level,20),17,13))d6']);
    });
    it('Rain of Razors al 14°: la formula con max(12,@actor.level) si valuta (3 + floor((14-12)/2) = 4)', () => {
        expect(simplifyFoundryFormula('(floor((max(12,@actor.level)-12)/2)+3)', { level: 14 } as Character)).toBe('4');
    });
    it('nessuna parte → stringa vuota', () => {
        expect(extractImpulseDamageParts('no damage here')).toEqual([]);
        expect(buildImpulseDamageFormula([], 2)).toBe('');
    });
});

describe('impulsi che curano: i bonus ai danni non si applicano (lotto V punto 1)', () => {
    const balm = 'It regains @Damage[(floor((max(1,@actor.level)-1)/2)+1)d8[healing]] HP and gains resistance 2 to fire.';
    it('la parte di cura è marcata e non è danno iniziale', () => {
        const parts = extractImpulseDamageParts(balm);
        expect(parts).toEqual([{ formula: '(floor((max(1,@actor.level)-1)/2)+1)d8', persistent: false, healing: true }]);
        expect(isImpulseInitialDamagePart(parts[0])).toBe(false);
    });
    it('+1 di stato ai danni su una cura (Balsamo dell\'Oceano): la formula resta senza bonus', () => {
        expect(buildImpulseDamageFormula(extractImpulseDamageParts(balm), 1)).toBe('(floor((max(1,@actor.level)-1)/2)+1)d8');
    });
    it('cura con tipi multipli [vitality,healing] (Prodotto Fresco): nessun bonus', () => {
        const d = '@Damage[((floor((max(1,@actor.level)-1)/2)+1)d4+(floor((max(1,@actor.level)-1)/2)*5+1))[vitality,healing]] HP';
        const parts = extractImpulseDamageParts(d);
        expect(parts[0].healing).toBe(true);
        expect(buildImpulseDamageFormula(parts, 2)).toBe(parts[0].formula);
    });
    it('danno e cura nella stessa descrizione: il tiro del danno è solo il danno (+1), la cura è un tiro a parte senza bonus (lotto V3 punto 4)', () => {
        const d = 'deals @Damage[2d6[fire]] damage and the ally regains @Damage[1d8[healing]] HP';
        const parts = extractImpulseDamageParts(d);
        expect(buildImpulseDamageFormula(parts, 1)).toBe('2d6+1');
        expect(getImpulseSecondaryDamage(parts, 1)).toEqual([{ kind: 'healing', formula: '1d8', healing: true }]);
    });
    it('cura scritta per prima: il tiro del danno è comunque il danno, la card segue lo stesso ordine (danno poi cura)', () => {
        const d = 'regains @Damage[1d8[healing]] HP and deals @Damage[2d6[fire]] damage';
        const parts = extractImpulseDamageParts(d);
        expect(buildImpulseDamageFormula(parts, 1)).toBe('2d6+1');
        expect(getImpulseSecondaryDamage(parts, 1).map(s => [s.kind, s.formula])).toEqual([['healing', '1d8']]);
    });
    it('impulso che cura soltanto: la cura è il tiro principale e non c\'è un secondo bottone di cura', () => {
        const parts = extractImpulseDamageParts('It regains @Damage[2d8[healing]] HP.');
        expect(buildImpulseDamageFormula(parts, 1)).toBe('2d8');
        expect(getImpulseSecondaryDamage(parts, 1)).toEqual([]);
    });
    it('dati reali: gli impulsi del Cinetista con cura (Balsamo, Prodotto Fresco, Pizzico d\'Erbe, Albero della Dualità) hanno solo parti di cura', () => {
        for (const name of ["Ocean's Balm", 'Fresh Produce', 'Dash of Herbs', 'Tree of Duality']) {
            const feat = getFeats().find(f => f.name === name);
            expect(feat, name).toBeDefined();
            const parts = extractImpulseDamageParts(feat!.rawDescription || feat!.description);
            expect(parts.length, name).toBeGreaterThan(0);
            expect(parts.every(p => p.healing), name).toBe(true);
            expect(parts.some(isImpulseInitialDamagePart), name).toBe(false);
        }
    });
});

describe('getImpulseAttackBreakdown (riga "Attacco impulso", lotto V punto 2)', () => {
    const pc = (over: Record<string, unknown> = {}) => ({
        level: 14,
        abilityScores: { con: 18 },
        conditions: [],
        buffs: [] as Buff[],
        ...over,
    }) as unknown as Parameters<typeof getImpulseAttackBreakdown>[0];

    it('L14 Esperto, Cos +4: Cos 4 + Prof 4 + Liv 14 + 0 = 22, come il bonus delle card', () => {
        expect(getImpulseAttackBreakdown(pc(), ProficiencyRank.Expert)).toEqual({ con: 4, prof: 4, level: 14, item: 0, total: 22 });
    });
    it('un buff +1 di stato all\'attacco entra nell\'ultimo addendo e nel totale (la somma degli addendi = totale)', () => {
        const b = getImpulseAttackBreakdown(pc({ buffs: [buff({ bonus: 1, type: 'status', selector: 'attack' })] }), ProficiencyRank.Expert);
        expect(b.item).toBe(1);
        expect(b.con + b.prof + b.level + b.item).toBe(b.total);
        expect(b.total).toBe(23);
    });
    it('Spaventato 2 → addendo −2 e totale 20', () => {
        const b = getImpulseAttackBreakdown(pc({ conditions: [{ id: 'frightened', name: 'Frightened', value: 2 }] }), ProficiencyRank.Expert);
        expect(b.item).toBe(-2);
        expect(b.con + b.prof + b.level + b.item).toBe(b.total);
        expect(b.total).toBe(20);
    });
    it('variante "competenza senza livello": livello 0 e Prof = valore del grado, somma = totale', () => {
        const b = getImpulseAttackBreakdown(pc({ variantRules: { proficiencyWithoutLevel: true } }), ProficiencyRank.Master);
        expect(b.level).toBe(0);
        expect(b.con + b.prof + b.level + b.item).toBe(b.total);
    });
    it('addestrato a L1, Cos +3: 3 + 2 + 1 = 6', () => {
        expect(getImpulseAttackBreakdown(pc({ level: 1, abilityScores: { con: 16 } }), ProficiencyRank.Trained)).toEqual({ con: 3, prof: 2, level: 1, item: 0, total: 6 });
    });
    it('B048, valori a mano: L7 Esperto Cos +4 (4+4+7 = 15), buff +1 di stato e Spaventato 2 (penalità di stato −2): stato netto −1, totale 14', () => {
        const b = getImpulseAttackBreakdown(
            pc({ level: 7, buffs: [buff({ bonus: 1, type: 'status', selector: 'attack' })], conditions: [{ id: 'frightened', name: 'Frightened', value: 2 }] }),
            ProficiencyRank.Expert,
        );
        expect(b).toEqual({ con: 4, prof: 4, level: 7, item: -1, total: 14 });
        // la card e la riga mostrano lo stesso numero: la somma degli addendi mostrati
        expect(b.con + b.prof + b.level + b.item).toBe(14);
    });
});

describe('tiri a parte: terreno, mantenimento, alternative (lotto V punto 3, description reali)', () => {
    const parts = (name: string) => {
        const feat = getFeats().find(f => f.name === name);
        expect(feat, name).toBeDefined();
        return extractImpulseDamageParts(feat!.rawDescription || feat!.description);
    };
    const kinds = (name: string) => parts(name).map(p => p.secondary ?? (p.healing ? 'heal' : p.persistent ? 'persistent' : 'main'));
    const lvl = (level: number) => ({ level } as Character);
    const evaluated = (name: string, level: number) => parts(name).map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, lvl(level))) }));

    it('Pioggia di Rasoi al 14°: tiro iniziale = 10d6 + Consume Power (7), terreno a parte (4)', () => {
        expect(kinds('Rain of Razors')).toEqual(['main', 'terrain']);
        const ev = evaluated('Rain of Razors', 14);
        expect(buildImpulseDamageFormula(ev, getImpulseDamageBuffs({ buffs: [] }, 7))).toBe('10d6+7');
        expect(getImpulseSecondaryDamage(ev)).toEqual([{ kind: 'terrain', formula: '4', healing: false }]);
        // Il terreno è danno: i buff ai danni sempre attivi valgono anche lì (decisione utente), Consume Power no (già fuori dal flat)
        expect(getImpulseSecondaryDamage(ev, getImpulseDamageBuffs({ buffs: [buff({ bonus: 1, type: 'status', selector: 'damage' })] }))).toEqual([{ kind: 'terrain', formula: '5', healing: false }]);
    });
    it('Colonna Rovente: il danno per quadretto è terreno, quello iniziale no', () => {
        expect(kinds('Scorching Column')).toEqual(['main', 'terrain']);
    });
    it('Inferno di 1.000.000 Aghi: il 3d12 elettrico è di mantenimento, il danno per quadretto è terreno; tiro iniziale al 18° con Consume Power = 13d6+9', () => {
        expect(kinds('Hell of 1,000,000 Needles')).toEqual(['main', 'sustain', 'terrain']);
        const ev = evaluated('Hell of 1,000,000 Needles', 18);
        expect(buildImpulseDamageFormula(ev, getImpulseDamageBuffs({ buffs: [] }, 9))).toBe('13d6+9');
        expect(getImpulseSecondaryDamage(ev).map(s => [s.kind, s.formula])).toEqual([['sustain', '3d12'], ['terrain', '6']]);
    });
    it('Mille Frustate del Salice Piangente: il danno al mantenimento è a parte', () => {
        expect(kinds('The Thousand Lashes of the Weeping Willow')).toEqual(['main', 'sustain']);
    });
    it('Scarica Lampo: "ogni creatura che attraversi" è il danno iniziale (non terreno): formula non vuota', () => {
        expect(kinds('Lightning Dash')).toEqual(['main']);
        expect(buildImpulseDamageFormula(evaluated('Lightning Dash', 10), 0)).toBe('4d12');
    });
    it('Pelle Spinosa: il danno di ritorsione è l\'unico danno (il "each time" del paragrafo dopo non lo scarta)', () => {
        expect(kinds('Spike Skin')).toEqual(['main']);
        expect(buildImpulseDamageFormula(evaluated('Spike Skin', 10), 0)).not.toBe('');
    });
    it('solo danno di terreno/aura (Rovo di Spine, Argini Frastagliati, Nimbo Termico): è il danno principale, card e tiro come prima', () => {
        for (const name of ['Ravel of Thorns', 'Jagged Berms', 'Thermal Nimbus']) {
            expect(kinds(name), name).toEqual(['main']);
            expect(buildImpulseDamageFormula(parts(name), 0), name).not.toBe('');
            expect(getImpulseSecondaryDamage(parts(name)), name).toEqual([]);
        }
    });
    it('il bonus ai danni va sul danno iniziale (tiro principale) e, con lo stesso flat, anche sul tiro a parte del terreno', () => {
        const text = 'takes @Damage[2d6[fire]] damage. A creature takes @Damage[3[fire]] damage each time it moves into one of these squares.';
        const parts = extractImpulseDamageParts(text);
        // il terreno non è nel tiro principale: il +1 è solo sul danno iniziale
        expect(buildImpulseDamageFormula(parts, 1)).toBe('2d6+1');
        // ma è danno: il suo bottone a parte riceve lo stesso +1 (lotto V3 punto 1)
        expect(getImpulseSecondaryDamage(parts, 1)).toEqual([{ kind: 'terrain', formula: '4', healing: false }]);
    });
    it('la frase non sconfina nel paragrafo successivo (</p>)', () => {
        const html = '<p>The target takes @Damage[2d6[fire]] damage.</p><p>A creature takes a penalty each time it moves into the area.</p>';
        expect(extractImpulseDamageParts(html)).toEqual([{ formula: '2d6', persistent: false }]);
    });
    it('Pizzico d\'Erbe: la cura per le ferite è un\'alternativa a parte, non si somma alla prima', () => {
        expect(kinds('Dash of Herbs')).toEqual(['heal', 'alternative']);
        const ev = evaluated('Dash of Herbs', 8);
        // L8: floor((8-6)/2)+2 = 3 dadi; con un buff +3 ai danni attivo la cura resta senza +N, sia quella base sia l'alternativa
        expect(buildImpulseDamageFormula(ev, 3)).toBe('3d8+4');
        expect(getImpulseSecondaryDamage(ev, 3)).toEqual([{ kind: 'alternative', formula: '3d10+4', healing: true }]);
    });
    it('tutti gli impulsi con @Damage hanno un tiro iniziale non vuoto (nessun danno principale perso), salvo il Falò Vivente (solo extra delle Esplosioni)', () => {
        const impulses = getFeats().filter(f => f.traits.includes('impulse') && f.name !== 'Living Bonfire' && (f.rawDescription || f.description).includes('@Damage'));
        expect(impulses.length).toBeGreaterThan(20);
        for (const f of impulses) {
            const ps = extractImpulseDamageParts(f.rawDescription || f.description);
            expect(buildImpulseDamageFormula(ps, 0), f.name).not.toBe('');
        }
    });
    it('elenco chiuso degli impulsi con tiri a parte (nessun altro impulso ne ha)', () => {
        const withSecondary: Record<string, string> = {};
        for (const f of getFeats().filter(f => f.traits.includes('impulse'))) {
            const ps = extractImpulseDamageParts(f.rawDescription || f.description);
            if (ps.some(p => p.secondary)) withSecondary[f.name] = ps.map(p => p.secondary ?? (p.healing ? 'heal' : p.persistent ? 'pers' : 'main')).join(',');
        }
        expect(withSecondary).toEqual({
            'Scorching Column': 'main,terrain',
            'Dash of Herbs': 'heal,alternative',
            'Rain of Razors': 'main,terrain',
            'Hell of 1,000,000 Needles': 'main,sustain,terrain',
            'The Shattered Mountain Weeps': 'main,terrain',
            'The Thousand Lashes of the Weeping Willow': 'main,sustain',
        });
    });
    it('dedup per tipo: una cura da 2d8 non scarta un danno da 2d8', () => {
        const text = 'deals @Damage[2d8[fire]] damage and the ally regains @Damage[2d8[healing]] HP';
        expect(extractImpulseDamageParts(text)).toHaveLength(2);
    });
});

describe('tiri a parte con i buff ai danni (lotto V3 punto 1, description reali)', () => {
    const feat = (name: string) => getFeats().find(f => f.name === name)!;
    const evaluated = (name: string, level: number) =>
        extractImpulseDamageParts(feat(name).rawDescription || feat(name).description)
            .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, { level } as Character)) }));
    const plusOne = getImpulseDamageBuffs({ buffs: [buff({ bonus: 1, type: 'status', selector: 'damage' })] });

    it('Inferno di 1.000.000 Aghi con +1 di stato ai danni: mantenimento 3d12+1, terreno 7; senza buff invariati', () => {
        const ev = evaluated('Hell of 1,000,000 Needles', 18);
        expect(getImpulseSecondaryDamage(ev, plusOne).map(s => [s.kind, s.formula])).toEqual([['sustain', '3d12+1'], ['terrain', '7']]);
        expect(getImpulseSecondaryDamage(ev).map(s => [s.kind, s.formula])).toEqual([['sustain', '3d12'], ['terrain', '6']]);
    });
    it('Consume Power vale solo sul tiro iniziale: i tiri a parte ricevono il flat senza (flat con Consume Power 9 = 9, senza = 1)', () => {
        const ev = evaluated('Hell of 1,000,000 Needles', 18);
        expect(buildImpulseDamageFormula(ev, getImpulseDamageBuffs({ buffs: [buff({ bonus: 1, type: 'status', selector: 'damage' })] }, 9))).toBe('13d6+9');
        expect(getImpulseSecondaryDamage(ev, plusOne)[0].formula).toBe('3d12+1');
    });
    it('la cura alternativa (Pizzico d\'Erbe) e il danno persistente non ricevono il buff', () => {
        expect(getImpulseSecondaryDamage(evaluated('Dash of Herbs', 8), plusOne)[0].formula).toBe('3d10+4');
        const parts = [{ formula: '1d4', persistent: true, secondary: 'terrain' as const }];
        expect(getImpulseSecondaryDamage(parts, 1)[0].formula).toBe('1d4');
    });
    it('Rovo di Spine (solo terreno: è il danno principale) riceve il buff dal tiro principale, non c\'è tiro a parte', () => {
        const ev = evaluated('Ravel of Thorns', 10);
        expect(getImpulseSecondaryDamage(ev, plusOne)).toEqual([]);
        // L10: floor((10-4)/4)+2 = 3 di terreno piatto, +1 = 4
        expect(buildImpulseDamageFormula(ev, 0)).toBe('3');
        expect(buildImpulseDamageFormula(ev, 1)).toBe('4');
    });
});

describe('cleanImpulseFormula: parentesi esterne', () => {
    it('toglie le parentesi che racchiudono tutta la formula, non quelle parziali', () => {
        expect(cleanImpulseFormula('(3d8+4)')).toBe('3d8+4');
        expect(cleanImpulseFormula('((3)d8+4)')).toBe('(3)d8+4');
        expect(cleanImpulseFormula('(2d6)+3')).toBe('(2d6)+3');
        expect(cleanImpulseFormula('(6)')).toBe('6');
        expect(cleanImpulseFormula('2d6 + 0')).toBe('2d6');
    });
});

describe('danni aggiuntivi di altri (lotto V3 punto 2): non sono il danno dell\'impulso', () => {
    const feat = (name: string) => getFeats().find(f => f.name === name)!;
    const ev = (name: string, level: number) =>
        extractImpulseDamageParts(feat(name).rawDescription || feat(name).description)
            .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, { level } as Character)) }));

    it('Accendere il Sole (L18): card e tiro solo 7d6; con +1 di stato ai danni 7d6+1; il +1d6 degli alleati non c\'è', () => {
        const parts = ev('Ignite the Sun', 18);
        expect(parts).toEqual([{ formula: '7d6', persistent: false }]);
        expect(buildImpulseDamageFormula(parts, 0)).toBe('7d6');
        expect(buildImpulseDamageFormula(parts, 1)).toBe('7d6+1');
        expect(getImpulseSecondaryDamage(parts, 1)).toEqual([]);
    });
    it('Corona della Furia della Tempesta: solo il danno dell\'aura 2d12, non l\'extra delle Esplosioni d\'aria', () => {
        expect(ev('Crowned in Tempest\'s Fury', 18).map(p => p.formula)).toEqual(['2d12']);
    });
    it('Falò Vivente: l\'unico @Damage è l\'extra delle Esplosioni a distanza dal falò (spunta in ImpulsePanel): nessuna parte, nessun tiro', () => {
        expect(ev('Living Bonfire', 4)).toEqual([]);
        expect(buildImpulseDamageFormula(ev('Living Bonfire', 4), 1)).toBe('');
        expect(getImpulseSecondaryDamage(ev('Living Bonfire', 4), 1)).toEqual([]);
    });
    it('elenco chiuso: solo questi impulsi hanno un @Damage scartato come extra di altri tiri (stessa regola del codice)', () => {
        const dropped = getFeats().filter(f => f.traits.includes('impulse'))
            .filter(f => hasDiscardedExtraDamage(f.rawDescription || f.description))
            .map(f => f.name).sort();
        expect(dropped).toEqual(['Crowned in Tempest\'s Fury', 'Ignite the Sun', 'Living Bonfire']);
    });
});

describe('Inno di Coraggio armato su un impulso con persistente, cura e terreno: solo il danno iniziale', () => {
    const anthem: OptionalRollModifier = { id: 'anthem', name: 'Courageous Anthem', bonus: 1, bonusType: 'status', selectors: ['impulse-damage'], conditions: [], source: 'Courageous Anthem' };
    afterEach(() => clearArmedModifiers());
    const persistentDesc = 'Deals @Damage[2d6[fire]] damage and the target takes @Damage[1d4[persistent,fire]] damage.';
    // danno iniziale + cura + persistente di terreno (frase "for every square"): il terreno è un tiro a parte
    const mixed = 'Deals @Damage[2d6[fire]] damage and the ally regains @Damage[1d8[healing]] HP. The area is hazardous terrain: for every square a creature moves, it takes @Damage[1d4[persistent,fire]] damage.';

    it('splitImpulseDamage separa il termine iniziale dagli altri (il buff sempre attivo va sull\'iniziale)', () => {
        expect(splitImpulseDamage(extractImpulseDamageParts(persistentDesc), 1)).toEqual({ damage: '2d6+1 + 1d4', initialDamage: '2d6+1', otherDamage: '1d4' });
        // un solo termine iniziale: i campi separati non servono
        expect(splitImpulseDamage([{ formula: '2d6', persistent: false }], 0)).toEqual({ damage: '2d6' });
        // solo persistente o sola cura: nessun danno iniziale e nessun modificatore
        expect(splitImpulseDamage([{ formula: '1d4', persistent: true }], 3)).toEqual({ damage: '1d4', initialDamage: '', otherDamage: '1d4' });
        expect(splitImpulseDamage([{ formula: '1d8', persistent: false, healing: true }], 3)).toEqual({ damage: '1d8', initialDamage: '', otherDamage: '1d8', healing: true });
    });

    it('+1 armato: 2d6+1 sul danno iniziale, il persistente 1d4 resta intero', () => {
        setArmedModifier(anthem, true);
        const r = armImpulseDamage(splitImpulseDamage(extractImpulseDamageParts(persistentDesc), 0), false);
        expect(r.formula).toBe('2d6+1 + 1d4');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('critico: si tira la formula normale e il totale si raddoppia, il +1 è comunque solo sul danno iniziale (2d6+1 + 1d4)', () => {
        setArmedModifier(anthem, true);
        const r = armImpulseDamage(splitImpulseDamage(extractImpulseDamageParts(persistentDesc), 0), true);
        expect(r.formula).toBe('2d6+1+1d4');
        expect(r.multiply).toMatchObject({ factor: 2, undoubledDice: 0, undoubledFlat: 0 });
    });

    it('danno iniziale + cura + persistente di terreno: +1 solo sul danno iniziale, né cura né terreno sono nel tiro principale', () => {
        const parts = extractImpulseDamageParts(mixed);
        expect(parts.map(p => p.secondary ?? (p.healing ? 'heal' : p.persistent ? 'pers' : 'main'))).toEqual(['main', 'heal', 'terrain']);
        setArmedModifier(anthem, true);
        const r = armImpulseDamage(splitImpulseDamage(parts, 0), false);
        expect(r.formula).toBe('2d6+1');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('cura scritta prima del danno: la spunta va comunque al danno iniziale', () => {
        const parts = extractImpulseDamageParts('regains @Damage[1d8[healing]] HP and deals @Damage[2d6[fire]] damage');
        setArmedModifier(anthem, true);
        expect(armImpulseDamage(splitImpulseDamage(parts, 0), false).formula).toBe('2d6+1');
    });

    it('danno + persistente + cura: la cura resta fuori, il persistente nel tiro senza bonus', () => {
        const parts = extractImpulseDamageParts('Deals @Damage[2d6[fire]] damage, the target takes @Damage[1d4[persistent,fire]] damage, and the ally regains @Damage[1d8[healing]] HP.');
        expect(splitImpulseDamage(parts, 1)).toEqual({ damage: '2d6+1 + 1d4', initialDamage: '2d6+1', otherDamage: '1d4' });
    });

    it('impulso con solo persistente o sola cura: la spunta non entra nel tiro e resta armata', () => {
        setArmedModifier(anthem, true);
        for (const p of [{ formula: '1d4', persistent: true }, { formula: '1d8', persistent: false, healing: true as const }]) {
            const r = armImpulseDamage(splitImpulseDamage([p], 0), false);
            expect(r.formula).toBe(p.formula);
            expect(r.labelSuffix).toBe('');
        }
        expect(getArmedModifiers()).toHaveLength(1);
    });

    it('tiro di cura a parte: nessuna spunta ai danni armata (nemmeno senza scope) vi entra, e resta armata', () => {
        setArmedModifier(anthem, true);
        const r = armImpulseDamage({ ...healingRollFormula('1d8') }, false);
        expect(r).toEqual({ formula: '1d8', labelSuffix: '' });
        expect(getArmedModifiers()).toHaveLength(1);
        // critico: stessa formula, totale ×2, senza il +1
        const crit = armImpulseDamage({ ...healingRollFormula('1d8') }, true);
        expect(crit.formula).toBe('1d8');
        expect(crit.multiply?.factor).toBe(2);
    });

    it('impulso con un solo termine (o Esplosione): invariato, il +1 va in coda alla formula', () => {
        setArmedModifier(anthem, true);
        expect(armImpulseDamage({ damage: '2d6+4' }, false).formula).toBe('2d6+4+1');
    });

    // Prova del brief F2: 9d10 iniziale + 7d4 persistente (Retch Rust a livelli alti): il +1 solo sulla parte iniziale
    it('9d10 iniziale + 7d4 persistente con Inno armato: formula iniziale 9d10+1, persistente 7d4 senza +1', () => {
        const parts = [{ formula: '9d10', persistent: false }, { formula: '7d4', persistent: true }];
        const split = splitImpulseDamage(parts, 0);
        expect(split).toEqual({ damage: '9d10 + 7d4', initialDamage: '9d10', otherDamage: '7d4' });
        setArmedModifier(anthem, true);
        const r = armImpulseDamage(split, false);
        expect(r.formula).toBe('9d10+1 + 7d4');
        expect(r.labelSuffix).not.toBe('');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('critico con 9d10 + 7d4: 9d10+1 + 7d4 tirati una volta e ×2 (il +1 sul solo iniziale, il persistente senza bonus)', () => {
        const split = splitImpulseDamage([{ formula: '9d10', persistent: false }, { formula: '7d4', persistent: true }], 0);
        setArmedModifier(anthem, true);
        expect(armImpulseDamage(split, true).formula).toBe('9d10+1+7d4');
    });

    it('con il buff sempre attivo (+1 di stato) il persistente resta senza bonus e la spunta non si somma (stesso tipo)', () => {
        // Come ImpulsePanel.handleOpenImpulseDiceBox: buff di stato +1 ai danni già nel flat, Inno di Coraggio offerto sullo stesso pool
        const withBuff: Character = { ...bardL18(), buffs: [buff({ selector: 'damage', type: 'status', bonus: 1 })] };
        const flat = getImpulseDamageBuffs(withBuff);
        expect(flat).toBe(1);
        const split = splitImpulseDamage([{ formula: '9d10', persistent: false }, { formula: '7d4', persistent: true }], flat);
        expect(split).toEqual({ damage: '9d10+1 + 7d4', initialDamage: '9d10+1', otherDamage: '7d4' });
        // il +1 di stato è già nel tiro: l'Inno non offre una spunta ai danni (nemmeno armandola si somma)
        const anthemMods = getCourageousAnthemScopedRollModifiers(withBuff, 'impulse', 'impulse:test', 0);
        expect(anthemMods.modifiers.map(m => m.selectors[0])).not.toContain('impulse-damage');
        anthemMods.modifiers.forEach(m => setArmedModifier(m, true));
        expect(armImpulseDamage({ ...split, scopeKey: anthemMods.scopeKey }, false).formula).toBe('9d10+1 + 7d4');
    });
});

describe('Retch Rust (danno iniziale + persistente reali): il +1 dell\'Inno di Coraggio solo sull\'iniziale', () => {
    afterEach(() => clearArmedModifiers());

    // Stessi passi di ImpulsePanel.handleOpenImpulseDiceBox (righe 612-632): parti dalla description, formule valutate sul PG,
    // splitImpulseDamage con il buff sempre attivo, spunte dell'Inno legate all'impulso, armImpulseDamage sul tiro
    it('description reale → split → armImpulseDamage: formula iniziale col +1, persistente senza', () => {
        const feat = getFeats().find(f => f.name === 'Retch Rust')!;
        const character = bardL18();
        const parts = extractImpulseDamageParts(feat.rawDescription || feat.description)
            .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, character)) }));
        const initial = parts.find(isImpulseInitialDamagePart)!;
        const persistent = parts.find(p => p.persistent && !p.healing && !p.secondary)!;
        expect(initial).toBeDefined();
        expect(persistent).toBeDefined();

        const split = splitImpulseDamage(parts, getImpulseDamageBuffs(character, 0));
        expect(split.initialDamage).toBe(initial.formula);
        expect(split.otherDamage).toBe(persistent.formula);

        const anthem = getCourageousAnthemScopedRollModifiers(character, 'impulse', `impulse:${feat.name}`, 0);
        const damageTick = anthem.modifiers.find(m => m.selectors[0] === 'impulse-damage')!;
        expect(damageTick).toBeDefined();
        setArmedModifier(damageTick, true);
        const armed = armImpulseDamage({ ...split, scopeKey: anthem.scopeKey }, false);

        expect(armed.formula).toBe(`${appendImpulseDamageFlat(initial.formula, 1)} + ${persistent.formula}`);
        expect(armed.formula.endsWith(` + ${persistent.formula}`)).toBe(true);
        expect(armed.formula.startsWith(appendImpulseDamageFlat(initial.formula, 1))).toBe(true);
        expect(getArmedModifiers()).toHaveLength(0);
    });
});

describe('bottoni del tiro dei danni nella finestra dadi: la cura ha un solo bottone "Cura", senza critico', () => {
    const feat = (name: string) => getFeats().find(f => f.name === name)!;
    const rolled = (name: string) => splitImpulseDamage(
        extractImpulseDamageParts(feat(name).rawDescription || feat(name).description).map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, { level: 8 } as Character)) })),
        0,
    );

    it('un impulso che cura soltanto (Pizzico d\'Erbe, Balsamo dell\'Oceano) ha il solo bottone della cura', () => {
        for (const name of ['Dash of Herbs', "Ocean's Balm"]) {
            const roll = rolled(name);
            expect(roll.healing, name).toBe(true);
            expect(getImpulseDamageButtons(roll), name).toEqual(['healing']);
        }
    });

    it('un tiro di cura a parte (healingRollFormula) ha il solo bottone della cura', () => {
        expect(getImpulseDamageButtons(healingRollFormula('1d8'))).toEqual(['healing']);
    });

    it('danno, danno + persistente e danno + cura: Danno e Critico', () => {
        expect(getImpulseDamageButtons({})).toEqual(['damage', 'critical']);
        expect(getImpulseDamageButtons(splitImpulseDamage([{ formula: '2d6', persistent: false }, { formula: '1d4', persistent: true }], 0))).toEqual(['damage', 'critical']);
        expect(getImpulseDamageButtons(splitImpulseDamage([{ formula: '2d6', persistent: false }, { formula: '1d8', persistent: false, healing: true }], 0))).toEqual(['damage', 'critical']);
        // solo persistente: è danno (ha critico)
        expect(getImpulseDamageButtons(splitImpulseDamage([{ formula: '1d4', persistent: true }], 0))).toEqual(['damage', 'critical']);
    });
});
