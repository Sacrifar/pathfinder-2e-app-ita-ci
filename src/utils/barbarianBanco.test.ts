import { afterEach, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationById } from '../data/classSpecializations';
import { getWeapons } from '../data/pf2e-loader';
import { getRageDamageType, startRaging, stopRaging, DRAGON_INSTINCT_DAMAGE, ELEMENTAL_INSTINCT_DAMAGE_TYPES } from './barbarianRage';
import { applyTurnStartEffects, tickTurnEffects, applyEncounterEndEffects } from './turnEffects';
import { endEncounterStatesOnRest } from './longRest';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier, stackOptionalBonus } from './optionalRollStore';
import { getOptionalRollModifiers } from './situationalEffects';
import { getWeaponDamageParts } from './pf2e-math';
import { getSkillTrainingBoxes } from './skillActions';
import { getSkillTrainingSlots } from './skillTrainingSlots';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateResistances } from './recalcDefenses';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { ANIMAL_INSTINCT_IDS } from './barbarianAnimalInstinct';
import { getRagingResistanceEntries } from './barbarianRagingResistance';
import { FIST_WEAPON_ID } from './fistStrike';

function build(id: string, level = 11, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return { ...c, classId: getClassIdByName('Barbarian')!, level, classSpecializationId: 'instinct_' + id,
        abilityScores: { ...c.abilityScores, str: 18, con: 16 },
        hitPoints: { ...c.hitPoints, current: 5, max: 50, temporary: 0 }, ...extra };
}
afterEach(clearArmedModifiers);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const mighty = (c: Character, name = 'Greatsword') => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, 'w')
    .filter(m => m.source.startsWith('Mighty Rage'));

it('Furia Possente sul primo Colpo del primo turno, una sola quota in più', () => {
    const c = applyTurnStartEffects(startRaging(build('fury')));
    expect(getWeaponDamageParts(c, weapon('Greatsword'))?.rage).toBe(7);
    const ticks = mighty(c);
    expect(ticks).toHaveLength(1);
    expect(ticks[0].sourceIt).toContain('Collera Rapida');
    setArmedModifier(ticks[0], true, 'w');
    const roll = () => applyArmedToFormula('damage', '1d12+11', [], 'w');
    expect(roll().formula).toBe('1d12+11+7');
    expect(roll().formula).toBe('1d12+11');
    expect(mighty(c, 'Dagger')[0].bonus).toBe(3);
    expect(mighty(c, 'Longbow')).toEqual([]);
    expect(mighty(tickTurnEffects(c))).toEqual([]);
    expect(mighty(prepareStoredCharacter(JSON.parse(JSON.stringify(tickTurnEffects(c)))))).toEqual([]);
    expect(mighty({ ...c, activeRage: { ...c.activeRage!, roundsRemaining: 3 } })).toEqual([]);
    expect(mighty(stopRaging(c))).toEqual([]);
    expect(mighty({ ...c, level: 10 })).toEqual([]);
});
it('Furia Possente conserva il tipo separato anche sul critico', () => {
    const c = startRaging(build('elemental', 11, { barbarianInstinctChoice: { elementalElement: 'fire' } }));
    const [tick] = mighty(c);
    expect(tick).toMatchObject({ damageType: 'fire', bonus: 6 });
    setArmedModifier(tick, true, 'w');
    expect(applyArmedToFormula('damage', '1d12+4', [], 'w', true, undefined, true, 'slashing'))
        .toMatchObject({ formula: '1d12+4', typedExtras: [{ damageType: 'fire', value: 6 }] });
});

const saves = (c: Character, key = 'will') => getOptionalRollModifiers(c, key).filter(m => m.source.startsWith('Superstitious Resilience'));
it('Superstizione cura solo coi PF temporanei ottenuti, attende 100 round anche tra incontri', () => {
    const base = build('superstition');
    const c = startRaging(base);
    expect.soft(c.hitPoints).toMatchObject({ current: 19, temporary: 14 });
    expect(base.hitPoints.current).toBe(5);
    const ended = applyEncounterEndEffects(JSON.parse(JSON.stringify(c)));
    expect(prepareStoredCharacter(JSON.parse(JSON.stringify(ended))).rageHealingRounds).toBe(100);
    expect(startRaging(ended).hitPoints.current).toBe(19);
    let waited = ended;
    for (let i = 0; i < 99; ++i) waited = applyTurnStartEffects(waited);
    expect(startRaging(waited).hitPoints.current).toBe(19);
    expect(startRaging(applyTurnStartEffects(waited)).hitPoints.current).toBe(33);
    expect(startRaging(endEncounterStatesOnRest(c)).hitPoints.current).toBe(33);
    expect(startRaging({ ...base, hitPoints: { ...base.hitPoints, current: 45 } }).hitPoints.current).toBe(50);
    expect(startRaging({ ...base, hitPoints: { ...base.hitPoints, temporary: 20 } }).hitPoints.current).toBe(5);
    expect(startRaging({ ...base, rageTempHpLock: { roundsRemaining: 3 } }).hitPoints.current).toBe(5);
});
it('Superstizione offre +2 di stato solo sui tre TS in Furia', () => {
    const c = startRaging(build('superstition'));
    for (const key of ['will', 'reflex', 'fortitude']) {
        const mods = saves(c, key);
        expect(mods).toHaveLength(1);
        expect(mods[0].sourceIt).toContain('magia');
        expect(stackOptionalBonus(mods, key)).toBe(2);
        expect(stackOptionalBonus([...mods, { ...mods[0], bonus: 3 }], key)).toBe(3);
    }
    expect(saves(c, 'perception')).toEqual([]);
    expect(saves(stopRaging(c))).toEqual([]);
});
for (const [dedication, ability] of [['barbarian-dedication', 'instinct-ability'], ['WVU0c8rgcpGSRqSi', '4T9HHOdTk3yVbeoO']]) {
    it('Superstizione da Dedizione richiede Instinct Ability attiva ' + ability, () => {
        const c = build('fury', 6, { classId: getClassIdByName('Fighter')!, classSpecializationId: undefined, feats: [
            { featId: dedication, level: 2, source: 'class', choices: ['superstition'] },
            { featId: ability, level: 6, source: 'class' },
        ] });
        expect(startRaging({ ...c, level: 5 }).hitPoints.current).toBe(5);
        expect(saves(startRaging({ ...c, feats: c.feats.slice(0, 1) }))).toEqual([]);
        expect.soft(startRaging(c).hitPoints.current).toBe(14);
        expect(saves(startRaging(c))).toHaveLength(1);
    });
}

it('Bloodrager addestra Medicina e conserva le scelte al cambio di istinto', () => {
    const c = recalculateCharacter(build('bloodrager', 1, { manualSkillTraining: ['Arcana', 'Stealth'] }));
    const rank = (x: Character, name: string) => x.skills.find(s => s.name === name)?.proficiency;
    expect.soft(rank(c, 'Medicine')).toBe('trained');
    expect(rank(c, 'Athletics')).toBe('trained');
    expect.soft(getSkillTrainingSlots(c).totalSlots).toBe(2);
    expect.soft(getSkillTrainingBoxes(c).some(b => b.options.some(o => o.name === 'Medicine'))).toBe(false);
    const ordinary = recalculateCharacter({ ...c, classSpecializationId: 'instinct_fury' });
    expect(rank(ordinary, 'Medicine')).toBe('untrained');
    expect(getSkillTrainingSlots(ordinary).totalSlots).toBe(3);
    const back = recalculateCharacter({ ...ordinary, classSpecializationId: 'instinct_bloodrager' });
    expect(back.manualSkillTraining).toEqual(['Arcana', 'Stealth']);
    expect(rank(back, 'Medicine')).toBe('trained');
    const saved = ['Stealth', 'Medicine', 'Arcana'];
    const blood = recalculateCharacter({ ...ordinary, manualSkillTraining: saved, classSpecializationId: 'instinct_bloodrager' });
    expect(getSkillTrainingBoxes(blood).map(b => b.value)).toEqual(['Stealth', 'Arcana']);
    const restored = recalculateCharacter({ ...blood, classSpecializationId: 'instinct_fury' });
    expect(getSkillTrainingBoxes(restored).map(b => b.value)).toEqual(saved);
});

const animals = (animal: string, level = 1) => startRaging(build('animal', level, { barbarianInstinctChoice: { animal } }));
const items = (c: Character) => getEquippedStrikeItems(c, getWeapons());
it('Bestial Rage conserva il Pugno per tutti i 22 animali e vieta le armi', () => {
    expect(ANIMAL_INSTINCT_IDS).toHaveLength(22);
    const bear = animals('bear');
    expect(items(bear).map(i => i.weaponData.name)).toEqual(['Fist', 'Jaws', 'Claw']);
    const stance = items({ ...bear, activeToggles: ['stance:crane-stance'], feats: [{ featId: 'crane-stance', level: 1, source: 'class' }] });
    expect(stance.map(i => i.weaponData.name)).toEqual(['Crane Wing']);
    for (const animal of ANIMAL_INSTINCT_IDS) {
        const c = animals(animal);
        const sword = weapon('Greatsword');
        const equipped = { ...c, equipment: [{ id: sword.id, name: sword.name, bulk: 2, quantity: 1, wielded: { hands: 2 } } as Character['equipment'][number]] };
        const rows = items(equipped);
        expect.soft(rows.some(i => i.id === FIST_WEAPON_ID), animal).toBe(true);
        expect(items(stopRaging(equipped)).some(i => i.id === sword.id)).toBe(true);
        expect(rows.some(i => i.weaponData.id === sword.id)).toBe(false);
        expect(rows.some(i => i.weaponData.id.startsWith('animal-instinct-'))).toBe(true);
    }
});

const resist = (id: string, choice: Character['barbarianInstinctChoice']) =>
    recalculateResistances(startRaging(build(id, 9, { barbarianInstinctChoice: choice }))).resistances.filter(r => r.source?.name === 'Raging Resistance');
it('Elementale ha una sola resistenza per fonte nei sei elementi', () => {
    for (const elementalElement of Object.keys(ELEMENTAL_INSTINCT_DAMAGE_TYPES)) {
        expect.soft(resist('elemental', { elementalElement })).toEqual([expect.objectContaining({
            value: 6, conditional: true, type: expect.stringContaining(elementalElement),
        })]);
    }
});
it('Elemental Evolution cambia tipo al 2°, si sospende al 1° e torna al 2°', () => {
    for (const featId of ['elemental-evolution', 'XjoKCfvaSVaRHIV1']) {
        const c = startRaging(build('elemental', 2, { feats: [{ featId, level: 2, source: 'class' }],
            barbarianInstinctChoice: { elementalElement: 'fire', elementalEvolution: 'cold' } }));
        let curr = { ...c, activeRage: { ...c.activeRage!, instinctEmpowered: true } } as Character;
        const types = [2, 1, 2].map(level => {
            curr = recalculateCharacter({ ...curr, level });
            if (level === 1) curr = prepareStoredCharacter(JSON.parse(JSON.stringify(curr)));
            return getRageDamageType(curr, 'slashing');
        });
        expect.soft(types).toEqual(['cold', 'fire', 'cold']);
    }
});
it('Ragnatela a distanza senza danni al 1° e dopo la specializzazione', () => {
    for (const level of [1, 7]) {
        const c = animals('spider', level);
        const web = items(c).find(i => i.weaponData.name === 'Web');
        expect(web?.weaponData.range).toBe(15);
        const line = getStrikeLine(c, web!, { language: 'it', t: k => k });
        expect(line.displayName).toContain('Ragnatela');
        expect(line.damageText).not.toMatch(/\dd\d/);
        expect(getWeaponDamageParts(c, web!.weaponData)).toBeNull();
        const roll = buildWeaponStrikeViews(c, web!.weaponData, web!, false, () => '1d6');
        expect(roll.view.damage).toBe('');
        expect(roll.range?.incrementFt).toBe(15);
        expect(roll.view.outcomeNotes).toContainEqual(expect.objectContaining({
            outcomes: ['success', 'criticalSuccess'], textIt: expect.stringMatching(/3 m.*1 round.*Immobilizzato.*Sfuggire/),
        }));
    }
});
it('Crystal e Forest hanno una sola resistenza perforante', () => {
    for (const [dragonType, type] of Object.entries(DRAGON_INSTINCT_DAMAGE)) {
        const c = build('dragon', 9, { barbarianInstinctChoice: { dragonType } });
        const expected = [...new Set(['piercing', type])];
        expect.soft(getRagingResistanceEntries(c).resistances.map(r => r.type), dragonType).toEqual(expected);
        expect(resist('dragon', { dragonType }).map(r => r.type)).toEqual(expected);
    }
});
it('fonti delle quattro specializzazioni del Barbaro fuori da PC2', () => {
    for (const [id, source] of Object.entries({ elemental: 'Rage of Elements', bloodrager: 'War of Immortals', decay: '#202: Severed at the Root', ligneous: '#202: Severed at the Root' })) {
        expect.soft(getSpecializationById('instinct_' + id)?.source, id).toBe(source);
    }
});
