// Lotto 1K · N13: le azioni concesse da background, eredità e privilegi di classe sono tra le Azioni della scheda e nella stampa.
import { beforeAll, describe, expect, it } from 'vitest';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { baseSheet } from '../audit/backgroundHeritageLib';
import { getFeatById } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getCharacterActions } from './characterActions';
import { getPrintActions } from './printActions';
import { listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier, stackOptionalBonus } from './optionalRollStore';
import { getInitiativeCheck } from './initiativeSkill';
import { getTactics } from '../data/tactics';
import type { Character } from '../types';

beforeAll(async () => { await loadContentTranslations(); });

const human = () => ancestries.find(a => a.name === 'Human')!.id;
const withBackground = (name: string, level = 5): Character => {
    const selected = applyBackgroundSelection(baseSheet(human(), level), backgrounds.find(b => b.name === name)!.id, undefined, undefined);
    return selected!;
};
const names = (c: Character) => getCharacterActions(c, 'en').map(a => a.name);
const printed = (c: Character, language: 'en' | 'it' = 'it') => getPrintActions(c, language).map(a => a.name);

describe('BE-15: le azioni dei background', () => {
    it.each([
        ['Once Possessed', 'Spiritual Scar'],
        ['Writ in the Stars', 'A Quick Glimpse Beyond'],
        ['Favored', 'Name Drop'],
        ['Chosen One', "Prophecy's Pawn"],
        ['Scholar of Battlefields', 'Relentless Assault'],
        ['Close Ties', 'Seasonal Boon (Close Ties)'],
        ['Folklore Enthusiast', 'Seasonal Boon (Folklore Enthusiast)'],
        ['Northridge Scholar', 'Seasonal Boon (Northridge Scholar)'],
        ['Outskirt Dweller', 'Seasonal Boon (Outskirt Dweller)'],
        ['Southbank Traditionalist', 'Seasonal Boon (Southbank Traditionalist)'],
        ['Willowshore Urchin', 'Seasonal Boon (Willowshore Urchin)'],
    ])('%s: tra le Azioni c\'è %s', (background, action) => {
        expect(names(withBackground(background))).toContain(action);
    });

    it('senza il background l\'azione non c\'è', () => {
        expect(names(baseSheet(human(), 5))).not.toContain('Name Drop');
    });

    it('in italiano il Dono Stagionale ha nome approvato, testo italiano, azione gratuita, anche in stampa', () => {
        const sheet = withBackground('Willowshore Urchin');
        const row = getCharacterActions(sheet, 'it').find(a => a.name === 'Seasonal Boon (Willowshore Urchin)')!;
        expect(row.nameIt).toBe('Dono Stagionale (Monello di Willowshore)');
        expect(row.cost).toBe('free');
        expect(row.description).toMatch(/una volta (per|a) stagione/i);
        expect(printed(sheet)).toContain('Dono Stagionale (Monello di Willowshore)');
    });

    it('Host Spirit è passiva: nessun costo in azioni, nemmeno in stampa', () => {
        const sheet = withBackground('Willing Host');
        expect(getCharacterActions(sheet, 'en').find(a => a.name === 'Host Spirit')).toMatchObject({ passive: true });
        expect(getPrintActions(sheet, 'it').find(a => a.id === getCharacterActions(sheet, 'en').find(x => x.name === 'Host Spirit')!.id)!.costLabel).toBe('');
    });
});

describe('BE-16: le azioni delle evoluzioni Surki con Grande Metamorfosi', () => {
    const surki = (heritage: string, evolution: string, level: number): Character => {
        const feat = getFeatById('grand-metamorphosis')!;
        const ancestry = ancestries.find(a => a.name === 'Surki')!.id;
        return recalculateCharacter({
            ...baseSheet(ancestry, level), heritageId: heritages.find(h => h.name === heritage)!.id,
            feats: [{ featId: feat.rawId || feat.id, level: 9, source: 'ancestry', slotType: 'ancestry', choices: [evolution] }],
        });
    };

    it.each([
        ['Breaker Surki', 'claw-spikes', 'Trench Digging'],
        ['Elytron Surki', 'resonating-membranes', 'Stridulating Song'],
        ['Lantern Surki', 'lantern-beam', 'Lantern Beam'],
        ['Lantern Surki', 'lantern-strobe', 'Lantern Strobe'],
    ])('%s con %s: %s dal 9° livello, non prima', (heritage, evolution, action) => {
        expect(names(surki(heritage, evolution, 9))).toContain(action);
        expect(names(surki(heritage, evolution, 8))).not.toContain(action);
        // il talento resta sulla scheda: risalendo di livello l'azione torna
        expect(names(recalculateCharacter({ ...surki(heritage, evolution, 8), level: 9 }))).toContain(action);
    });

    it('l\'evoluzione Raggio non concede lo Strobo', () => {
        expect(names(surki('Lantern Surki', 'lantern-beam', 20))).not.toContain('Lantern Strobe');
    });
});

describe('K16: azioni di privilegi di classe gestite solo dal modale', () => {
    const classSheet = (className: string, specialization: string | undefined, level = 1): Character => recalculateCharacter({
        ...baseSheet(human(), level), classId: classes.find(c => c.name === className)!.id, classSpecializationId: specialization,
    });
    it('Esemplare: Spostare l\'Immanenza tra le Azioni e in stampa', () => {
        const sheet = classSheet('Exemplar', undefined);
        expect(names(sheet)).toContain('Shift Immanence');
        expect(printed(sheet)).toContain('Spostare l\'Immanenza');
    });

    it('Ladro Vendicatore: Cacciare la Preda; un Ladro Ladruncolo no', () => {
        expect(names(classSheet('Rogue', 'racket_avenger'))).toContain('Hunt Prey');
        expect(names(classSheet('Rogue', 'racket_thief'))).not.toContain('Hunt Prey');
    });

    it('Pistolero Spellshot: Colpo di Energia; un altro metodo no', () => {
        expect(names(classSheet('Gunslinger', 'way_spellshot'))).toContain('Energy Shot');
        expect(names(classSheet('Gunslinger', 'way_drifter'))).not.toContain('Energy Shot');
    });

    // Guns & Gears, Way of the Spellshot: «Advanced Deed 9th: Recall Ammunition», «Greater Deed 15th: Dispelling Bullet»
    it.each([['Recall Ammunition', 9], ['Dispelling Bullet', 15]] as const)('Spellshot: %s dal %i° livello, non prima; scendendo sparisce e risalendo torna', (action, level) => {
        const at = classSheet('Gunslinger', 'way_spellshot', level);
        expect(names(classSheet('Gunslinger', 'way_spellshot', level - 1))).not.toContain(action);
        expect(names(at)).toContain(action);
        const below = recalculateCharacter({ ...at, level: level - 1 });
        expect(names(below)).not.toContain(action);
        expect(names(recalculateCharacter({ ...below, level }))).toContain(action);
        expect(names(classSheet('Gunslinger', 'way_drifter', 20))).not.toContain(action);
    });

    // Shift Immanence è un'azione dell'Esemplare (tratto exemplar), anche se il suo file sta nella cartella delle azioni del Comandante
    it('il Comandante non ha Spostare l\'Immanenza; ha ancora le sue azioni di classe', () => {
        // le tattiche compaiono solo se preparate
        const pincer = getTactics().find(t => t.name === 'Pincer Attack')!.id;
        const prepared = { ...classSheet('Commander', undefined, 20), tactics: { known: [pincer], prepared: [pincer] } };
        const commander = names(prepared);
        expect(commander).not.toContain('Shift Immanence');
        expect(commander).toContain('Pincer Attack');
        expect(printed(prepared)).not.toContain('Spostare l\'Immanenza');
    });
});

// Foundry, Effect: Seasonal Boon (Outskirt Dweller): «a status bonus to your initiative roll equal to the number of seasons» (+1 … +4); le stagioni vanno col livello
describe('Dono Stagionale (Abitante della Periferia): modificatore opzionale sull\'iniziativa', () => {
    const boon = (c: Character) => listOptionalRollModifiers(c).filter(m => m.id === 'background:outskirt-dweller:seasonal-boon');

    it.each([[1, 1], [3, 1], [4, 2], [6, 2], [7, 3], [9, 3], [10, 4], [20, 4]])('al %i° livello vale +%i, di stato, solo sull\'iniziativa', (level, bonus) => {
        const found = boon(withBackground('Outskirt Dweller', level));
        expect(found).toHaveLength(1);
        expect(found[0]).toMatchObject({ bonus, bonusType: 'status', selectors: ['initiative'], conditions: [], sourceIt: 'Dono Stagionale (Abitante della Periferia)', nameIt: 'Dono Stagionale (Abitante della Periferia)' });
    });

    it('senza quel background non c\'è nessuna spunta', () => {
        expect(boon(baseSheet(human(), 10))).toHaveLength(0);
        expect(boon(withBackground('Willowshore Urchin', 10))).toHaveLength(0);
    });

    // La strada del tiro d'iniziativa della scheda (useInitiativeRoll): selettori e bonus già dentro il numero, poi la spunta accesa
    it.each([[0, 3], [1, 2], [4, 0]])('sul tiro d\'iniziativa, con un bonus di stato +%i già sulla scheda, la spunta del 7° aggiunge %i', (already, added) => {
        clearArmedModifiers();
        const base = withBackground('Outskirt Dweller', 7);
        const sheet: Character = already === 0 ? base : { ...base, buffs: [...(base.buffs ?? []), { id: 'prova', name: 'Prova', bonus: already, type: 'status', selector: 'initiative', source: 'prova' }] };
        const check = getInitiativeCheck(sheet, 10, [], 'perception');
        expect(check.modifier).toBe(10 + already);
        expect(applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses).modifier).toBe(check.modifier);
        setArmedModifier(boon(sheet)[0], true);
        expect(applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses).modifier).toBe(check.modifier + added);
        clearArmedModifiers();
    });

    it('si cumula da bonus di stato: con un altro bonus di stato vale solo il più alto', () => {
        const [tick] = boon(withBackground('Outskirt Dweller', 7));
        const other = { ...tick, id: 'altro', bonus: 1 };
        expect(stackOptionalBonus([tick], ['initiative'])).toBe(3);
        expect(stackOptionalBonus([tick, other], ['initiative'])).toBe(3);
        expect(stackOptionalBonus([tick], ['initiative'], [{ type: 'status', bonus: 1, selector: 'initiative' }])).toBe(2);
        expect(stackOptionalBonus([tick], ['initiative'], [{ type: 'status', bonus: 4, selector: 'initiative' }])).toBe(0);
        expect(stackOptionalBonus([tick], ['initiative'], [{ type: 'circumstance', bonus: 2, selector: 'initiative' }])).toBe(3);
    });
});
