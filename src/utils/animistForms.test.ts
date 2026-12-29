import { describe, expect, it } from 'vitest';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import type { Character } from '../types/character';
import { getBattleFormChoices, getBattleFormFamilyOptions, getBattleFormRankOptions, hasBattleFormTab } from './battleFormTab';
import { activateBattleForm, getActiveBattleForm } from './battleFormState';
import { computeBattleFormView } from './battleFormView';
import { recalculateCharacter } from './characterRecalculator';
import { hasBattleFormSource } from './inventorArmor';

const forest = 'stalker-in-darkened-boughs';
const ocean = 'lurker-in-devouring-dark';
const vessel = 'Darkened Forest Form';
const attune = (c: Character, ...boundApparitions: string[]) => recalculateCharacter({
    ...c, animistApparitions: { boundApparitions, primaryApparition: boundApparitions[0] },
});
const families = (c: Character) => getBattleFormFamilyOptions(c).families;
const shapes = (c: Character) => families(c).find(f => f.family === vessel)?.forms ?? [];
const feats = () => [talento('Walk the Wilds', 4), talento('Wind Seeker', 8), talento('Monstrous Inclinations', 16)];

describe('Forme dell’Animista', () => {
    it('Avatar automatico resta nel repertorio al 19° e 20° senza aprire Forma con tutto il catalogo', () => {
        const avatar = incantesimo('Avatar');
        for (const level of [19, 20]) {
            const crafter = attune(personaggio('Animist', { level }), 'crafter-in-the-vault');
            expect(crafter.spellcasting!.apparitionEntry!.knownSpells).toContain(avatar);
            expect(hasBattleFormSource(crafter)).toBe(true); // Manual armor switch
            expect.soft(hasBattleFormTab(crafter), String(level)).toBe(false);
            const stalker = attune(crafter, forest);
            expect(hasBattleFormTab(stalker)).toBe(true);
            expect(families(stalker).map(f => f.family).sort()).toEqual([vessel, 'Monstrosity Form']);
            expect.soft(hasBattleFormTab(attune(stalker, 'crafter-in-the-vault'))).toBe(false);

            const chosen = { ...crafter, spellcasting: { ...crafter.spellcasting!, knownSpells: [avatar] } };
            expect(hasBattleFormTab(chosen)).toBe(true);
            expect(getBattleFormFamilyOptions(chosen).fallbackAll).toBe(true);
        }
    });

    it('repertorio di una secondaria, cambio, rimozione e ritorno al grado 8 senza alterare il libro', () => {
        const c = attune(personaggio('Animist', { level: 16 }), 'crafter-in-the-vault', forest);
        const snapshot = JSON.stringify(c.spellcasting);
        expect(hasBattleFormTab(c)).toBe(true);
        expect(hasBattleFormSource(c)).toBe(true);
        expect(families(c).map(f => f.family)).toEqual(['Monstrosity Form']);
        expect(JSON.stringify(c.spellcasting)).toBe(snapshot);
        const down = recalculateCharacter({ ...c, level: 14 });
        expect(hasBattleFormTab(down)).toBe(false);
        expect(hasBattleFormTab(recalculateCharacter({ ...down, level: 15 }))).toBe(true);
        expect(hasBattleFormTab(attune(c, ocean))).toBe(true);
        expect(families(attune(c, ocean)).map(f => f.family)).toEqual(['Devouring Dark Form']);
        expect(hasBattleFormTab(attune(c))).toBe(false);
    });

    it('talenti nel repertorio, una sola riga anche con due fonti e gradi degli slot', () => {
        const c = attune(personaggio('Animist', { level: 16, feats: feats() }), ocean);
        expect(families(c).map(f => f.family).sort()).toEqual(['Aerial Form', 'Animal Form', 'Devouring Dark Form', 'Monstrosity Form']);
        const both = attune({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [incantesimo('Animal Form')] } }, forest);
        expect(families(both).filter(f => f.family === 'Animal Form')).toHaveLength(1);
        expect(both.spellcasting!.apparitionEntry!.knownSpells.filter(id => id === incantesimo('Monstrosity Form'))).toHaveLength(1);
        const down = recalculateCharacter({ ...c, level: 15 });
        expect(families(down).map(f => f.family)).not.toContain('Monstrosity Form');
        expect(families(attune(c, 'crafter-in-the-vault')).map(f => f.family)).not.toContain('Monstrosity Form');
        expect(families(attune(c)).map(f => f.family).filter(f => f === 'Monstrosity Form')).toHaveLength(0);
    });

    it('focus al grado automatico, forme delle soglie 1, 2, 5 e durata specifica', () => {
        const c = attune(personaggio('Animist', { level: 1 }), forest);
        expect(hasBattleFormTab(c)).toBe(true);
        expect(shapes(c).map(d => d.name)).toEqual(['Pest Form']);
        expect(activateBattleForm(c, { formId: shapes(c)[0].id }).battleForm?.roundsRemaining).toBe(10);
        const animal = recalculateCharacter({ ...c, level: 3 });
        expect(shapes(animal).some(d => d.variant === 'Bear')).toBe(true);
        expect(shapes(animal).some(d => d.name === 'Elemental Form')).toBe(false);
        const high = recalculateCharacter({ ...c, level: 9 });
        expect(shapes(high).some(d => d.name === 'Elemental Form')).toBe(true);
        for (const def of shapes(high)) expect(getBattleFormRankOptions(high, def, 'spell')).toEqual([5]);
        expect(shapes(high).some(d => d.variant === 'Bird')).toBe(false);
    });

    it('Wind Seeker dà +1 di status ad Acrobazia senza sommarlo a un +2', () => {
        const c = attune(personaggio('Animist', { level: 8, feats: feats() }), forest);
        for (const family of [vessel, 'Aerial Form']) {
            const formId = families(c).find(f => f.family === family)!.forms.find(d => d.variant === 'Bat')!.id;
            const skill = (pg: Character) => computeBattleFormView(pg, { formId, rank: 4, source: 'spell' })!.skills.find(s => s.id === 'acrobatics')!;
            expect(skill(c).total).toBe(skill(c).formMod + 1);
            const boosted = { ...c, buffs: [{ id: 'stronger', name: 'Stronger', type: 'status', selector: 'skill-acrobatics', bonus: 2 }] } as Character;
            expect(skill(boosted).total).toBe(skill(c).formMod + 2);
        }
    });

    it('fenice sola, pipistrello e uccello, 5 minuti per gli animali, Colpi dopo riapertura', () => {
        for (const fs of [feats(), feats().map((f, i) => ({ ...f, featId: ['walk-the-wilds', 'wind-seeker', 'monstrous-inclinations'][i] }))]) {
            const c = attune(personaggio('Animist', { level: 16, feats: fs }), forest);
            const defs = shapes(c);
            const phoenix = defs.find(d => d.name === 'Monstrosity Form')!;
            expect(phoenix).toBeDefined();
            const choices = getBattleFormChoices(c, phoenix, 'spell', 8).find(ch => ch.flag === 'monstrosity-form')!;
            expect(choices.options.map(o => o.key)).toEqual(['phoenix']);
            const on = activateBattleForm(c, { formId: phoenix.id, rank: 8, choices: { [choices.flag]: 'phoenix' } });
            const saved = getActiveBattleForm(JSON.parse(JSON.stringify(on)))!;
            expect(computeBattleFormView(on, saved.state)?.strikes.map(s => s.slug)).toEqual(['beak', 'talon']);
            expect(defs.filter(d => d.name.startsWith('Aerial Form')).map(d => d.variant)).toEqual(['Bat', 'Bird']);
            const bear = defs.find(d => d.variant === 'Bear')!;
            expect(activateBattleForm(c, { formId: bear.id, rank: 8 }).battleForm?.roundsRemaining).toBe(50);
            expect(shapes(recalculateCharacter({ ...c, level: 15 })).some(d => d.id === phoenix.id)).toBe(false);
            expect(shapes(attune(c, ocean))).toEqual([]);
            expect(shapes(attune(c, forest)).some(d => d.id === phoenix.id)).toBe(true);
        }
    });
});
