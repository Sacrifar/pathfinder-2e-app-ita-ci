/** Rune follow-ups (Flickering, Merciful, Grievous, Unholy, Vitalizing, Ashen): what each one does on a Strike, from its description */
import { beforeAll, describe, expect, it } from 'vitest';
import { getAncestries, getClasses, getWeapons } from '../data/pf2e-loader';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import equipmentIt from '../data/i18n/equipment.it.json';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { itemKey } from './equipmentInstance';
import { getStrikeRows } from './printStrikes';
import { getClassIdByName } from '../data/classMetadata';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { getWeaponCritSpec } from '../data/weaponCriticalSpecialization';

beforeAll(async () => { await loadContentTranslations(); });

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const entry = (name: string, instanceId: string, propertyRunes: string[], extra: Partial<EquippedItem> = {}): EquippedItem => ({
    id: weapon(name).id, instanceId, name, quantity: 1, wielded: { hands: 1 }, runes: { potencyRune: 2, propertyRunes }, ...extra,
} as unknown as EquippedItem);
const build = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClasses().find(c => c.name === 'Fighter')!.id, level: 12, ancestryId: getAncestries().find(a => a.name === 'Human')!.id,
    equipment, ...extra,
} as unknown as Character);
const view = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => itemKey(i as never) === instanceId)!;
    return buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, false, () => '').view;
};
/** The notes the roll window shows under the outcome, as «outcome: text - source» */
const notesOf = (c: Character, instanceId = 'arma') => (view(c, instanceId).outcomeNotes ?? []).flatMap(n => n.outcomes.map(o => `${o}: ${n.textIt} - ${n.sourceIt}`));

describe('Sacrilega: il persistente dell\'attivazione è un tiro del solo critico', () => {
    const sword = (striking: string, runes: string[], active: string[] = []) =>
        build([entry('Longsword', 'arma', runes, { runes: { potencyRune: 2, strikingRune: striking, propertyRunes: runes } } as Partial<EquippedItem>)], { activeConditionalDamage: active });
    const buttons = (c: Character) => persistentStrikeButtons(view(c, 'arma').optionalModifiers ?? [])
        .map(b => ({ kind: b.kind, formula: b.formula, type: b.damageType, only: b.requirement?.it }));
    const bloodshed = (formula: string) => ({
        kind: 'criticalOnly', formula, type: 'bleed', only: 'il bersaglio è sacro; reazione, una volta al giorno (Spargimento di Sangue Sacrilego)',
    });

    it.each([['', '1d8'], ['striking', '2d8'], ['greaterStriking', '3d8']])('runa di colpo «%s»: %s sanguinamento, un dado per dado dell\'arma', (striking, formula) => {
        expect(buttons(sword(striking, ['unholy']))).toEqual([bloodshed(formula)]);
    });

    it('il tiro non dipende dalla spunta del danno spirituale', () => {
        expect(buttons(sword('striking', ['unholy'], ['arma|unholy']))).toEqual([bloodshed('2d8')]);
    });

    it('sulla stampa è scritto tra i persistenti', () => {
        const row = getStrikeRows(sword('striking', ['unholy']), { language: 'it' }).find(r => r.key === 'arma')!;
        expect(row.persistentNotes).toEqual(['Danno persistente (solo su colpo critico): 2d8 sanguinamento - Sacrilego (solo se: il bersaglio è sacro; reazione, una volta al giorno (Spargimento di Sangue Sacrilego))']);
    });

    it('senza la runa, o con la Misericordiosa, niente', () => {
        expect(buttons(sword('striking', []))).toEqual([]);
        expect(buttons(sword('striking', ['unholy', 'merciful']))).toEqual([]);
    });
});

describe('condizioni sul bersaglio: sotto l\'esito del tiro per colpire', () => {
    const notes = (rune: string) => notesOf(build([entry('Longsword', 'arma', [rune])]));

    it('Vitalizzante: Indebolito 1 sul critico', () => {
        expect(notes('vitalizing')).toEqual(['criticalSuccess: Se è un non morto, è Indebolito 1 fino alla fine del tuo prossimo turno - Vitalizzante']);
    });

    it('Vitalizzante (Superiore): Indebolito 1 e Sbigottito 1 sul critico', () => {
        expect(notes('vitalizingGreater')).toEqual(['criticalSuccess: Se è un non morto, è Indebolito 1 e Sbigottito 1 finché ha il danno persistente della runa - Vitalizzante (Superiore)']);
    });

    // «A creature hit by an attack from an ashen weapon»: every hit, not only a critical one
    it.each([
        ['ashen', 'Il bersaglio supera un tiro salvezza su Volontà CD 25 o è Confuso per 1 round', 'Cenerina'],
        ['ashenGreater', 'Il bersaglio supera un tiro salvezza su Volontà CD 35 o è Confuso per 1 round (per 1 minuto con un fallimento critico)', 'Cenerina (Superiore)'],
    ])('%s: a ogni colpo andato a segno', (rune, text, name) => {
        expect(notes(rune)).toEqual([`success: ${text} - ${name}`, `criticalSuccess: ${text} - ${name}`]);
    });
});

describe('Straziante data dall\'Armamento Benedetto (runa non incisa)', () => {
    it('con il Modello di Armamento la specializzazione critica ha i numeri della Straziante', () => {
        const c = build([entry('Longsword', 'arma', [])], {
            classId: getClassIdByName('Champion'), level: 20,
            feats: ['radiant-armament', 'armament-paragon'].map(featId => ({ featId, level: 20, slotType: 'class', source: 'class' })),
            championData: { blessingSelections: ['blessed-armament'], blessedArmament: { itemId: 'arma', rune: 'grievous' } },
        } as unknown as Partial<Character>);
        expect(getStrikeRows(c, { language: 'it' }).find(r => r.key === 'arma')!.critSpecEffect).toContain('fino alla fine del tuo prossimo turno');
    });
});

describe('randello: la linea retta e la scelta della direzione restano con e senza Straziante (Player Core)', () => {
    it.each([
        ['en', false, 'up to 10 feet in a straight line away from you, in a direction of your choice'],
        ['it', false, 'fino a 3 m in linea retta lontano da te, nella direzione che scegli'],
        ['en', true, 'up to 15 feet in a straight line away from you, in a direction of your choice'],
        ['it', true, 'fino a 4,5 m in linea retta lontano da te, nella direzione che scegli'],
    ])('%s, Straziante %s', (language, grievous, expected) => {
        expect(getWeaponCritSpec('club', language, grievous)).toContain(expected);
    });
});

describe('Straziante: la specializzazione critica cambia i numeri', () => {
    const critSpec = (c: Character, language: 'en' | 'it' = 'it', key = 'arma') =>
        getStrikeRows(c, { language }).find(r => r.key === key)!.critSpecEffect;
    /** The weapon with the critical specialization ticked in its options */
    const withCritSpec = (name: string, runes: string[]) => build([entry(name, 'arma', runes, { customization: { criticalSpecialization: true } } as Partial<EquippedItem>)]);

    // [group, what Grievous writes in English, in Italian]: GM Core, «Grievous»
    const GRIEVOUS: Array<[string, string, string]> = [
        ['axe', 'a third creature', 'una terza creatura'],
        ['bow', 'DC 20', 'CD 20'],
        ['brawling', '-4 circumstance penalty', 'penalità di circostanza -4'],
        ['club', 'up to 15 feet', 'fino a 4,5 m'],
        ['crossbow', 'pinned', 'inchioda'],
        ['dart', '2d6 persistent bleed', '2d6 danni persistenti da sanguinamento'],
        ['firearm', '-4 circumstance penalty', 'penalità di circostanza -4'],
        ['flail', 'move the target 5 feet', 'sposti il bersaglio di 1,5 m'],
        ['hammer', '5 feet away from you', 'di 1,5 m da te'],
        ['knife', '-5-foot status penalty', 'penalità di status di -1,5 m'],
        ['pick', '4 additional damage per weapon damage die', '4 danni aggiuntivi per ogni dado'],
        ['polearm', '10 feet', '3 m'],
        ['shield', '10 feet', '3 m'],
        ['sling', '-10-foot status penalty', 'penalità di status di -3 m'],
        ['spear', 'for 2 rounds', 'per 2 round'],
        ['sword', 'until the end of your next turn', 'fino alla fine del tuo prossimo turno'],
    ];

    it.each(GRIEVOUS)('%s', (group, en, it_) => {
        for (const [language, expected] of [['en', en], ['it', it_]] as const) {
            const base = getWeaponCritSpec(group, language)!;
            const grievous = getWeaponCritSpec(group, language, true)!;
            expect(grievous).toContain(expected);
            expect(base).not.toContain(expected);
        }
    });

    it('sulla carta e sulla stampa: il Dardo con la specializzazione critica passa da 1d6 a 2d6', () => {
        expect(critSpec(withCritSpec('Dart', []))).toContain('1d6 danni persistenti da sanguinamento');
        expect(critSpec(withCritSpec('Dart', ['grievous']))).toContain('2d6 danni persistenti da sanguinamento');
    });

    it('senza una fonte della specializzazione critica la runa non scrive niente', () => {
        expect(critSpec(build([entry('Dart', 'arma', ['grievous'])]))).toBeNull();
    });

    it('arma da fuoco: la specializzazione critica c\'è (Stordito 1), con la runa il tiro salvezza ha -4', () => {
        expect(critSpec(withCritSpec('Flintlock Pistol', []))).toContain('Stordito 1');
        expect(critSpec(withCritSpec('Flintlock Pistol', ['grievous']))).toContain('penalità di circostanza -4');
    });

    it('spada: si dice Impreparato, come nel resto dell\'app', () => {
        expect(critSpec(withCritSpec('Longsword', []))).toContain('Impreparato');
    });
});

describe('Misericordiosa: nome al femminile, testo e critico', () => {
    it('la runa e la pietra runica si chiamano «Misericordiosa»', () => {
        expect(PROPERTY_RUNES.merciful.nameIt).toBe('Misericordiosa');
        expect(equipmentIt.names.Merciful).toBe('Misericordiosa');
    });

    it('l\'inglese ha come l\'italiano l\'Affascinato del critico e la scelta con la specializzazione critica', () => {
        const { description, descriptionIt } = PROPERTY_RUNES.merciful;
        expect(description).toContain('On a critical hit, the target becomes Fascinated with the weapon\'s wielder for 1 minute');
        expect(description).toContain('you choose whether to use it or the merciful effect');
        expect(descriptionIt).toContain('Affascinato');
        expect(descriptionIt).toContain('scegli se usare quella o l\'effetto della runa');
    });

    it('sul critico il tiro lo dice', () => {
        expect(notesOf(build([entry('Longsword', 'arma', ['merciful'])]))).toEqual([
            'criticalSuccess: Il bersaglio è Affascinato da te per 1 minuto (effetto mentale); con la specializzazione critica scegli tu quale dei due usare - Misericordiosa',
        ]);
    });
});

describe('Tremolante: testo e critico', () => {
    it('la descrizione ha il critico (Abbagliato) e l\'attivazione (Offuscamento, una volta al giorno), in IT ed EN', () => {
        const { description, descriptionIt } = PROPERTY_RUNES.flickering;
        expect(description).toContain('On a critical hit');
        expect(description).toContain('Dazzling the creature for 1 round (this effect has the visual trait)');
        expect(description).toContain('once per day');
        expect(description).toContain('casts Blur');
        expect(descriptionIt).toContain('Abbagliata per 1 round');
        expect(descriptionIt).toContain('una volta al giorno');
        expect(descriptionIt).toContain('lancia Offuscamento');
    });

    it('sul critico il tiro dice «Abbagliato 1 round»; senza la runa niente', () => {
        expect(notesOf(build([entry('Longsword', 'arma', ['flickering'])]))).toEqual(['criticalSuccess: Il bersaglio è Abbagliato per 1 round (effetto visivo) - Tremolante']);
        expect(notesOf(build([entry('Longsword', 'arma', [])]))).toEqual([]);
    });
});
