import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getGear } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY, getCharacter, refreshCharacters, sameCharacterContent, saveCharacters } from './characterStorage';
import { openStoredSheet } from './characterUpdate';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getInventoryBulk } from './encumbrance';
import { addGearToCharacter, buildGearEquipmentItem, buildWeaponEquipmentItem, buyGearForCharacter, buyWeaponForCharacter } from './sheetCharacterActions';
import { applySale, getItemUnitPriceGp } from './sellItems';
import { currencyToGold } from './currency';
import { keepEquippedDefenseItem } from './defenseEquip';
import { getBackgrounds, getFeatById, getWeapons } from '../data/pf2e-loader';
import { HELD_OBJECT_TOGGLE } from './situationalToggles';
import { applyBackgroundSelection } from './characterSelections';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { CUSTOM_PACK_STORAGE_KEY, emptyCustomPack, readBundledCharacter, resetCustomPackCache, withUsedCustomDefinitions } from './customPack';
import { encodeFirestoreDocument } from '../services/firestoreArrays';
import { emptyCustomClass } from './customClass';
import { importCharacterFromJSON } from './characterExport';
import { decodeSharePayload, encodeSharePayload } from './shareLink';
import type { CustomPack } from '../types/customPack';

const bg = { id: 'custom:keeper', name: 'Keeper', skills: [] as string[], description: '', traits: [], effects: [], featId: 'toughness' };
const background = (name: string) => getBackgrounds().find(b => b.name === name)!;
const rank = (pg: Character, name: string) => pg.skills.find(s => s.name === name)?.proficiency;

it('la concessione recuperata su una scheda vecchia ha quantità stabile dalla prima apertura', () => {
    const pg = reopen({ ...createEmptyCharacter(), level: 2, feats: [{ featId: 'spectral-dagger', level: 2, source: 'class' }] });
    expect(pg.equipment[0].quantity).toBe(1);
});

it.each(['spectral-dagger', 'ZbK0WZRDjm1sfOKD'])('riattiva %s in mano solo se c’è posto', featId => {
    const first = reopen(recalculateCharacter({ ...createEmptyCharacter(), level: 2, feats: [{ featId, level: 2, source: 'class' }] }));
    const dagger = first.equipment.find(e => e.name === 'Spectral Dagger')!;
    const low = reopen({ ...first, level: 1, equipment: [{ ...dagger, wielded: { hands: 1 } }] });
    expect(low.equipment[0].grantedInactive).toBe(true);
    for (const [name, object, fits] of [['Greatsword', false, false], ['Longsword', true, false], ['Longsword', false, true]] as const) {
        const sword = buildWeaponEquipmentItem(getWeapons().find(w => w.name === name)!);
        const held = reopen({ ...low, equipment: [...low.equipment, sword], activeToggles: object ? [HELD_OBJECT_TOGGLE] : [] });
        const up = reopen({ ...held, level: 2 });
        const back = up.equipment.find(e => e.instanceId === dagger.instanceId)!;
        expect(back.grantedInactive).toBeFalsy();
        expect.soft(!!back.wielded, name).toBe(fits);
        expect(up.equipment.find(e => e.instanceId === sword.instanceId)?.wielded).toEqual(sword.wielded);
    }
});

it.each(['toughness', getFeatById('toughness')!.rawId!])('il bonus manuale %s resta del giocatore attraverso cambio e ritorno', featId => {
    const pack = { ...emptyCustomPack(), backgrounds: [bg] };
    const manual = { featId, source: 'bonus' as const, level: 1 };
    const pg = reopen({ ...createEmptyCharacter(), backgroundId: bg.id, level: 5, feats: [manual] }, pack);
    expect(pg.feats.filter(f => f.featId === 'toughness')).toHaveLength(1);
    expect.soft(pg.feats[0].customBackgroundGrant).toBeUndefined();
    const other = reopen(applyBackgroundSelection(pg, background('Acolyte').id, undefined, undefined)!, pack);
    expect.soft(other.feats.some(f => f.featId === 'toughness')).toBe(true);
    const low = reopen({ ...other, level: 1 }, pack);
    const back = reopen({ ...applyBackgroundSelection(low, bg.id, undefined, undefined)!, level: 5 }, pack);
    expect(back.feats).toEqual(pg.feats);
    expect(back.hitPoints.max).toBe(pg.hitPoints.max);
});

const oldBonus = (featId: string, choices?: string[]) => ({ featId, level: 1, source: 'bonus' as const, choices });
function oldKeeper(...feats: Character['feats']) {
    const pg = { ...createEmptyCharacter(), name: 'Keeper', level: 5, backgroundId: bg.id, feats };
    delete pg.customBackgroundGrantMigrated;
    return pg;
}
const keeperPack = (featId: string) => ({ ...emptyCustomPack(), backgrounds: [{ ...bg, featId }] });

it.each([['assurance', 'athletics'], ['additional-lore', 'Mining Lore']])('vecchio bonus %s: una sola concessione con la scelta, anche dopo un cambio del pacchetto', (id, choice) => {
    const pack = keeperPack(id);
    const first = reopen(oldKeeper(oldBonus(getFeatById(id)!.rawId!, [choice])), pack);
    expect(first.feats).toHaveLength(1);
    expect(first.feats[0]).toMatchObject({ featId: id, choices: [choice], customBackgroundGrant: { id: bg.id } });
    const low = reopen({ ...first, level: 1 }, keeperPack('fleet'));
    expect(low.feats.find(f => f.featId === id)?.customBackgroundGrant?.inactive).toBe(true);
    const up = reopen({ ...low, level: 5 }, pack);
    expect(up.feats.filter(f => f.featId === id)).toEqual(first.feats);
});

it.each(['toughness', 'Robustezza'])('vecchio bonus %s: si ripara e lascia la scheda con il background', featId => {
    const pack = keeperPack('toughness');
    const pg = reopen({ ...oldKeeper(oldBonus(featId)), classId: getClassIdByName('Fighter')! }, pack);
    expect(pg.feats.map(f => f.featId)).toEqual(['toughness', 'shield-block']);
    const other = reopen(applyBackgroundSelection(pg, background('Acolyte').id, undefined, undefined)!, pack);
    expect(other.feats.some(f => f.featId === 'toughness')).toBe(false);
    expect(other.hitPoints.max).toBe(pg.hitPoints.max - 5);
    const low = reopen({ ...other, level: 1 }, pack);
    const back = reopen({ ...applyBackgroundSelection(low, bg.id, undefined, undefined)!, level: 5 }, pack);
    expect(back.feats.map(f => f.featId).sort()).toEqual(['shield-block', 'toughness']);
    expect(back.feats.find(f => f.featId === 'toughness')?.customBackgroundGrant).toEqual({ id: bg.id });
    expect(back.hitPoints.max).toBe(pg.hitPoints.max);
});

it('fra due vecchie copie ripetibili adotta solo quella compilata e non ripete la migrazione', () => {
    const pack = keeperPack('assurance');
    const pg = reopen(oldKeeper(oldBonus('assurance'), oldBonus('assurance', ['athletics'])), pack);
    expect(pg.feats.map(f => f.customBackgroundGrant?.id)).toEqual([undefined, bg.id]);
    expect(pg.feats[1].choices).toEqual(['athletics']);
    const away = reopen(applyBackgroundSelection(pg, background('Acolyte').id, undefined, undefined)!, pack);
    expect(away.feats.filter(f => f.featId === 'assurance')).toEqual([pg.feats[0]]);
    const back = reopen({ ...away, backgroundId: bg.id, feats: [pg.feats[0]] }, pack);
    expect(back.feats.map(f => f.customBackgroundGrant?.id)).toEqual([undefined, bg.id]);
});

it('una concessione già segnata e cambiata nel pacchetto non adotta un bonus manuale', () => {
    const prior = { ...oldBonus('assurance', ['athletics']), customBackgroundGrant: { id: bg.id } };
    const pg = reopen(oldKeeper(prior, oldBonus('toughness')), keeperPack('toughness'));
    expect(pg.feats[0].customBackgroundGrant?.inactive).toBe(true);
    expect(pg.feats[1].customBackgroundGrant).toBeUndefined();
    expect(reopen(pg, keeperPack('assurance')).feats[0].choices).toEqual(['athletics']);
});

it('attende il pacchetto mancante, ma non adotta la copia di livello superiore', () => {
    const old = oldKeeper({ ...oldBonus('assurance', ['athletics']), level: 3 }, oldBonus('assurance', ['arcana']));
    const missing = reopen(old, emptyCustomPack());
    expect(missing.customBackgroundGrantMigrated).toBeUndefined();
    const pg = reopen(missing, keeperPack('assurance'));
    expect(pg.feats.map(f => f.customBackgroundGrant?.id)).toEqual([undefined, bg.id]);
    expect(pg.feats[1].choices).toEqual(['arcana']);
});

it('Sapienze EN e IT tra le abilità personali convivono con quella dedicata', () => {
    const cls = { ...emptyCustomClass('custom:pilot', 'Pilot'), trainedSkills: ['Sailing Lore', 'Sapienza (Architettura)'] };
    const pack = { ...emptyCustomPack(), classes: [cls], backgrounds: [{ ...bg, skills: ['Lore: Mining', 'Sapienza: Architettura'], lore: 'Labor Lore' }] };
    const pg = reopen({ ...createEmptyCharacter(), classId: cls.id, backgroundId: bg.id }, pack);
    expect(pg.skills.filter(s => s.name.endsWith(' Lore') && s.proficiency === 'trained').map(s => s.name).sort())
        .toEqual(['Architecture Lore', 'Labor Lore', 'Mining Lore', 'Sailing Lore']);
});

const loreIndex = (pg: Character) => pg.feats.findIndex(f => getFeatById(f.featId)?.id === 'additional-lore');
const loreBoxes = (pg: Character) => getFeatPlanChoices(pg, { language: 'en', t: k => k, getName: e => e.name }, loreIndex(pg));
it.each([
    ['Archaeologist', 'Architecture'], ['Kartaji Epicurean', 'Cooking'], ['Library Dweller', 'Library'],
    ['Newcomer', 'Library'], ['Pathfinder Hopeful', 'Pathfinder Society'], ['Pillar', 'Labor'], ['Northridge Scholar', 'Academia'],
])('%s: la Sapienza propria resta addestrata, solo la scelta avanza', (name, subject) => {
    const pg = reopen(recalculateCharacter({ ...createEmptyCharacter(), backgroundId: background(name).id, backgroundChoices: { variant: 'none' } }));
    expect(loreIndex(pg)).toBeGreaterThanOrEqual(0);
    expect.soft(loreBoxes(pg)[0]?.value).toBeFalsy();
    const picked = reopen({ ...setFeatPlanChoice(pg, loreIndex(pg), 'lore', 'Azlanti'), level: 7 });
    expect.soft(rank(picked, subject + ' Lore')).toBe('trained');
    expect(rank(picked, 'Azlanti Lore')).toBe('master');
    const old = reopen(setFeatPlanChoice(picked, loreIndex(picked), 'lore', subject + ' Lore'));
    expect.soft(loreBoxes(old)[0]?.value).toBeFalsy();
    expect(rank(old, subject + ' Lore')).toBe('trained');
});

it('Returned: Boneyard fissa anche se la vecchia casella è stata cambiata', () => {
    const pg = reopen(recalculateCharacter({ ...createEmptyCharacter(), backgroundId: background('Returned').id, level: 3 }));
    expect.soft(loreBoxes(pg)).toHaveLength(0);
    const changed = reopen(setFeatPlanChoice(pg, loreIndex(pg), 'lore', 'Azlanti'));
    expect(rank(changed, 'Boneyard Lore')).toBe('expert');
    expect(rank(changed, 'Azlanti Lore')).toBeUndefined();
});

it('Armi ed Equipaggiamento consegnano le stesse rune comprese su ogni voce comune', () => {
    const shared = getGear().filter(g => g.baseRunes && getWeapons().some(w => w.id === g.id));
    expect(shared.map(g => g.name)).toEqual(['Handwraps of Mighty Blows']);
    for (const gear of shared) {
        const weapon = getWeapons().find(w => w.id === gear.id)!;
        const pg = { ...createEmptyCharacter(), currency: { pp: 0, gp: 100, sp: 0, cp: 0 } };
        const bought = buyWeaponForCharacter(pg, weapon)!;
        expect(bought.equipment[0].runes).toEqual(buyGearForCharacter(pg, gear)!.equipment[0].runes);
        expect(currencyToGold(bought.currency)).toBe(65);
        const saved = reopen(bought);
        expect(saved.equipment[0].runes).toEqual({ potencyRune: 1 });
        const sold = reopen(applySale(saved, [{ key: saved.equipment[0].instanceId!, quantity: 1 }]));
        expect(currencyToGold(sold.currency)).toBe(82.5);
    }
});

it('Fasciature vecchie con rune vuote: recupera il prezzo solo senza traccia della rimozione', () => {
    const gear = getGear().find(g => g.name === 'Handwraps of Mighty Blows')!;
    const old = { id: gear.id, name: gear.name, bulk: gear.bulk, customization: { customName: 'Guanti di Bruno' }, runes: {} };
    const saved = reopen({ ...createEmptyCharacter(), equipment: [
        old, { ...old, baseRunesApplied: true }, { ...old, runes: { potencyRune: 0 } }, { ...old, runes: undefined },
    ] });
    expect(saved.equipment.map(e => getItemUnitPriceGp(e))).toEqual([35, 0, 0, 35]);
    expect(saved.equipment.map(e => e.runes)).toEqual([{ potencyRune: 1 }, {}, { potencyRune: 0 }, { potencyRune: 1 }]);
});

it.each([true, false])('Fasciature, acquisto %s: abbassa, ripristina e rivendi', paid => {
    const gear = getGear().find(g => g.name === 'Handwraps of Mighty Blows')!;
    const pg = { ...createEmptyCharacter(), currency: { pp: 0, gp: 35, sp: 0, cp: 0 } };
    const bought = reopen(paid ? buyGearForCharacter(pg, gear)! : addGearToCharacter(pg, gear));
    const lowered = reopen({ ...bought, equipment: [{ ...bought.equipment[0], runes: {} }] });
    expect.soft(getItemUnitPriceGp(lowered.equipment[0])).toBe(0);
    const restored = reopen({ ...lowered, equipment: [{ ...lowered.equipment[0], runes: { potencyRune: 1 } }] });
    expect(getItemUnitPriceGp(restored.equipment[0])).toBe(35);
    const sold = reopen(applySale(restored, [{ key: restored.equipment[0].instanceId!, quantity: 1 }]));
    expect(currencyToGold(sold.currency)).toBe(paid ? 17.5 : 52.5);
    expect(sold.equipment).toHaveLength(0);
});

it.each(['armor', 'shield'] as const)('difesa senza voce né definizione: %s resta nello zaino', slot => {
    const id = 'custom:perduta';
    const key = slot === 'armor' ? 'equippedArmor' : 'equippedShield';
    const pg = reopen({ ...createEmptyCharacter(), [key]: id });
    const removed = reopen({ ...keepEquippedDefenseItem(pg, slot), [key]: undefined });
    expect(removed.equipment).toMatchObject([{ id, name: id, quantity: 1 }]);
    const again = reopen({ ...removed, [key]: id, level: 8 });
    expect(keepEquippedDefenseItem(again, slot).equipment).toHaveLength(1);
});

afterEach(() => {
    vi.unstubAllGlobals();
    resetCustomPackCache();
    _resetCharacterStorageForTests();
});

function reopen(pg: Character, pack?: CustomPack) {
    const disk = new Map<string, string>([[CHARACTERS_STORAGE_KEY, JSON.stringify([pg])]]);
    if (pack) disk.set(CUSTOM_PACK_STORAGE_KEY, JSON.stringify(pack));
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => disk.get(key) ?? null,
        setItem: (key: string, value: string) => disk.set(key, value),
        removeItem: (key: string) => disk.delete(key),
    });
    _resetCharacterStorageForTests();
    resetCustomPackCache();
    const read = () => {
        refreshCharacters();
        return openStoredSheet(getCharacter(pg.id)!);
    };
    const first = read();
    expect(saveCharacters([recalculateCharacter(first)], { immediate: true }).ok).toBe(true);
    const second = read();
    expect(JSON.parse(JSON.stringify(second))).toEqual(JSON.parse(JSON.stringify(first)));
    expect(sameCharacterContent(second, read())).toBe(true);
    return second;
}

it('link: Robustezza manuale resta dopo il cambio da Keeper ad Accolito', async () => {
    const pack = keeperPack('toughness');
    const manual = reopen({ ...createEmptyCharacter(), backgroundId: bg.id, feats: [oldBonus('toughness')] }, pack);
    const copy = await decodeSharePayload(await encodeSharePayload(manual));
    expect.soft(copy.customBackgroundGrantMigrated).toBe(true);
    const opened = reopen(copy, pack);
    expect.soft(opened.feats[0].customBackgroundGrant).toBeUndefined();
    const other = reopen(applyBackgroundSelection(opened, background('Acolyte').id, undefined, undefined)!, pack);
    expect(other.feats.filter(f => f.featId === 'toughness')).toEqual(manual.feats);
});

it('link: una vecchia Robustezza senza segno viene adottata una volta sola', async () => {
    const pack = keeperPack('toughness');
    const copy = await decodeSharePayload(await encodeSharePayload(oldKeeper(oldBonus('toughness'))));
    expect(copy).not.toHaveProperty('customBackgroundGrantMigrated');
    const adopted = reopen(copy, pack);
    expect(adopted.feats).toMatchObject([{ featId: 'toughness', customBackgroundGrant: { id: bg.id } }]);
    const other = reopen(applyBackgroundSelection(adopted, background('Acolyte').id, undefined, undefined)!, pack);
    expect(other.feats.some(f => f.featId === 'toughness')).toBe(false);
    const manual = reopen({ ...other, backgroundId: bg.id, feats: [oldBonus('toughness')] }, pack);
    const again = reopen(await decodeSharePayload(await encodeSharePayload(manual)), pack);
    expect(again.feats[0].customBackgroundGrant).toBeUndefined();
});

it('file JSON e copia remota: stessi limiti, file valido intatto', async () => {
    vi.stubGlobal('FileReader', class {
        onload?: (event: { target: { result: string } }) => void;
        readAsText(file: Blob) {
            void file.text().then(result => this.onload?.({ target: { result } }));
        }
    });
    const read = (pg: Character) => importCharacterFromJSON(new Blob([JSON.stringify(pg)]) as File);
    const pack = keeperPack('toughness');
    const manual = reopen({ ...createEmptyCharacter(), name: 'Test', backgroundId: bg.id, feats: [oldBonus('toughness')] }, pack);
    const exported = withUsedCustomDefinitions(manual);
    for (const copy of [await read(exported), readBundledCharacter(encodeFirestoreDocument(exported, 'customPack'))]) {
        expect(copy).toHaveProperty('customBackgroundGrantMigrated', true);
        expect(reopen(copy, pack).feats[0].customBackgroundGrant).toBeUndefined();
    }
    const valid = reopen({ ...createEmptyCharacter(), name: 'Test', level: 13,
        equipment: [{ id: 'half', name: 'Half', quantity: 0.5, bulk: 1 }] });
    const parsed = await read(valid);
    expect(parsed.level).toBe(valid.level);
    expect(parsed.equipment).toEqual(valid.equipment);
    // Import fills legacy spell arrays before the sheet rebuilds spellcasting.
    // Compare all JSON fields at the same point in the save/open cycle.
    expect(JSON.parse(JSON.stringify(reopen(parsed)))).toEqual(JSON.parse(JSON.stringify(valid)));
    const broken = { ...valid, level: 99, equipment: [{ ...valid.equipment[0], quantity: -4 }] };
    const imported = reopen(await read(broken));
    expect(imported.level).toBe(20);
    expect(imported.equipment[0].quantity).toBe(1);
    expect(sameCharacterContent(prepareStoredCharacter(broken), imported)).toBe(true);
});

it.each([[99, 20], [-3, 1], [2.5, 2], [17, 17]])('livello letto da disco e copia remota %s → %s', (level, expected) => {
    const pg = { ...createEmptyCharacter(), level };
    expect(reopen(pg).level).toBe(expected);
    expect(prepareStoredCharacter(pg).level).toBe(expected);
});

it('corregge solo quantità negative, conserva zero e frazioni', () => {
    const equipment = [-4, 0, 0.5, 2.75, 1000].map((quantity, i) => ({ id: 'item-' + i, name: 'Item', bulk: 1, quantity }));
    const pg = { ...createEmptyCharacter(), equipment };
    for (const saved of [reopen(pg), prepareStoredCharacter(pg)]) {
        expect(saved.equipment.map(e => e.quantity)).toEqual([1, 0, 0.5, 2.75, 1000]);
    }
});

it.each([true, false])('una borsa in uno spazio extradimensionale perde la riduzione, tramite sacco = %s', indirect => {
    const item = (name: string, containerId?: string) => ({ ...buildGearEquipmentItem(getGear().find(g => g.name === name)!), quantity: 1, containerId });
    const outside = item('Spacious Pouch (Type I)');
    const sack = item('Sack', outside.instanceId);
    const inner = item('Spacious Pouch (Type I)', indirect ? sack.instanceId : outside.instanceId);
    const load = item('Ladder (10-foot)', inner.instanceId);
    const pg = reopen({ ...createEmptyCharacter(), equipment: [load, inner, ...(indirect ? [sack] : []), outside] });
    const bulk = getInventoryBulk(pg);
    expect(bulk.used(pg.equipment[pg.equipment.length - 1])).toBe(indirect ? 4.1 : 4);
    expect(bulk.status.currentBulk).toBe(1);
    const separate = reopen({ ...pg, equipment: pg.equipment.map(e => e.instanceId === inner.instanceId ? { ...e, containerId: undefined } : e) });
    expect(getInventoryBulk(separate).status.currentBulk).toBe(2);
});
