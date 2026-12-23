/**
 * QA ricontrollo #663-7 (F-14): la scelta dell'incantesimo di devozione del Campione si fa nel piano anche quando il Campione è la
 * SECONDA classe (Classe Doppia) e anche senza divinità: Player Core, «Devotion Spells», chiede la divinità ma solo l'incantesimo del
 * canale ne dipende; Scudi dello Spirito vale comunque.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { classes, ancestries } from '../data';
import { getDeities } from '../data/deities';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getChampionDevotionSpellNames } from './championDevotion';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellIdByName } from './magusSpellcasting';
import { getWizardArcaneSchools } from './wizardArcaneSchool';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';

const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const cls = (name: string) => classes.find(c => c.name === name)!.id;
const base = (): Character => ({ ...createEmptyCharacter(), level: 5, ancestryId: ancestries.find(a => a.name === 'Human')!.id });
const championFirst = (extra: Partial<Character> = {}): Character => ({ ...base(), classId: cls('Champion'), ...extra });
const fighterChampion = (extra: Partial<Character> = {}): Character => {
    const c = base();
    return { ...c, classId: cls('Fighter'), secondaryClassId: cls('Champion'), variantRules: { ...c.variantRules, dualClass: true }, ...extra };
};
const slotOf = (c: Character) => getFeaturePlanChoices(c, labelsIt).find(s => s.id === 'champion-devotion');

describe('F-14: scelta dell\'incantesimo di devozione nel piano', () => {
    it('Campione prima classe: la scelta c\'è sotto la classe (com\'era)', () => {
        const slot = slotOf(championFirst())!;
        expect(slot).toBeTruthy();
        expect(slot.parentId).toBe('class');
        expect(slot.options.map(o => o.value)).toEqual(['shields']);
    });

    it('Campione seconda classe senza divinità: la scelta c\'è sotto la seconda classe, con Scudi dello Spirito', () => {
        const c = fighterChampion();
        expect(c.deityId).toBeFalsy();
        const slot = slotOf(c)!;
        expect(slot).toBeTruthy();
        expect(slot.parentId).toBe('secondaryClass');
        expect(slot.options.map(o => o.value)).toEqual(['shields']);
    });

    it('scegliere Scudi dello Spirito dal piano dà l\'incantesimo, gli Incantesimi di focalizzazione e la riserva (Classe Doppia)', () => {
        const c = recalculateCharacter(fighterChampion());
        expect(c.spellcasting?.focusPool?.max ?? 0).toBe(0);
        const next = slotOf(c)!.select(c, 'shields');
        expect(next.championDevotionChoice).toBe('shields');
        expect(getChampionDevotionSpellNames(next)).toEqual(['Shields of the Spirit']);
        expect(next.spellcasting?.focusSpells).toContain(getSpellIdByName('Shields of the Spirit'));
        expect(next.spellcasting?.focusPool?.max).toBe(1);
    });

    it('Campione seconda classe con una divinità del canale curativo: le opzioni comprendono Imposizione delle Mani', () => {
        const deity = getDeities().find(d => d.font === 'heal')!;
        const slot = slotOf(fighterChampion({ deityId: deity.id }))!;
        expect(slot.parentId).toBe('secondaryClass');
        expect(slot.options.map(o => o.value)).toEqual(['shields', 'heal']);
    });

    // #662-4 / F-10: Player Core, «Devotion Spells»: i punti della riserva sono quanti gli incantesimi di focalizzazione
    it('Mago (Scuola di Battaglia) + Campione senza divinità: la riserva è quella dei soli incantesimi della scuola, poi cresce con Scudi dello Spirito', () => {
        const school = Object.values(getWizardArcaneSchools()).find(s => s.schoolSpells.initial)!.id;
        const wizard = (extra: Partial<Character> = {}) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass({
            ...base(), id: 'mago-campione', classId: cls('Wizard'), classSpecializationId: school,
            secondaryClassId: cls('Champion'), variantRules: { ...base().variantRules, dualClass: true }, ...extra,
        })));
        const without = wizard();
        expect(without.spellcasting?.focusSpells).toHaveLength(1);
        expect(without.spellcasting?.focusPool?.max).toBe(1);
        const withShields = wizard({ championDevotionChoice: 'shields' });
        expect(withShields.spellcasting?.focusSpells).toHaveLength(2);
        expect(withShields.spellcasting?.focusPool?.max).toBe(2);
        // dal piano: la card dà lo stesso risultato
        const viaPlan = slotOf(without)!.select(without, 'shields');
        expect(viaPlan.spellcasting?.focusPool?.max).toBe(2);
    });

    it('Campione prima classe senza divinità e senza scelta: nessun incantesimo e nessun punto', () => {
        const c = recalculateCharacter(championFirst());
        expect(c.spellcasting?.focusSpells ?? []).toHaveLength(0);
        expect(c.spellcasting?.focusPool?.max ?? 0).toBe(0);
    });

    it('Classe Doppia spenta: il Campione seconda classe non conta, nessuna scelta', () => {
        const c = base();
        expect(slotOf({ ...c, classId: cls('Fighter'), secondaryClassId: cls('Champion') })).toBeUndefined();
    });

    it('Guerriero senza Campione: nessuna scelta', () => {
        expect(slotOf({ ...base(), classId: cls('Fighter') })).toBeUndefined();
    });
});
