/**
 * «Arma designata» (lotto D8, punto 1): un talento designa UN oggetto dell'inventario (il suo instanceId); l'effetto vale solo per quell'oggetto.
 * Verificato sulla description di Signature Weapon: «Pick a weapon and give it a name... You gain access to its critical specialization effect»; Improved Signature
 * Weapon: «Your signature weapon is treated as dawnsilver, duskwood, and peachwood for the purposes of overcoming resistance»; Pristine Weapon: «The weapon is treated as
 * cold iron and silver» (l'arma di Verdant Weapon, voce d'inventario con instanceId fisso).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { designatedLabel, designatedWeaponOptions, migrateDesignatedWeaponPicks, resolveDesignated } from './designatedItems';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { VERDANT_WEAPON_INSTANCE } from './druidGaps';

const weaponByName = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const entry = (name: string, instanceId: string, wielded = true): EquippedItem => ({
    id: weaponByName(name).id, instanceId, name, bulk: 1, quantity: 1, ...(wielded ? { wielded: { hands: 1 as const } } : {}),
});
const feat = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat;
};
const build = (over: { cls?: string; level: number; feats: CharacterFeat[]; equipment?: EquippedItem[]; extra?: Partial<Character> }): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(over.cls ?? 'Fighter')!, level: over.level, feats: over.feats, equipment: over.equipment ?? [], ...over.extra } as unknown as Character);
const lineOf = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId);
    if (!item) throw new Error(`Strike ${instanceId} not found`);
    return { item, line: getStrikeLine(c, item, { language: 'en', t: (k: string) => k }) };
};
const signature = (id: string, extra: Partial<CharacterFeat> = {}) => feat('Signature Weapon', 5, { choices: [id], choiceMap: { weapon: id }, ...extra });

describe('arma designata: Signature Weapon', () => {
    const two = [entry('Longsword', 'inst-a'), entry('Longsword', 'inst-b'), entry('Rapier', 'inst-r')];

    it('designata: solo l\'oggetto scelto ha la specializzazione critica, non l\'altra copia della stessa arma né un\'altra arma', () => {
        const c = build({ level: 5, feats: [signature('inst-b')], equipment: two });
        expect(lineOf(c, 'inst-b').line.critSpecEnabled).toBe(true);
        expect(lineOf(c, 'inst-a').line.critSpecEnabled).toBe(false);
        expect(lineOf(c, 'inst-r').line.critSpecEnabled).toBe(false);
    });

    it('non designata (nessuna scelta): nessuna arma ha l\'effetto', () => {
        const c = build({ level: 5, feats: [feat('Signature Weapon', 5)], equipment: two });
        for (const id of ['inst-a', 'inst-b', 'inst-r']) expect(lineOf(c, id).line.critSpecEnabled).toBe(false);
    });

    it('oggetto rimosso: la scelta resta salvata ma non fa nulla; l\'etichetta dice «nessuna arma designata»', () => {
        const c = build({ level: 5, feats: [signature('inst-b')], equipment: two });
        const without: Character = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'inst-b') } as Character);
        const kept = without.feats.find(f => f.choiceMap?.weapon === 'inst-b');
        expect(kept, 'la scelta non e\' stata cancellata').toBeTruthy();
        expect(kept!.choices).toEqual(['inst-b']);
        expect(lineOf(without, 'inst-a').line.critSpecEnabled).toBe(false);
        expect(resolveDesignated(without, 'inst-b')).toBeUndefined();
        expect(designatedLabel(without, 'inst-b', 'Nessuna arma designata')).toBe('Nessuna arma designata');
        expect(designatedLabel(c, 'inst-b', 'Nessuna arma designata')).toBe('Longsword');
    });

    it('le opzioni della scelta sono gli oggetti dell\'inventario (instanceId), uno per copia', () => {
        const c = build({ level: 5, feats: [signature('inst-a')], equipment: two });
        const f = getFeats().find(x => x.name === 'Signature Weapon')!;
        const choice = parseFeatChoices(f).find(x => x.flag === 'weapon')!;
        expect(choice.optionsSource).toBe('designatedWeapon');
        expect(getChoiceOptions(choice, c)).toEqual(['inst-a', 'inst-b', 'inst-r']);
        expect(designatedWeaponOptions(c)).toEqual(['inst-a', 'inst-b', 'inst-r']);
        expect(getFeatChoiceValue(c.feats[0], f, 'weapon')).toBe('inst-a');
    });

    it('funziona con il featId slug e con il Foundry _id', () => {
        const f = getFeats().find(x => x.name === 'Signature Weapon')!;
        for (const featId of [f.id, f.rawId!]) {
            const c = build({ level: 5, feats: [{ ...signature('inst-b'), featId }], equipment: two });
            expect(lineOf(c, 'inst-b').line.critSpecEnabled, featId).toBe(true);
            expect(lineOf(c, 'inst-a').line.critSpecEnabled, featId).toBe(false);
        }
    });

    it('Improved Signature Weapon (13°): dawnsilver, duskwood e peachwood solo sull\'arma designata', () => {
        const c = build({ level: 13, feats: [signature('inst-b'), feat('Improved Signature Weapon', 13)], equipment: two });
        expect((lineOf(c, 'inst-b').item.weaponData.materials ?? []).slice().sort()).toEqual(['dawnsilver', 'duskwood', 'peachwood']);
        expect(lineOf(c, 'inst-a').item.weaponData.materials ?? []).toEqual([]);
        const noImproved = build({ level: 13, feats: [signature('inst-b')], equipment: two });
        expect(lineOf(noImproved, 'inst-b').item.weaponData.materials ?? []).toEqual([]);
    });
});

describe('arma designata: migrazione delle scelte vecchie (slug)', () => {
    const two = [entry('Longsword', 'inst-a'), entry('Longsword', 'inst-b'), entry('Rapier', 'inst-r')];
    const legacy = (slug: string): CharacterFeat => feat('Signature Weapon', 5, { choices: [slug], choiceMap: { weapon: slug } });

    it('lo slug diventa l\'instanceId del PRIMO oggetto con quello slug; il recalcolo lo fa da solo', () => {
        const c = build({ level: 5, feats: [legacy('longsword')], equipment: two });
        expect(c.feats[0].choiceMap?.weapon).toBe('inst-a');
        expect(c.feats[0].choices).toEqual(['inst-a']);
        expect(lineOf(c, 'inst-a').line.critSpecEnabled).toBe(true);
        expect(lineOf(c, 'inst-b').line.critSpecEnabled).toBe(false);
    });

    it('idempotente: una seconda esecuzione non cambia nulla (stesso oggetto)', () => {
        const c = build({ level: 5, feats: [legacy('rapier')], equipment: two });
        const again = migrateDesignatedWeaponPicks(c, 'signature-weapon');
        expect(again).toBe(c);
        expect(c.feats[0].choiceMap?.weapon).toBe('inst-r');
    });

    it('senza un oggetto con quello slug la scelta resta com\'e\' (mai cancellata) e non fa nulla', () => {
        const c = build({ level: 5, feats: [legacy('greatsword')], equipment: two });
        expect(c.feats[0].choiceMap?.weapon).toBe('greatsword');
        expect(c.feats[0].choices).toEqual(['greatsword']);
        for (const id of ['inst-a', 'inst-b', 'inst-r']) expect(lineOf(c, id).line.critSpecEnabled).toBe(false);
        // se l'oggetto arriva dopo, la scelta si lega a lui alla prossima ricalcolazione
        const later = recalculateCharacter({ ...c, equipment: [...c.equipment, entry('Greatsword', 'inst-g')] } as Character);
        expect(later.feats[0].choiceMap?.weapon).toBe('inst-g');
    });

    it('una scelta gia\' designata (instanceId) non viene toccata', () => {
        const c = build({ level: 5, feats: [signature('inst-b')], equipment: two });
        expect(c.feats[0].choiceMap?.weapon).toBe('inst-b');
    });
});

describe('arma designata: Pristine Weapon (l\'arma di Verdant Weapon)', () => {
    it('ferro freddo e argento solo sull\'arma verdeggiante, non sulle altre armi', () => {
        // featId = slug (come lo lascia migrateFeatIds all'apertura della scheda): i lettori di druidGaps cercano lo slug
        const base = build({ cls: 'Druid', level: 10, feats: [{ ...feat('Verdant Weapon', 1, { source: 'class', slotType: 'class' }), featId: 'verdant-weapon' }, { ...feat('Pristine Weapon', 10, { source: 'class', slotType: 'class' }), featId: 'pristine-weapon' }], equipment: [entry('Dagger', 'inst-d')], extra: { druidVerdantWeapon: weaponByName('Club').id } });
        const verdant = base.equipment.find(e => e.instanceId === VERDANT_WEAPON_INSTANCE);
        expect(verdant, 'l\'arma-seme compare nell\'inventario').toBeTruthy();
        const c = recalculateCharacter({ ...base, equipment: base.equipment.map(e => (e.instanceId === VERDANT_WEAPON_INSTANCE ? { ...e, wielded: { hands: 1 as const } } : e)) } as Character);
        expect((lineOf(c, VERDANT_WEAPON_INSTANCE).item.weaponData.materials ?? []).slice().sort()).toEqual(['cold-iron', 'silver']);
        expect(lineOf(c, 'inst-d').item.weaponData.materials ?? []).toEqual([]);
    });

    it('senza il talento l\'arma verdeggiante non ha materiali', () => {
        const base = build({ cls: 'Druid', level: 10, feats: [{ ...feat('Verdant Weapon', 1, { source: 'class', slotType: 'class' }), featId: 'verdant-weapon' }], extra: { druidVerdantWeapon: weaponByName('Club').id } });
        const c = recalculateCharacter({ ...base, equipment: base.equipment.map(e => (e.instanceId === VERDANT_WEAPON_INSTANCE ? { ...e, wielded: { hands: 1 as const } } : e)) } as Character);
        expect(lineOf(c, VERDANT_WEAPON_INSTANCE).item.weaponData.materials ?? []).toEqual([]);
    });
});
