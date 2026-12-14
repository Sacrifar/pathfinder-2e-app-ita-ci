/** BE-04 / BE-05: the Lores that only the background text lets the player choose get a plan box that reaches the sheet. */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes, ancestries, backgrounds } from '../data';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
const background = (name: string) => backgrounds.find(b => b.name === name)!.id;
const sheet = (name: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, backgroundId: background(name), ...extra,
});
const lores = (c: Character) => c.skills.filter(s => /\blore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => s.name.toLowerCase()).sort();
const boxes = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.id.startsWith('background-lore'));
const pick = (c: Character, id: string, value: string) => boxes(c).find(b => b.id === id)!.select(c, value);
const planes = ['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood'].map(p => `Plane of ${p} Lore`);

describe('BE-04: il testo fa scegliere tra più Conoscenze', () => {
    const closed: Array<[string, string[]]> = [
        ['Elementally Infused', planes],
        ['Hammered by Fate', ['Daemon Lore', 'Demon Lore', 'Devil Lore']],
        ['Keys to Destiny', ['Art', 'Engineering', 'Farming', 'Herbalism', 'Labor', 'Mercantile', 'Scribing', 'Theater', 'Warfare'].map(l => `${l} Lore`)],
        ['Savior of Air', ['Elemental Lords Lore', ...planes]],
    ];
    it.each(closed)('%s: casella con la lista del testo; senza scelta nessuna Conoscenza', (name, options) => {
        const c = sheet(name);
        expect(lores(c)).toEqual([]);
        const [box, ...others] = boxes(c);
        expect(others).toEqual([]);
        expect(box.id).toBe('background-lore');
        expect(box.value).toBe('');
        expect(box.text).toBeFalsy();
        expect(box.options.map(o => o.value).sort()).toEqual([...options].sort());
        const chosen = pick(c, 'background-lore', options[1]);
        expect(lores(chosen)).toEqual([options[1].toLowerCase()]);
        expect(lores(pick(chosen, 'background-lore', options[0]))).toEqual([options[0].toLowerCase()]);
    });

    it('una scelta salvata che il testo non offre non addestra niente (e resta salvata)', () => {
        const c = sheet('Hammered by Fate', { backgroundLoreChoice: 'Sailing Lore' });
        expect(lores(c)).toEqual([]);
        expect(c.backgroundLoreChoice).toBe('Sailing Lore');
    });

    it('Savior of Air, Hammered by Fate: etichette italiane', () => {
        const savior = boxes(sheet('Savior of Air'))[0].options.map(o => o.label);
        expect(savior).toContain('Conoscenza (Signori Elementali)');
        expect(savior).toContain("Conoscenza (Piano dell'Aria)");
        expect(boxes(sheet('Hammered by Fate'))[0].options.map(o => o.label)).toContain('Conoscenza (Daemon)');
    });

    it('Night Watch: Legal Lore o la città natale (testo libero, Legal Lore proposta per prima)', () => {
        const c = sheet('Night Watch');
        expect(lores(c)).toEqual([]);
        const [box] = boxes(c);
        expect(box.text).toBe(true);
        expect(box.options[0].value).toBe('Legal Lore');
        expect(lores(pick(c, 'background-lore', 'Legal Lore'))).toEqual(['legal lore']);
        expect(lores(pick(c, 'background-lore', 'Sandpoint Lore'))).toEqual(['sandpoint lore']);
    });

    it('Concordance Researcher: quattro caselle sui sei piani, senza doppioni', () => {
        let c = sheet('Concordance Researcher');
        expect(lores(c)).toEqual([]);
        expect(boxes(c).map(b => b.id)).toEqual(['background-lore', 'background-lore-2', 'background-lore-3', 'background-lore-4']);
        // Il menu segue il nome italiano: conta che ci siano tutti
        expect(boxes(c)[0].options.map(o => o.value).sort()).toEqual([...planes].sort());
        const byName = ['del Fuoco', 'del Legno', 'del Metallo', "dell'Acqua", "dell'Aria", 'della Terra'].map(p => `Conoscenza (Piano ${p})`);
        expect(boxes(c)[0].options.map(o => o.label)).toEqual(byName);
        c = pick(c, 'background-lore', planes[0]);
        expect(boxes(c)[1].options.map(o => o.label)).toEqual(byName.filter(l => !l.includes('Aria')));
        expect(boxes(c)[1].options.map(o => o.value).sort()).toEqual(planes.slice(1).sort());
        c = pick(c, 'background-lore-2', planes[1]);
        c = pick(c, 'background-lore-3', planes[2]);
        c = pick(c, 'background-lore-4', planes[3]);
        expect(lores(c)).toEqual(planes.slice(0, 4).map(p => p.toLowerCase()).sort());
        expect(boxes(c).map(b => b.value)).toEqual(planes.slice(0, 4));
        expect(new Set(boxes(c).map(b => b.label)).size + new Set(boxes(c).map(b => b.prompt)).size).toBe(5);
        c = pick(c, 'background-lore-2', planes[5]);
        expect(lores(c)).toEqual([planes[0], planes[5], planes[2], planes[3]].map(p => p.toLowerCase()).sort());
        // another background: its picks go away with it
        const other = recalculateCharacter(applyBackgroundSelection(c, background('Acolyte'), undefined, undefined)!);
        expect(lores(other).filter(l => l.startsWith('plane'))).toEqual([]);
    });
});

describe('BE-05: «X Lore o una Conoscenza a tua scelta»', () => {
    const fallback: Array<[string, string]> = [
        ['Academic Scion', 'Academia Lore'], ['Convocation Scout', 'Politics Lore'], ['Ghostwriter', 'Scribing Lore'],
        ['Party Scholar', 'Alcohol Lore'], ['Respected Mentor', 'Academia Lore'], ['School Medic', 'Academia Lore'],
        ['Star Athlete', 'Games Lore'], ['Waste Walker', 'Mana Wastes Lore'], ['Working Student', 'Labor Lore'],
    ];
    it.each(fallback)('%s: senza scelta resta %s; la casella accetta un’altra Conoscenza', (name, lore) => {
        const c = sheet(name);
        expect(lores(c)).toEqual([lore.toLowerCase()]);
        const [box] = boxes(c);
        expect(box.text).toBe(true);
        expect(box.value).toBe('');
        expect(box.options[0].value).toBe(lore);
        expect(lores(pick(c, 'background-lore', 'Taldor Lore'))).toEqual(['taldor lore']);
    });

    it('Sandswept Survivor: Conoscenza libera di un tipo di non morto', () => {
        const c = sheet('Sandswept Survivor');
        expect(lores(c)).toEqual([]);
        expect(boxes(c)[0].text).toBe(true);
        expect(lores(pick(c, 'background-lore', 'Mummy Lore'))).toEqual(['mummy lore']);
    });

    it('Once Possessed: il testo fissa Fiend Lore, nessuna casella', () => {
        const c = sheet('Once Possessed');
        expect(lores(c)).toEqual(['fiend lore']);
        expect(boxes(c)).toEqual([]);
    });

    // the background picker passes only the id: the Lore of the background left behind does not follow into a free-text box
    it.each([['Working Student', ['labor lore']], ['Night Watch', []], ['Sandswept Survivor', []]])('cambiando background in %s la Conoscenza scritta prima non resta', (name, expected) => {
        const scout = sheet('Scout', { backgroundLoreChoice: 'Forest Lore' });
        expect(lores(scout)).toEqual(['forest lore']);
        const next = recalculateCharacter(applyBackgroundSelection(scout, background(name), undefined, undefined)!);
        expect(next.backgroundLoreChoice).toBeUndefined();
        expect(lores(next)).toEqual(expected);
    });

    it('il caricamento di una scheda salvata conserva le scelte nuove', () => {
        for (const [name, backgroundChoices] of [['Student of Archery', { weapon: 'longbow' }], ['Art Tutor', { persona: 'persona-scholar' }], ['Concordance Researcher', { lore2: planes[1] }]] as const) {
            const stored = JSON.parse(JSON.stringify(sheet(name, { backgroundChoices, backgroundLoreChoice: planes[0] }))) as Character;
            const loaded = prepareStoredCharacter(stored);
            expect(loaded.backgroundChoices).toEqual(backgroundChoices);
            expect(loaded.backgroundLoreChoice).toBe(planes[0]);
        }
    });

    it('un background con una sola Conoscenza fissa ignora ancora una scelta estranea', () => {
        expect(lores(sheet('Herbalist', { backgroundLoreChoice: 'Sailing Lore' }))).toEqual(['herbalism lore']);
    });
});
