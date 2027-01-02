import { afterEach, expect, it } from 'vitest';
import { ancestries, getArmor, getFeats, getHeritages } from '../data';
import { setSituationToggle } from './situationalToggles';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { resetPlanRecalcMemo } from './planRecalc';

afterEach(resetPlanRecalcMemo);

function build(name: string, picks: string[], slug = false) {
    const feat = getFeats().find(f => f.name === 'Animal Senses')!;
    const feats: CharacterFeat[] = picks.map((value, i) => ({
        featId: slug ? feat.id : feat.rawId!, level: i ? 5 : 1, source: 'ancestry', slotType: 'ancestry',
        choiceMap: { animalSenses: value },
    }));
    return recalculateCharacter({ ...createEmptyCharacter(), level: 5, feats,
        ancestryId: ancestries.find(a => a.name === name)!.id,
        heritageId: getHeritages().find(h => h.name === 'Beastkin')!.id });
}

const slot = (c: Character, index = 0) => getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }, index)[0];

it('Moonlit Chain dà visione al chiaro di luna ma non sblocca Sensi Animali', () => {
    const pg = build('Human', ['darkvision']);
    const { id, name, bulk } = getArmor().find(a => a.name === 'Moonlit Chain')!;
    const chain = { id, name, bulk, instanceId: 'chain', invested: true, worn: true };
    const c = { ...pg, level: 9, feats: pg.feats.map(f => ({ ...f, level: 9 })), equippedArmor: id, equippedArmorInstanceId: 'chain', equipment: [chain] };
    for (const on of [false, true]) {
        const current = recalculateCharacter(setSituationToggle(c, 'terrain:moonlight', on));
        expect.soft(current.senses?.includes('low-light-vision')).toBe(on);
        expect.soft(current.senses).not.toContain('darkvision');
        expect.soft(slot(current).stalePick?.reason).toBe('unavailable');
        expect.soft(slot(current).options.map(o => o.value)).not.toContain('darkvision');

        const elf = recalculateCharacter(setSituationToggle({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id }, 'terrain:moonlight', on));
        expect(elf.senses).toContain('darkvision');
        expect(slot(elf).stalePick).toBeUndefined();
    }
});

it('senza visione crepuscolare il Piano non offre né accetta scurovisione', () => {
    const c = build('Tanuki', ['']);
    expect(slot(c).options.map(o => o.value)).toEqual(['low-light-vision', 'scent']);
    expect(setFeatPlanChoice(c, 0, 'animalSenses', 'darkvision')).toBe(c);
});

it('tiene la risposta salvata inattiva finché manca il requisito, anche dopo una riapertura', () => {
    for (const slug of [true, false]) {
        const c = prepareStoredCharacter(JSON.parse(JSON.stringify(build('Tanuki', ['darkvision'], slug))));
        expect(c.senses).not.toContain('darkvision');
        expect(slot(c).stalePick?.reason).toBe('unavailable');
        expect(c.feats[0].choiceMap?.animalSenses).toBe('darkvision');
        const elf = recalculateCharacter({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id });
        expect(elf.senses).toContain('darkvision');
        expect(slot(elf).options.map(o => o.value)).toContain('darkvision');
        expect(recalculateCharacter({ ...elf, ancestryId: c.ancestryId }).senses).not.toContain('darkvision');
    }
});

it('la visione di una copia futura non sblocca un requisito del primo livello', () => {
    const c = build('Tanuki', ['darkvision', 'low-light-vision']);
    expect(c.senses).toContain('low-light-vision');
    expect(c.senses).not.toContain('darkvision');
});

it('una copia precedente può dare la visione crepuscolare, mai la scelta che si sta sostituendo', () => {
    const c = build('Tanuki', ['low-light-vision', 'darkvision']);
    expect(slot(c).options.map(o => o.value)).not.toContain('darkvision');
    expect(slot(c, 1).options.map(o => o.value)).toContain('darkvision');
    expect(c.senses).toContain('darkvision');
    const before = recalculateCharacter({ ...c, level: 4 });
    expect(before.senses).toContain('low-light-vision');
    expect(before.senses).not.toContain('darkvision');
    expect(recalculateCharacter({ ...before, level: 5 }).senses).toContain('darkvision');
    const changed = setFeatPlanChoice(c, 0, 'animalSenses', 'scent');
    expect(changed.senses).toContain('scent');
    expect(changed.senses).not.toContain('darkvision');
});
