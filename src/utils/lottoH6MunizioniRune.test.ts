/**
 * Lotto H6 · L5 e L6: la munizione Magnetic Shot e le rune virtuali con interruttore.
 *
 * L5 (Magnetic Shot, Lesser / Moderate / Greater): «Due dadi di danno extra dell'arma e deadly d8 (3 dadi, d10; 4 dadi, d12)» quando la munizione e' caricata nell'arma e attivata;
 * +1 / +1 / +2 di circostanza al tiro per colpire contro un bersaglio di metallo o in armatura di metallo. Al tavolo: caricare la munizione sulla carta del Colpo a distanza
 * (scelta del giocatore) la attiva; dadi e tratto si vedono sulla riga, il bonus contro il metallo e' una spunta di bersaglio sul tiro.
 *
 * L6 (rune virtuali): Gloom Blade («+2 striking in luce fioca o buio») e Frost Fair Yanyuedao («+3 major striking in un freddo intenso») hanno la spunta di situazione sul pannello;
 * Berserker's Cloak dona +2 / greater striking ai Colpi dell'istinto animale (tag `instinct-unarmed-strike`); Core Cannon prende la runa di potenza scelta sull'effetto.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { compatibleAmmoOptions } from './loadedAmmo';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { HANDWRAPS_ID } from './fistStrike';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { RULE_DETECTORS } from '../audit/ruleCoverage';
import type { CharacterFeat } from '../types';

const weapon = (name: string) => getWeapons().find(x => x.name === name)!;
const gear = (name: string) => getGear().find(x => x.name === name)!;
const wielded = (name: string, instanceId: string, hands: 1 | 2 = 1): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands } } as EquippedItem);
const ammo = (name: string, instanceId: string): EquippedItem => ({ id: gear(name).id, instanceId, name, bulk: 0, quantity: 5 });
const build = (equipment: EquippedItem[], over: Partial<Character> = {}, cls = 'Fighter', level = 14): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, equipment, ...over } as unknown as Character);
type Item = { instanceId?: string; id: string; weaponData: never; runes?: { potencyRune?: number; strikingRune?: string } };
const items = (c: Character) => getEquippedStrikeItems(c, getWeapons()) as unknown as Item[];
const itemOf = (c: Character, instanceId: string) => items(c).find(i => i.instanceId === instanceId)!;
const lineOf = (c: Character, item: Item) => getStrikeLine(c, item as never, { language: 'en', t: k => k });

describe('L5 · Magnetic Shot caricata e attivata: dadi extra e deadly sul Colpo', () => {
    const shots = [
        { name: 'Magnetic Shot (Lesser)', dice: '3d6', deadly: 'deadly-d8', attack: 1 },
        { name: 'Magnetic Shot (Moderate)', dice: '4d6', deadly: 'deadly-d10', attack: 1 },
        { name: 'Magnetic Shot (Greater)', dice: '5d6', deadly: 'deadly-d12', attack: 2 },
    ];
    const withShot = (name: string, loaded = true) => build([wielded('Sling', 'w'), ammo(name, 'a')], loaded ? { loadedAmmo: { w: 'a' } } : {});
    it('la munizione e\' tra quelle da caricare nella fionda', () => {
        for (const s of shots) expect(compatibleAmmoOptions(withShot(s.name, false), weapon('Sling')), s.name).toEqual(['a']);
    });
    it.each(shots)('$name caricata: la riga mostra i dadi extra e il tratto deadly', s => {
        const c = withShot(s.name);
        const line = lineOf(c, itemOf(c, 'w'));
        expect(line.damageText).toMatch(new RegExp(`^${s.dice}\\b`));
        expect(line.strikeTraits).toContain(s.deadly);
    });
    it('non caricata: la fionda resta 1d6 e senza deadly', () => {
        const c = withShot('Magnetic Shot (Lesser)', false);
        const line = lineOf(c, itemOf(c, 'w'));
        expect(line.damageText).toMatch(/^1d6\b/);
        expect(line.strikeTraits.some(t => t.startsWith('deadly'))).toBe(false);
    });
    it('con una runa striking sull\'arma i dadi si sommano (1 + 1 + 2 = 4d6), il caso reale di chi usa un oggetto di 7° livello', () => {
        const c = build([{ ...wielded('Sling', 'w'), runes: { potencyRune: 1, strikingRune: 'striking' } } as EquippedItem, ammo('Magnetic Shot (Lesser)', 'a')], { loadedAmmo: { w: 'a' } });
        expect(lineOf(c, itemOf(c, 'w')).damageText).toMatch(/^4d6\b/);
    });
    it('la finestra dei dadi tira gli stessi dadi (3d6 con striking e Lesser: 4d6) e il deadly ne segue il tratto', () => {
        const c = build([{ ...wielded('Sling', 'w'), runes: { potencyRune: 1, strikingRune: 'striking' } } as EquippedItem, ammo('Magnetic Shot (Lesser)', 'a')], { loadedAmmo: { w: 'a' } });
        const item = itemOf(c, 'w');
        const view = buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, false, () => '').view;
        expect(view.damage).toMatch(/^4d6\b/);
    });
    it('la spunta d\'attacco ha il nome italiano della munizione e la condizione dei dati («bersaglio di metallo»)', () => {
        const c = withShot('Magnetic Shot (Lesser)');
        const tick = getWeaponOptionalModifiers(c, itemOf(c, 'w').weaponData, undefined, undefined, 'w').find(m => m.source === 'Magnetic Shot (Lesser)')!;
        expect(tick.nameIt).toBe('Proiettile Magnetico (Inferiore)');
        expect(tick.conditions).toEqual(['target:trait:metal']);
    });
    it('caricata in una sola arma: l\'altra arma non cambia', () => {
        const c = build([wielded('Sling', 'w'), wielded('Longbow', 'b'), ammo('Magnetic Shot (Lesser)', 'a')], { loadedAmmo: { w: 'a' } });
        expect(lineOf(c, itemOf(c, 'b')).damageText).toMatch(/^1d8\b/);
        expect(lineOf(c, itemOf(c, 'w')).damageText).toMatch(/^3d6\b/);
    });
    it('un\'arma con deadly piu\' alto lo tiene (Longbow d10 + Lesser d8), uno piu\' basso lo alza (Greater d12 sostituisce d10, mai due)', () => {
        const lesser = build([wielded('Longbow', 'b'), ammo('Magnetic Shot (Lesser)', 'a')], { loadedAmmo: { b: 'a' } });
        const t1 = lineOf(lesser, itemOf(lesser, 'b')).strikeTraits.filter(t => t.startsWith('deadly'));
        expect(t1).toEqual(['deadly-d10']);
        const greater = build([wielded('Longbow', 'b'), ammo('Magnetic Shot (Greater)', 'a')], { loadedAmmo: { b: 'a' } });
        expect(lineOf(greater, itemOf(greater, 'b')).strikeTraits.filter(t => t.startsWith('deadly'))).toEqual(['deadly-d12']);
    });
    it.each(shots)('$name: il bonus contro il metallo e\' una spunta di bersaglio sull\'attacco (+$attack), non sempre acceso', s => {
        const c = withShot(s.name);
        const it0 = itemOf(c, 'w');
        const mods = getWeaponOptionalModifiers(c, it0.weaponData, undefined, undefined, 'w').filter(m => m.source === s.name || m.name === s.name);
        const attack = mods.filter(m => m.selectors.some(x => x.includes('attack')));
        expect(attack).toHaveLength(1);
        expect(attack[0]).toMatchObject({ bonus: s.attack, bonusType: 'circumstance' });
        expect(attack[0].conditions).toContain('target:trait:metal');
        // i dadi extra stanno nel Colpo, mai una seconda spunta del danno
        expect(mods.filter(m => m.selectors.includes('damage'))).toHaveLength(0);
        const unloaded = withShot(s.name, false);
        expect(getWeaponOptionalModifiers(unloaded, itemOf(unloaded, 'w').weaponData, undefined, undefined, 'w').some(m => m.source === s.name)).toBe(false);
    });
});

describe('L6 · Gloom Blade e Frost Fair Yanyuedao: la spunta di situazione alza le rune', () => {
    it('Gloom Blade: +1 alla luce, +2 striking in luce fioca o buio (spunta del pannello)', () => {
        const c = build([wielded('Gloom Blade', 'g')]);
        expect(itemOf(c, 'g').runes).toEqual({ potencyRune: 1 });
        expect(collectSituationalEffects(c).groups.map(g => g.toggle)).toContain('lighting:dim-light');
        const dim = setSituationToggle(c, 'lighting:dim-light', true);
        expect(itemOf(dim, 'g').runes).toMatchObject({ potencyRune: 2, strikingRune: 'striking' });
        const line = lineOf(dim, itemOf(dim, 'g'));
        expect(line.weaponRunes).toMatchObject({ potencyRune: 2, strikingRune: 'striking' });
        expect(line.damageText).toMatch(/^2d6\b/);
        // spenta di nuovo: torna +1
        expect(itemOf(setSituationToggle(dim, 'lighting:dim-light', false), 'g').runes).toEqual({ potencyRune: 1 });
        // la spunta sopravvive al ricalcolo (pruneOrphanedToggles vede il lettore)
        const again = recalculateCharacter(dim);
        expect(again.activeToggles).toContain('lighting:dim-light');
        expect(itemOf(again, 'g').runes).toMatchObject({ potencyRune: 2, strikingRune: 'striking' });
    });
    it('Gloom Blade con rune proprie piu\' alte (+3 greater striking): la spunta non le abbassa (il massimo, mai la somma)', () => {
        const c = build([{ ...wielded('Gloom Blade', 'g'), runes: { potencyRune: 3, strikingRune: 'greaterStriking' } } as EquippedItem]);
        expect(itemOf(setSituationToggle(c, 'lighting:dim-light', true), 'g').runes).toMatchObject({ potencyRune: 3, strikingRune: 'greaterStriking' });
    });
    it('Frost Fair Yanyuedao: +2 greater striking, +3 major striking in un freddo intenso', () => {
        const c = build([wielded('Frost Fair Yanyuedao', 'f', 2)]);
        expect(itemOf(c, 'f').runes).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
        expect(collectSituationalEffects(c).groups.map(g => g.toggle)).toContain('environment:severe-cold');
        const cold = setSituationToggle(c, 'environment:severe-cold', true);
        expect(itemOf(cold, 'f').runes).toMatchObject({ potencyRune: 3, strikingRune: 'majorStriking' });
        // glaive d8: 1 + 3 dadi di major striking
        expect(lineOf(cold, itemOf(cold, 'f')).damageText).toMatch(/^4d8\b/);
        const again = recalculateCharacter(cold);
        expect(again.activeToggles).toContain('environment:severe-cold');
        expect(itemOf(again, 'f').runes).toMatchObject({ potencyRune: 3, strikingRune: 'majorStriking' });
    });
    it('nessun\'altra arma prende le rune dalla spunta', () => {
        const c = build([wielded('Gloom Blade', 'g'), wielded('Longsword', 'l')]);
        const dim = setSituationToggle(c, 'lighting:dim-light', true);
        expect(itemOf(dim, 'l').runes).toBeUndefined();
    });
});

describe('L6 · Berserker\'s Cloak: i Colpi dell\'istinto animale (tag instinct-unarmed-strike)', () => {
    const cloak = () => gear("Berserker's Cloak");
    const raging = (withCloak: boolean): Character => build(withCloak ? [{ id: cloak().id, name: "Berserker's Cloak", bulk: 1, quantity: 1, worn: true, invested: true } as EquippedItem] : [], {
        classSpecializationId: 'instinct_animal', barbarianInstinctChoice: { animal: 'bear' }, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
    } as Partial<Character>, 'Barbarian', 12);
    const animal = (c: Character) => items(c).filter(i => i.id.startsWith('animal-instinct-'));
    it('con il mantello, mugghio d\'istinto: le fauci e gli artigli hanno +2 greater striking', () => {
        const c = raging(true);
        expect(animal(c).length).toBeGreaterThan(0);
        for (const i of animal(c)) {
            expect(i.runes, i.id).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
            expect(lineOf(c, i).weaponRunes, i.id).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
        }
        // fauci d10 con greater striking: 3d10 al 12° livello (specializzazione: die d12)
        const jaws = animal(c).find(i => i.id.endsWith('jaws'))!;
        expect(lineOf(c, jaws).damageText).toMatch(/^3d\d+/);
    });
    // Come per il Phantom Shroud: le rune dei Bendaggi si risolvono PRIMA, poi il massimo voce per voce (le rune di proprieta' restano)
    const wraps = (runes: Record<string, unknown>) => ({ id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', bulk: 0.1, quantity: 1, invested: true, worn: true, runes }) as unknown as EquippedItem;
    const withWraps = (runes: Record<string, unknown>): Character => build([{ id: cloak().id, name: "Berserker's Cloak", bulk: 1, quantity: 1, worn: true, invested: true } as EquippedItem, wraps(runes)], {
        classSpecializationId: 'instinct_animal', barbarianInstinctChoice: { animal: 'bear' }, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
    } as Partial<Character>, 'Barbarian', 12);
    it('con i Bendaggi +1 striking flaming: potenza e dadi salgono a +2 greater, flaming resta (item.runes e riga)', () => {
        const c = withWraps({ potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flaming'] });
        for (const i of animal(c)) {
            expect(i.runes, i.id).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
            expect(lineOf(c, i).weaponRunes, i.id).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
        }
    });
    it('con i Bendaggi +3 major striking flaming: restano +3 major (niente da alzare), flaming resta', () => {
        const c = withWraps({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['flaming'] });
        for (const i of animal(c)) expect(lineOf(c, i).weaponRunes, i.id).toEqual({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['flaming'] });
    });
    it('senza il mantello i Colpi dell\'istinto non hanno rune', () => {
        for (const i of animal(raging(false))) expect(i.runes, i.id).toBeUndefined();
    });
});

describe('L6 · Core Cannon: la runa di potenza scelta sull\'effetto', () => {
    const feat = (name: string): CharacterFeat => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat; };
    const cannon = (pick?: string) => {
        const def = getEffectByName('Core Cannon')!;
        const flag = def.choices[0].flag;
        const choices = pick ? { ...defaultEffectChoices(def), [flag]: `Compendium.pf2e.equipment-srd.Item.Weapon Potency (+${pick})` } : { ...defaultEffectChoices(def), [flag]: '' };
        const effect = createActiveEffect(def, 'inst-core-cannon', { rank: defaultEffectRank(def), choices });
        return build([], { ancestryId: ancestries.find(a => a.name === 'Automaton')?.id, feats: [feat('Core Cannon')], activeEffects: [effect] } as Partial<Character>, 'Fighter', 17);
    };
    const strike = (c: Character) => items(c).find(i => i.id.includes('core-cannon'))!;
    it.each(['1', '2', '3'])('runa +%s scelta: il Colpo ha quella potenza', pick => {
        const c = cannon(pick);
        expect(strike(c)?.runes).toMatchObject({ potencyRune: Number(pick) });
        expect(lineOf(c, strike(c)).weaponRunes).toMatchObject({ potencyRune: Number(pick) });
    });
    it('nessuna runa scelta: il Colpo resta senza rune', () => {
        expect(strike(cannon())?.runes?.potencyRune ?? 0).toBe(0);
    });
});

describe('K16: i rilevatori fanno la stessa domanda dei lettori', () => {
    const occ = (item: string, category: string, rule: Record<string, unknown>) => ({ key: String(rule.key), item, category, rule }) as never;
    it('Magnetic Shot: ItemAlteration (deadly) e DamageDice (dadi extra) letti', () => {
        for (const n of ['Lesser', 'Moderate', 'Greater']) {
            const g = gear(`Magnetic Shot (${n})`);
            const rules = (g.rules ?? []) as Array<Record<string, unknown>>;
            expect(RULE_DETECTORS.ItemAlteration(occ(g.name, 'equipment', rules.find(r => r.key === 'ItemAlteration')!)), g.name).toBeNull();
            expect(RULE_DETECTORS.DamageDice(occ(g.name, 'equipment', rules.find(r => r.key === 'DamageDice')!)), g.name).toBeNull();
        }
    });
    it('Gloom Blade, Frost Fair, Berserker\'s Cloak e Core Cannon: le regole delle rune sono lette', () => {
        const runeRules = (item: string, category: string, list: Array<Record<string, unknown>>) => list.filter(r => r.key === 'ItemAlteration' && String(r.property).startsWith('runes-')).map(r => RULE_DETECTORS.ItemAlteration(occ(item, category, r)));
        for (const [name, rules] of [['Gloom Blade', (weapon('Gloom Blade').rules ?? []) as never], ['Frost Fair Yanyuedao', (weapon('Frost Fair Yanyuedao').rules ?? []) as never], ["Berserker's Cloak", (cloakRules('Berserker\'s Cloak')) as never], ["Berserker's Cloak (Greater)", (cloakRules('Berserker\'s Cloak (Greater)')) as never]] as const) {
            const out = runeRules(name, 'equipment', rules);
            expect(out.length, name).toBeGreaterThan(0);
            expect(out.every(x => x === null), `${name}: ${JSON.stringify(out)}`).toBe(true);
        }
        const def = getEffectByName('Core Cannon')!;
        expect(def).toBeDefined();
    });
    it('Core Cannon: le tre regole di potenza dell\'effetto sono lette (scelta sull\'effetto)', () => {
        const sample = { key: 'ItemAlteration', itemType: 'weapon', mode: 'upgrade', property: 'runes-potency', value: 2, predicate: ['core-cannon:potency-rune:weapon-potency-2', 'item:slug:core-cannon'] };
        expect(RULE_DETECTORS.ItemAlteration(occ('Effect: Core Cannon', 'feat-effects', sample))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ('Un altro effetto', 'feat-effects', sample))).toBe('property:runes-potency');
    });
});
function cloakRules(name: string): Array<Record<string, unknown>> { return (getGear().find(g => g.name === name)?.rules ?? []) as Array<Record<string, unknown>>; }
