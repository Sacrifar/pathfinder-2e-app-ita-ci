import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries } from '../data';
import { effectNameIt, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureByName } from '../data/classFeatures';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { getSuggestedEffects } from './effectSuggestions';
import { createActiveEffect, defaultEffectRank } from './effectInstances';
import { activateEffect } from './effectActivation';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';

// Lotto 1 «Impulsi del Cinetista nella libreria degli effetti»: gli effetti dei talenti-impulso (Foundry feat-effects) con regole già
// supportate (BaseSpeed, FlatModifier) sono voci di libreria; il talento posseduto (a livello sufficiente) li fa suggerire, l'attivazione
// la fa il giocatore. Fonte: descrizione del talento («You gain a fly Speed equal to your land Speed or 30 feet, whichever is greater»).

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]> = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)), ...extra,
    } as Character);
const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};
const on = (name: string): ActiveEffect => createActiveEffect(effect(name), `inst-${name}`, { rank: defaultEffectRank(effect(name)) });
const suggested = (c: Character) => getSuggestedEffects(c).map(s => s.def.name);
const withEffect = (c: Character, name: string): Character => recalculateCharacter(activateEffect(c, on(name)));

describe('Lotto 1 impulsi: Cyclonic Ascent', () => {
    it('Cinetista L8 con il talento: suggerito; attivo, volo = Velocità di terra o 9 m (30 ft), il maggiore', () => {
        const c = build(8, [['Cyclonic Ascent', 8]]);
        expect(suggested(c)).toContain('Cyclonic Ascent');
        expect(getSuggestedEffects(c).find(s => s.def.name === 'Cyclonic Ascent')).toMatchObject({ sourceType: 'feat', sourceNames: ['Cyclonic Ascent'] });
        expect(c.speed.land).toBe(25);
        expect(c.speed.fly ?? 0).toBe(0);
        expect(withEffect(c, 'Cyclonic Ascent').speed.fly).toBe(30);
    });

    it('con Velocità di terra 35 il volo è 35 (elfo 30 + Elisir del Ghepardo)', () => {
        const fast = build(8, [['Cyclonic Ascent', 8]], { ancestryId: ancestries.find(a => a.name === 'Elf')!.id, activeEffects: [on("Cheetah's Elixir (Lesser)")] });
        expect(fast.speed.land).toBe(35);
        expect(withEffect(fast, 'Cyclonic Ascent').speed.fly).toBe(35);
    });

    it('senza il talento, o con il talento sopra il livello attuale, non è suggerito', () => {
        expect(suggested(build(8))).not.toContain('Cyclonic Ascent');
        expect(suggested(build(7, [['Cyclonic Ascent', 8]]))).not.toContain('Cyclonic Ascent');
    });

    it('disattivato non cambia nulla', () => {
        expect(build(8, [['Cyclonic Ascent', 8]]).speed.fly ?? 0).toBe(0);
    });
});

describe('Lotto 1 impulsi: bonus alla Velocità, CA e tiri salvezza', () => {
    it('Steam Knight: +10 ft di stato alla Velocità di terra', () => {
        const c = build(8, [['Steam Knight', 1]]);
        expect(suggested(c)).toContain('Steam Knight');
        expect(withEffect(c, 'Steam Knight').speed.land).toBe(c.speed.land + 10);
    });

    it('Lava Leap: +2 di circostanza alla CA', () => {
        const c = build(8, [['Lava Leap', 4]]);
        expect(suggested(c)).toContain('Lava Leap');
        expect(getBuffBonus(withEffect(c, 'Lava Leap').buffs, 'ac')).toBe(2);
        expect(getBuffBonus(c.buffs, 'ac')).toBe(0);
    });

    it('Sea Glass Guardians: +1 di stato a CA e tiri salvezza', () => {
        const c = build(12, [['Sea Glass Guardians', 12]]);
        expect(suggested(c)).toContain('Sea Glass Guardians');
        const eff = withEffect(c, 'Sea Glass Guardians');
        expect(getBuffBonus(eff.buffs, 'ac')).toBe(1);
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(getBuffBonus(eff.buffs, save), save).toBe(1);
    });

    it('Shattershields: +1 di circostanza alla CA, suggerito dal talento', () => {
        const c = build(12, [['Shattershields', 12]]);
        expect(suggested(c)).toContain('Shattershields');
        expect(getBuffBonus(withEffect(c, 'Shattershields').buffs, 'ac')).toBe(1);
    });
});

describe('Lotto 1 impulsi: Born to the Trees', () => {
    it('scalata = Velocità di terra; il +1 di circostanza vale solo per Equilibrio, Salto in Lungo e in Alto', () => {
        const c = build(8, [['Born to the Trees', 4]]);
        expect(suggested(c)).toContain('Born to the Trees');
        const eff = withEffect(c, 'Born to the Trees');
        expect(eff.speed.climb).toBe(c.speed.land);
        // Il bonus non è fisso su Acrobatica/Atletica: è un modificatore opzionale legato alle azioni
        const optional = listOptionalRollModifiers(eff).filter(m => m.source === 'Born to the Trees');
        expect(optional.map(m => m.bonus)).toContain(1);
        expect(getBuffBonus(eff.buffs, 'skill-acrobatics' as never)).toBe(0);
        expect(getBuffBonus(eff.buffs, 'skill-athletics' as never)).toBe(0);
    });
});

describe('Lotto 1 impulsi: Ghosts in the Storm (fonte: la postura omonima)', () => {
    it('Cinetista L12 con il talento: suggerito con sourceNames; attivo, +2 di stato a Riflessi e Acrobatica', () => {
        const c = build(12, [['Ghosts in the Storm', 12]]);
        const found = getSuggestedEffects(c).find(s => s.def.name === 'Ghosts in the Storm');
        expect(found).toMatchObject({ sourceType: 'feat', sourceNames: ['Ghosts in the Storm'] });
        const eff = withEffect(c, 'Ghosts in the Storm');
        expect(getBuffBonus(eff.buffs, 'reflex')).toBe(2);
        expect(getBuffBonus(eff.buffs, 'skill-acrobatics' as never)).toBe(2);
        expect(getBuffBonus(c.buffs, 'reflex')).toBe(0);
    });

    it('sotto il livello del talento, o senza, non è suggerito', () => {
        expect(suggested(build(11, [['Ghosts in the Storm', 12]]))).not.toContain('Ghosts in the Storm');
        expect(suggested(build(12))).not.toContain('Ghosts in the Storm');
    });
});

describe('Lotto 1 impulsi: aure di giunzione non suggerite due volte', () => {
    // L'aura Junction (Air/Water) è già un'attivazione propria della scheda (spunta «Aura cinetica»): la libreria non la ripropone
    it('Cinetista con giunzione d\'aura dell\'Aria o dell\'Acqua: la voce di libreria non è suggerita', () => {
        for (const [gate, junction, name] of [['Air Gate', 'air_gate_aura_junction', 'Aura Junction (Air)'], ['Water Gate', 'water_gate_aura_junction', 'Aura Junction (Water)']] as const) {
            const c = build(5, [], {
                classSpecializationId: getClassFeatureByName(gate)!.id,
                kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: [junction] } },
            });
            expect(suggested(c).filter(n => n === name)).toEqual([]);
            // ...e la giunzione resta offerta una volta sola, dalla spunta «Aura cinetica» del pannello situazionale
            expect(JSON.stringify(collectSituationalEffects(c)).split('self:effect:kinetic-aura').length - 1, name).toBeGreaterThan(0);
        }
    });
});

describe('Lotto 1 impulsi: nomi italiani', () => {
    it('ogni voce ha il nome italiano del talento', async () => {
        await loadContentTranslations();
        const expected: Record<string, string> = {
            'Cyclonic Ascent': 'Ascesa Ciclonica',
            'Ghosts in the Storm': 'Spettri nella Tempesta',
            'Sea Glass Guardians': 'Guardiani del Vetro Marino',
            'Shattershields': 'Scudi Frantumati',
        };
        for (const name of ['Cyclonic Ascent', 'Steam Knight', 'Lava Leap', 'Born to the Trees', 'Sea Glass Guardians', 'Shattershields', 'Ghosts in the Storm']) {
            const it = effectNameIt(effect(name));
            expect(it, name).toBeTruthy();
            if (expected[name]) expect(it).toBe(expected[name]);
        }
    });
});
