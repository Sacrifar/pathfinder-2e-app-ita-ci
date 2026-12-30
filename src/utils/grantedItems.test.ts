import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getBackgrounds, getFeats, getGear, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getHandsFree } from './handsFree';
import { getInventoryBulk } from './encumbrance';
import { wieldActiveWeaponCopy } from './grantedItemsLabels';
import { getEquippedStrikeItems } from './strikeData';
import { removeFeat } from './featActions';
import { getAffix, setSpellheartAffix } from './spellheartAffix';
import { applySale, completePendingSale, isSellable, quoteSale } from './sellItems';
import { applyGiftToCharacter } from './sessionGift';
import { isCarryMoveBlocked, movedToSection } from './inventoryData';
import { stowWeaponCopy, wieldExistingWeapon } from './weaponInventory';
import { applyAncestrySelection } from './characterSelections';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';
import { equipArmorFromInventory } from './defenseEquip';
import { getGrantedInventoryItems, resolveGrantedEquipment } from './grantedItems';
import { migrateFeatIds } from './archetypeDedication';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { chosenFeats } from './__fixtures__/chosenFeats';

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;
const background = (name: string) => getBackgrounds().find(b => b.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const ancestryFeat = (name: string, level: number): CharacterFeat => ({ featId: feat(name).id, level, source: 'ancestry', slotType: 'ancestry' });
const build = (anc: string, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1, ancestryId: ancestry(anc), feats, ...extra } as Character);
const noPenalties = calculateConditionPenalties([]);
const count = (c: Character, name: string) => c.equipment.filter(e => e.name === name && !e.grantedInactive).length;

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const removeAncestryFeat = (c: Character, f: CharacterFeat) => removeFeat(c, {
    selectionType: 'ancestryFeat', selectionLevel: 1, selectionSlotIndex: 0, entryIndex: c.feats.findIndex(x => x.featId === f.featId),
}, f.featId)!;

describe('fine di una concessione', () => {
    it.each([['Kashrishi', 'Tough Skin'], ['Automaton', 'Reinforced Chassis']])('%s, %s con runa libera la CA in entrambi gli ordini', (anc, name) => {
        const f = ancestryFeat(name, 1);
        const pg = build(anc, [f], { level: 10 });
        const armor = { ...pg.equipment.find(e => e.id === pg.equippedArmor)!, runes: { potencyRune: 1 } };
        const worn = reopen({ ...pg, equipment: [armor] });
        const human = (c: Character) => applyAncestrySelection(c, ancestry('Human'));
        const remove = (c: Character) => removeAncestryFeat(c, f);
        for (const [first, last] of [[remove, human], [human, remove]]) {
            let c = worn;
            for (const change of [first, last]) {
                c = change(c);
                for (const next of [c, reopen(c)]) {
                    expect.soft(next.equippedArmor).toBeFalsy();
                    expect.soft(next.equippedArmorInstanceId).toBeUndefined();
                    expect.soft(getAC(next, noPenalties)).toBe(22);
                    expect.soft(next.equipment).toMatchObject([{ ...armor, grantedInactive: true }]);
                }
                c = reopen(c);
            }
            const back = reopen({ ...applyAncestrySelection(c, ancestry(anc)), feats: [f] });
            expect(back.equipment).toEqual([armor]);
            expect(back.equippedArmorInstanceId).toBe(armor.instanceId);
            expect(getAC(back, noPenalties)).toBe(getAC(worn, noPenalties));
        }
    });

    it('riporre la pistola intatta non permette di venderla dopo il ritiro, per due cicli', () => {
        const f = ancestryFeat('Clan Pistol', 1);
        const pack = getGear().find(g => g.name === 'Backpack')!;
        const bag = { id: pack.id, name: pack.name, bulk: pack.bulk, instanceId: 'bag', isContainer: true };
        const initial = applyAncestrySelection(build('Human', [], { equipment: [bag] }), ancestry('Dwarf'));
        let c = reopen({ ...initial, feats: [f] });
        for (let i = 0; i < 2; i++) {
            const gun = c.equipment.find(e => e.name === 'Clan Pistol')!;
            const stowed = reopen({ ...c, equipment: c.equipment.map(e => e === gun ? movedToSection(e, 'stowed', 'bag') : e) });
            const gone = reopen(removeAncestryFeat(stowed, f));
            const lines = [{ key: gun.instanceId!, quantity: 1 }];
            expect.soft(gone.equipment.some(e => e.id === gun.id)).toBe(false);
            expect.soft(count(gone, 'Clan Dagger')).toBe(1);
            expect.soft(quoteSale(gone, lines).totalCp).toBe(0);
            c = reopen({ ...reopen(applySale(gone, lines)), feats: [f] });
            expect.soft(c.currency).toEqual(initial.currency);
            expect(count(c, 'Clan Pistol')).toBe(1);
        }
    });

    it('la pistola con runa rimane sospesa dopo la rimozione e torna senza presa a mani piene', () => {
        const f = ancestryFeat('Clan Pistol', 1);
        const c = build('Dwarf', [f]);
        const gun = { ...c.equipment[0], runes: { potencyRune: 1 } };
        const human = applyAncestrySelection({ ...c, equipment: wieldActiveWeaponCopy([gun], gun.id, 1)! }, ancestry('Human'));
        const sword = getWeapons().find(w => w.name === 'Greatsword')!;
        const held = { id: sword.id, name: sword.name, bulk: sword.bulk, instanceId: 'sword', wielded: { hands: 2 as const } };
        const gone = reopen(removeAncestryFeat({ ...human, equipment: [...human.equipment, held] }, f));
        expect.soft(gone.equipment.find(e => e.id === gun.id)).toMatchObject({ ...gun, grantedInactive: true });
        expect.soft(getInventoryBulk(gone).status.currentBulk).toBe(sword.bulk);
        const back = reopen({ ...applyAncestrySelection(gone, ancestry('Dwarf')), feats: [f] });
        for (const pg of [gone, back]) {
            expect(getHandsFree(pg)).toBe(0);
            const strikes = getEquippedStrikeItems(pg, getWeapons());
            expect.soft(strikes.flatMap(e => 'instanceId' in e && e.instanceId ? [e.instanceId] : [])).toEqual(['sword']);
        }
        expect.soft(back.equipment.filter(e => e.id === gun.id)).toEqual([gun]);
    });
});

describe('pugnale del clan alla scelta del Nano', () => {
    const dwarf = (c = build('Human', [])) => applyAncestrySelection(c, ancestry('Dwarf'));
    const human = (c: Character) => applyAncestrySelection(c, ancestry('Human'));
    const knife = 'Clan Dagger';

    it('una vendita preparata prima della sostituzione non spende il pugnale sospeso, né lo si può trasferire', () => {
        const c = dwarf();
        const key = c.equipment[0].instanceId!;
        const lines = [{ key, label: knife, quantity: 1 }];
        const totalCp = quoteSale(c, lines).totalCp;
        expect(totalCp).toBe(100);
        const high = recalculateCharacter({ ...c, feats: [ancestryFeat('Clan Pistol', 1)] });
        const item = high.equipment.find(e => e.instanceId === key)!;
        expect(item.grantedInactive).toBe(true);
        expect.soft(high.equipment.filter(isSellable).map(e => e.name)).toEqual(['Clan Pistol']);
        expect.soft(quoteSale(high, lines).totalCp).toBe(0);
        expect.soft(applySale(high, lines)).toBe(high);
        const settled = completePendingSale({ ...high, pendingSale: {
            saleId: 'stale', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Nano', shares: [], lines, totalCp, sellerCp: totalCp,
        } });
        expect.soft(settled.currency).toEqual(high.currency);
        expect.soft(settled.equipment).toEqual(high.equipment);
        expect.soft(applyGiftToCharacter(c, { id: 'gift', fromName: 'GM', item }, 'other', 'now')).toBe(c);
        expect.soft(isCarryMoveBlocked(item, 'stowed')).toBe(true);
        expect.soft(movedToSection(item, 'stowed', 'bag')).toBe(item);
        expect.soft(wieldExistingWeapon(high.equipment, item.id, 1)).toBeUndefined();
        const held = { ...item, wielded: { hands: 1 as const } };
        expect.soft(stowWeaponCopy([held], key)[0]).toBe(held);
    });

    it.each(['Potency Crystal', 'Jolt Coil'])('%s fissato al pugnale mai impugnato, anche dopo cambio di stirpe e riapertura', name => {
        const c = dwarf();
        const host = c.equipment[0];
        const crystal = getGear().find(g => g.name === name)!;
        const item = { id: crystal.id, name: crystal.name, instanceId: 'crystal', bulk: 0 };
        const affixed = setSpellheartAffix({ ...c, equipment: [...c.equipment, item] }, 'crystal', host.instanceId);
        const other = reopen(human(affixed));
        expect.soft(other.equipment.find(e => e.instanceId === host.instanceId)).toMatchObject({ ...host, grantedInactive: true });
        const back = reopen(dwarf(other));
        expect(back.equipment.filter(e => e.name === knife)).toEqual([host]);
        expect(getAffix(back, back.equipment.find(e => e.id === crystal.id)!).status).toBe('host-idle');
    });

    it('il pugnale modificato resta sospeso anche cambiando stirpe, una seconda copia rimane indipendente', () => {
        const c = dwarf();
        const original = { ...c.equipment[0], runes: { potencyRune: 1 }, containerId: 'bag' };
        const spare = { ...c.equipment[0], instanceId: 'spare', grantedBy: undefined };
        const high = recalculateCharacter({ ...c, equipment: [spare, original], feats: [ancestryFeat('Clan Pistol', 1)] });
        const other = reopen(human(high));
        const back = reopen(dwarf(other));
        for (const pg of [high, other, back]) {
            expect(pg.equipment.find(e => e.instanceId === original.instanceId)).toEqual({ ...original, grantedInactive: true });
            expect(pg.equipment.find(e => e.instanceId === 'spare')).toEqual(spare);
            expect(applySale(pg, [{ key: original.instanceId!, quantity: 1 }])).toBe(pg);
        }
        expect(reopen({ ...back, feats: [] }).equipment.filter(e => e.name === knife)).toEqual([spare, original]);
    });

    it('rimuovere e riprendere la pistola conserva la stessa copia personalizzata e la runa', () => {
        const f = ancestryFeat('Clan Pistol', 1);
        const c = recalculateCharacter({ ...dwarf(), feats: [f] });
        const pistol = { ...c.equipment.find(e => e.name === 'Clan Pistol')!, runes: { potencyRune: 1 } };
        const changed = { ...c, equipment: c.equipment.map(e => e.id === pistol.id ? pistol : e) };
        const other = reopen(removeAncestryFeat(changed, f));
        expect(other.equipment.find(e => e.id === pistol.id)).toEqual({ ...pistol, grantedInactive: true });
        expect(reopen({ ...other, feats: [f] }).equipment.filter(e => e.id === pistol.id)).toEqual([pistol]);
    });

    it('una copia alla scelta, identica dopo importazione, livello e riconferma, nessun regalo retroattivo', () => {
        const c = dwarf();
        expect(count(c, knife)).toBe(1);
        const again = dwarf(reopen({ ...c, level: 8 }));
        expect(again.equipment).toEqual(c.equipment);
        expect(human(again).equipment).toEqual([]);
        expect(dwarf(reopen(build('Dwarf', []))).equipment).toEqual([]);
    });

    it('una vendita resta definitiva anche cambiando livello, riaprendo e riselezionando', () => {
        const c = dwarf();
        expect(count(c, knife)).toBe(1);
        const sold = reopen({ ...c, equipment: [], level: 3 });
        expect(dwarf(sold).equipment).toEqual([]);
        expect(dwarf(human(sold)).equipment).toEqual([]);
    });

    it('cambiando stirpe restano pugnali personali e modifiche del giocatore', () => {
        const c = dwarf();
        const granted = c.equipment.find(e => e.name === knife)!;
        expect(granted?.grantedBy).toBeTruthy();
        const manual = { ...granted, instanceId: 'manual', grantedBy: undefined };
        expect(human({ ...c, equipment: [manual, granted] }).equipment).toEqual([manual]);
        expect(dwarf(build('Human', [], { equipment: [manual] })).equipment).toEqual([manual]);
        for (const change of [{ name: 'Ricordo' }, { runes: { potencyRune: 1 } }]) {
            const changed = { ...granted, ...change };
            expect(human({ ...c, equipment: [changed] }).equipment).toEqual([{ ...changed, grantedInactive: true }]);
        }
        for (const position of [{ worn: true }, { containerId: 'bag' }, { wielded: { hands: 1 as const } }]) {
            expect(human({ ...c, equipment: [{ ...granted, ...position }] }).equipment).toEqual([]);
        }
        expect(human({ ...c, equipment: [{ ...granted, quantity: 2 }] }).equipment).toEqual([{ ...granted, grantedBy: undefined }]);
    });

    it('Clan Pistol sostituisce il pugnale finché attivo, nessuna duplicazione o resurrezione', () => {
        const c = dwarf();
        const f = { ...ancestryFeat('Clan Pistol', 7), featId: feat('Clan Pistol').rawId! };
        const high = recalculateCharacter({ ...c, feats: [f], level: 7 });
        expect(count(high, knife)).toBe(0);
        expect(count(high, 'Clan Pistol')).toBe(1);
        const low = reopen({ ...high, level: 6 });
        expect(count(low, knife)).toBe(1);
        expect(count(low, 'Clan Pistol')).toBe(0);
        expect(low.equipment.find(e => e.name === knife)).toEqual(c.equipment[0]);
        const raised = recalculateCharacter({ ...low, level: 7 });
        expect(raised.equipment).toEqual(high.equipment);
        expect(human(raised).equipment.some(e => e.name === knife)).toBe(false);
        const without = recalculateCharacter({ ...raised, feats: [] });
        expect(without.equipment).toEqual(c.equipment);
        const soldDagger = recalculateCharacter({ ...low, equipment: low.equipment.filter(e => e.name !== knife), level: 7 });
        expect(reopen({ ...soldDagger, level: 6 }).equipment.some(e => e.name === knife)).toBe(false);
        const sold = reopen({ ...high, equipment: high.equipment.filter(e => e.name !== 'Clan Pistol') });
        expect(count(sold, knife)).toBe(0);
        expect(count(sold, 'Clan Pistol')).toBe(0);
    });
});

describe('oggetti concessi da GrantItem (equipment-srd)', () => {
    it('riassocia anche una maschera rinominata e una concessione con materiale personalizzato', () => {
        for (const [ancestryName, featName] of [['Orc', 'Orc Warmask'], ['Dwarf', 'Clan Pistol']]) {
            const f = ancestryFeat(featName, 1);
            const c = build(ancestryName, [f]);
            const item = c.equipment.find(e => e.name === featName)!;
            const mine = featName === 'Orc Warmask' ? { ...item, name: 'Cenere' } : { ...item, customization: { material: 'silver' as const } };
            const suspended = recalculateCharacter({ ...c, equipment: [mine], feats: [] });
            expect(suspended.equipment).toEqual([{ ...mine, grantedInactive: true }]);
            const saved = prepareStoredCharacter(JSON.parse(JSON.stringify(suspended)));
            expect(recalculateCharacter({ ...saved, feats: [f] }).equipment).toEqual([mine]);
        }
    });

    it('risolve per nome o per _id, ignora i riferimenti dinamici e gli altri pack', () => {
        expect(resolveGrantedEquipment('Compendium.pf2e.equipment-srd.Item.Clan Pistol')?.kind).toBe('weapon');
        expect(resolveGrantedEquipment('Compendium.pf2e.equipment-srd.Item.Tough Skin')?.kind).toBe('armor');
        expect(resolveGrantedEquipment('Compendium.pf2e.equipment-srd.Item.Orc Warmask')?.kind).toBe('gear');
        expect(resolveGrantedEquipment('Compendium.pf2e.feats-srd.Item.Clan Pistol')).toBeUndefined();
        expect(resolveGrantedEquipment('{item|flags.pf2e.rulesSelections.x}')).toBeUndefined();
        expect(resolveGrantedEquipment('Compendium.pf2e.equipment-srd.Item.Nonexistent Thing')).toBeUndefined();
    });

    it('Clan Pistol: l\'arma compare in inventario una volta sola, anche dopo ricalcoli ripetuti', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        expect(count(ch, 'Clan Pistol')).toBe(1);
        const entry = ch.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(entry.grantedBy).toBe(`feat:${ch.feats[0].featId}`);
        expect(entry.instanceId).toBeTruthy();
        const again = recalculateCharacter(recalculateCharacter(ch));
        expect(count(again, 'Clan Pistol')).toBe(1);
        expect(again.equipment.find(e => e.name === 'Clan Pistol')!.instanceId).toBe(entry.instanceId);
    });

    it('toglie il talento: l\'oggetto concesso sparisce, quelli acquistati a mano restano', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const withOther = { ...ch, equipment: [...ch.equipment, { id: 'x-manual', name: 'Backpack', bulk: 0 }] };
        const gone = recalculateCharacter({ ...withOther, feats: [] });
        expect(count(gone, 'Clan Pistol')).toBe(0);
        expect(gone.equipment.some(e => e.id === 'x-manual')).toBe(true);
    });

    it('livello sotto il talento: la voce resta INATTIVA con tutto il suo stato (investita, stesso instanceId); rialzando torna attiva', () => {
        const ch = build('Tengu', [ancestryFeat('Tengu Feather Fan', 5)], { level: 5 });
        expect(count(ch, 'Tengu Feather Fan')).toBe(1);
        const fan = ch.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        const invested = { ...ch, equipment: ch.equipment.map(e => (e === fan ? { ...e, invested: true, worn: true } : e)) };
        const low = recalculateCharacter({ ...invested, level: 3 });
        expect(low.feats.some(f => f.featId === ch.feats[0].featId)).toBe(true);
        expect(count(low, 'Tengu Feather Fan')).toBe(0);
        const kept = low.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        expect(kept).toMatchObject({ grantedInactive: true, invested: true, instanceId: fan.instanceId });
        const up = recalculateCharacter({ ...low, level: 5 });
        expect(count(up, 'Tengu Feather Fan')).toBe(1);
        expect(up.equipment.find(e => e.name === 'Tengu Feather Fan')).toMatchObject({ invested: true, worn: true, instanceId: fan.instanceId });
        expect(up.equipment.find(e => e.name === 'Tengu Feather Fan')!.grantedInactive).toBeFalsy();
    });

    it('registro: un oggetto venduto, consumato o cancellato NON ricompare ai ricalcoli seguenti', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const sold = recalculateCharacter({ ...ch, equipment: ch.equipment.filter(e => e.name !== 'Clan Pistol') });
        expect(count(sold, 'Clan Pistol')).toBe(0);
        expect(count(recalculateCharacter(recalculateCharacter({ ...sold, level: 3 })), 'Clan Pistol')).toBe(0);

        const hunted = build('Human', [], { backgroundId: background('Hunted by the Night') });
        const water = hunted.equipment.find(e => e.name === 'Holy Water');
        expect(water).toBeTruthy();
        const used = recalculateCharacter({ ...hunted, equipment: hunted.equipment.filter(e => e.name !== 'Holy Water') });
        expect(count(used, 'Holy Water')).toBe(0);
        expect(count(used, 'Religious Symbol (Wooden)')).toBe(1);
    });

    it('registro: tolta la fonte e rimessa, la concessione si rifa\' (come in Foundry)', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const sold = recalculateCharacter({ ...ch, equipment: ch.equipment.filter(e => e.name !== 'Clan Pistol') });
        const without = recalculateCharacter({ ...sold, feats: [] });
        expect(without.grantedItemLedger ?? {}).toEqual({});
        const again = recalculateCharacter({ ...without, feats: [ancestryFeat('Clan Pistol', 1)] });
        expect(count(again, 'Clan Pistol')).toBe(1);
    });

    it('quantita\' aumentata a mano e talento tolto: resta una copia, non piu\' concessa', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const two = { ...ch, equipment: ch.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, quantity: 2 } : e)) };
        const gone = recalculateCharacter({ ...two, feats: [] });
        const left = gone.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(left.quantity).toBe(1);
        expect(left.grantedBy).toBeUndefined();
        expect(gone.grantedItemLedger ?? {}).toEqual({});
    });

    it('patrimonio cambiato davvero: l\'oggetto concesso se ne va e la chiave del registro anche', () => {
        const ch = build('Surki', [], { heritageId: heritage('Hardshell Surki') });
        expect(Object.keys(ch.grantedItemLedger ?? {}).length).toBe(1);
        const other = recalculateCharacter({ ...ch, heritageId: undefined as unknown as string });
        expect(other.equipment.some(e => e.name === 'Hardshell Surki Carapace')).toBe(false);
        expect(other.grantedItemLedger ?? {}).toEqual({});
    });

    it('non duplica un oggetto gia\' presente a mano (e lo lascia se il talento viene tolto)', () => {
        const pistol = resolveGrantedEquipment('Compendium.pf2e.equipment-srd.Item.Clan Pistol')!;
        const manual = { id: pistol.id, instanceId: 'manual-1', name: pistol.name, bulk: pistol.bulk };
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)], { equipment: [manual] });
        expect(count(ch, 'Clan Pistol')).toBe(1);
        expect(ch.equipment[0].grantedBy).toBeUndefined();
        const gone = recalculateCharacter({ ...ch, feats: [] });
        expect(count(gone, 'Clan Pistol')).toBe(1);
    });

    it('Orc Warmask: un oggetto indossabile, senza rune ne\' stato inventato', () => {
        const ch = build('Orc', [ancestryFeat('Orc Warmask', 1)]);
        const mask = ch.equipment.find(e => e.name === 'Orc Warmask')!;
        expect(mask).toMatchObject({ invested: false, worn: false });
    });

    it('Tough Skin: l\'armatura concessa viene indossata se non si indossa altro', () => {
        const ch = build('Kashrishi', [ancestryFeat('Tough Skin', 1)]);
        const skin = ch.equipment.find(e => e.name === 'Tough Skin')!;
        expect(skin).toBeTruthy();
        expect(ch.equippedArmor).toBe(skin.id);
        expect(ch.equippedArmorInstanceId).toBe(skin.instanceId);
    });

    it('Tough Skin: la CA usa l\'armatura concessa e, tolto il talento, CA e destrezza tornano senza armatura', () => {
        const skinData = getArmor().find(a => a.name === 'Tough Skin')!;
        const ch = build('Kashrishi', [ancestryFeat('Tough Skin', 1)]);
        expect(ch.armorClass.acBonus).toBe(skinData.acBonus);
        expect(ch.armorClass.dexCap).toBe(skinData.dexCap);
        const naked = build('Kashrishi', []);
        const dexLoss = Math.max(0, Math.floor((ch.abilityScores.dex - 10) / 2) - (ch.armorClass.dexCap ?? 99));
        expect(getAC(ch, noPenalties)).toBe(getAC(naked, noPenalties) + skinData.acBonus - dexLoss);
        const gone = recalculateCharacter({ ...ch, feats: [] });
        expect(gone.equipment.some(e => e.name === 'Tough Skin')).toBe(false);
        expect(gone.equippedArmor).toBeFalsy();
        expect(gone.equippedArmorInstanceId).toBeUndefined();
        expect(gone.armorClass.acBonus).toBe(0);
        expect(gone.armorClass.dexCap).toBe(99);
        expect(getAC(gone, noPenalties)).toBe(getAC(naked, noPenalties));
    });

    it('un\'altra armatura indossata non viene sostituita da quella concessa, e non viene toccata se si toglie il talento', () => {
        const other = getArmor().find(a => a.name === 'Leather Armor')!;
        const base = build('Kashrishi', []);
        const wearing = equipArmorFromInventory({ ...base, equipment: [{ id: other.id, instanceId: 'own-1', name: other.name, bulk: other.bulk }] }, other, 'own-1');
        const ch = recalculateCharacter({ ...wearing, feats: [ancestryFeat('Tough Skin', 1)] });
        expect(ch.equippedArmor).toBe(other.id);
        expect(ch.equipment.some(e => e.name === 'Tough Skin')).toBe(true);
        const gone = recalculateCharacter({ ...ch, feats: [] });
        expect(gone.equippedArmor).toBe(other.id);
        expect(gone.armorClass.acBonus).toBe(other.acBonus);
    });

    it('Pilgrim\'s Token (predicato self:level:1): concesso anche se il personaggio e\' di livello piu\' alto', () => {
        const ch = build('Human', [{ featId: feat("Pilgrim's Token").id, level: 1, source: 'skill', slotType: 'skill' }], { level: 6 });
        expect(count(ch, "Pilgrim's Token")).toBe(1);
    });

    it('patrimonio: Hardshell Surki concede il Carapace', () => {
        const ch = build('Surki', [], { heritageId: heritage('Hardshell Surki') });
        expect(count(ch, 'Hardshell Surki Carapace')).toBe(1);
        const other = recalculateCharacter({ ...ch, heritageId: undefined as unknown as string });
        expect(count(other, 'Hardshell Surki Carapace')).toBe(0);
    });

    it('background: Hunted by the Night concede i suoi oggetti', () => {
        const ch = build('Human', [], { backgroundId: background('Hunted by the Night') });
        expect(getGrantedInventoryItems(ch).every(g => g.sourceKey.startsWith('background:'))).toBe(true);
        expect(getGrantedInventoryItems(ch).map(g => g.item.name).sort()).toEqual(['Holy Water', 'Religious Symbol (Wooden)']);
        expect(ch.equipment.filter(e => e.grantedBy?.startsWith('background:')).map(e => e.name).sort()).toEqual(['Holy Water', 'Religious Symbol (Wooden)']);
        expect(ch.equipment.filter(e => e.grantedBy?.startsWith('background:')).length).toBe(getGrantedInventoryItems(ch).length);
    });

    it('ascendenza cambiata (talento non valido): la voce diventa inattiva, tornando alla vecchia ascendenza e\' di nuovo attiva', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const human = recalculateCharacter({ ...ch, ancestryId: ancestry('Human') });
        expect(count(human, 'Clan Pistol')).toBe(0);
        expect(human.equipment.find(e => e.name === 'Clan Pistol')?.grantedInactive).toBe(true);
        expect(chosenFeats(human.feats).length).toBe(1);
        const back = recalculateCharacter({ ...human, ancestryId: ancestry('Dwarf') });
        expect(count(back, 'Clan Pistol')).toBe(1);
    });

    it('Reinforced Chassis: bonus oggetto +3 a L1, +4 dal 5, +5 dal 10 (ItemAlteration ac-bonus), stabile ai ricalcoli', () => {
        const base = getArmor().find(a => a.name === 'Reinforced Chassis')!;
        expect(base.acBonus).toBe(3);
        const at = (level: number) => build('Automaton', [ancestryFeat('Reinforced Chassis', 1)], { level });
        const l1 = at(1);
        expect(l1.equippedArmor).toBe(base.id);
        expect(l1.armorClass.acBonus).toBe(3);
        expect(at(4).armorClass.acBonus).toBe(3);
        expect(at(5).armorClass.acBonus).toBe(4);
        expect(at(9).armorClass.acBonus).toBe(4);
        const l10 = at(10);
        expect(l10.armorClass.acBonus).toBe(5);
        expect(l10.armorClass.dexCap).toBe(1);
        // ricalcoli ripetuti non sommano due volte, e scendendo di livello torna +4 / +3
        expect(recalculateCharacter(recalculateCharacter(l10)).armorClass.acBonus).toBe(5);
        expect(recalculateCharacter({ ...l10, level: 5 }).armorClass.acBonus).toBe(4);
        expect(recalculateCharacter({ ...l10, level: 1 }).armorClass.acBonus).toBe(3);
        // la CA usa il valore: stesso PG a L10 con acBonus riportato a 3 ha 2 punti in meno
        expect(getAC(l10, noPenalties) - getAC({ ...l10, armorClass: { ...l10.armorClass, acBonus: 3 } }, noPenalties)).toBe(2);
    });

    it('Reinforced Chassis: un altro oggetto che non e\' la corazza concessa non riceve l\'alterazione', () => {
        const other = getArmor().find(a => a.name === 'Leather Armor')!;
        const base = build('Kashrishi', []);
        const wearing = equipArmorFromInventory({ ...base, equipment: [{ id: other.id, instanceId: 'own-1', name: other.name, bulk: other.bulk }] }, other, 'own-1');
        const ch = recalculateCharacter({ ...wearing, level: 10 });
        expect(ch.armorClass.acBonus).toBe(other.acBonus);
    });

    it('Reinforced Chassis con pila quantity 2 e talento rimosso: resta una copia propria, la CA torna al bonus base dell\'armatura', () => {
        const base = getArmor().find(a => a.name === 'Reinforced Chassis')!;
        const l10 = build('Automaton', [ancestryFeat('Reinforced Chassis', 1)], { level: 10 });
        expect(l10.armorClass.acBonus).toBe(5);
        const pile = { ...l10, equipment: l10.equipment.map(e => (e.id === base.id ? { ...e, quantity: 2 } : e)) };
        const gone = recalculateCharacter({ ...pile, feats: [] });
        const left = gone.equipment.find(e => e.id === base.id)!;
        expect(left.quantity).toBe(1);
        expect(left.grantedBy).toBeUndefined();
        expect(gone.armorClass.acBonus).toBe(base.acBonus);
        expect(recalculateCharacter(gone).armorClass.acBonus).toBe(base.acBonus);
    });

    it('armatura concessa inattiva: non si indossa piu\' (CA e Dex cap tornano), riattivandola si indossa di nuovo', () => {
        const ch = build('Kashrishi', [ancestryFeat('Tough Skin', 1)]);
        expect(ch.equippedArmor).toBeTruthy();
        const human = recalculateCharacter({ ...ch, ancestryId: ancestry('Human') });
        expect(human.equippedArmor).toBeFalsy();
        expect(human.armorClass.acBonus).toBe(0);
        expect(human.equipment.find(e => e.name === 'Tough Skin')?.grantedInactive).toBe(true);
        const back = recalculateCharacter({ ...human, ancestryId: ancestry('Kashrishi') });
        expect(back.equippedArmor).toBe(ch.equippedArmor);
        expect(back.armorClass.acBonus).toBe(ch.armorClass.acBonus);
        expect(back.equipment.find(e => e.name === 'Tough Skin')?.releasedFromSlot).toBeUndefined();
    });

    it('armatura concessa nello zaino (non indossata): inattiva e di nuovo attiva resta nello zaino', () => {
        const ch = build('Kashrishi', [ancestryFeat('Tough Skin', 1)]);
        const skin = ch.equipment.find(e => e.name === 'Tough Skin')!;
        const stowed = recalculateCharacter({ ...ch, equippedArmor: undefined, equippedArmorInstanceId: undefined, armorClass: { ...ch.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 } });
        const human = recalculateCharacter({ ...stowed, ancestryId: ancestry('Human') });
        expect(human.equipment.find(e => e.name === 'Tough Skin')).toMatchObject({ grantedInactive: true, instanceId: skin.instanceId });
        expect(human.equipment.find(e => e.name === 'Tough Skin')?.releasedFromSlot).toBeUndefined();
        const back = recalculateCharacter({ ...human, ancestryId: ancestry('Kashrishi') });
        expect(back.equipment.find(e => e.name === 'Tough Skin')?.grantedInactive).toBeFalsy();
        expect(back.equippedArmor).toBeFalsy();
    });
});

describe('talento salvato con il rawId (migrateFeatIds lo riscrive in slug alla riapertura)', () => {
    const rawFeat = (name: string, level: number): CharacterFeat => ({ featId: feat(name).rawId!, level, source: 'ancestry', slotType: 'ancestry' });

    it('Orc Warmask: dopo migrateFeatIds + ricalcolo è la STESSA voce, con investitura e stato conservati', () => {
        const ch = build('Orc', [rawFeat('Orc Warmask', 1)]);
        expect(ch.feats[0].featId).toBe(feat('Orc Warmask').rawId);
        const mask = ch.equipment.find(e => e.name === 'Orc Warmask')!;
        const worn = recalculateCharacter({ ...ch, equipment: ch.equipment.map(e => (e === mask ? { ...e, invested: true, worn: true } : e)) });
        const reopened = recalculateCharacter(migrateFeatIds(worn));
        expect(reopened.feats[0].featId).toBe(feat('Orc Warmask').id);
        expect(reopened.equipment.filter(e => e.name === 'Orc Warmask')).toHaveLength(1);
        expect(reopened.equipment.find(e => e.name === 'Orc Warmask')).toMatchObject({ instanceId: mask.instanceId, invested: true, worn: true });
    });

    it('un salvataggio già scritto con le chiavi rawId (registro e grantedBy) viene letto e migrato allo slug', () => {
        const ch = build('Orc', [ancestryFeat('Orc Warmask', 1)]);
        const mask = ch.equipment.find(e => e.name === 'Orc Warmask')!;
        const slug = feat('Orc Warmask').id;
        const raw = feat('Orc Warmask').rawId!;
        const old: Character = {
            ...ch,
            feats: [rawFeat('Orc Warmask', 1)],
            grantedItemLedger: Object.fromEntries(Object.entries(ch.grantedItemLedger!).map(([k, v]) => [k.replace(`feat:${slug}`, `feat:${raw}`), v])),
            equipment: ch.equipment.map(e => (e === mask ? { ...e, grantedBy: `feat:${raw}`, invested: true } : e)),
        };
        const reopened = prepareStoredCharacter(old);
        expect(reopened.equipment.filter(e => e.name === 'Orc Warmask')).toHaveLength(1);
        const kept = reopened.equipment.find(e => e.name === 'Orc Warmask')!;
        expect(kept).toMatchObject({ instanceId: mask.instanceId, invested: true, grantedBy: `feat:${slug}` });
        expect(Object.keys(reopened.grantedItemLedger!).every(k => k.startsWith(`feat:${slug}|`))).toBe(true);
    });

    it('venduta prima della riapertura: non ricompare', () => {
        const ch = build('Orc', [rawFeat('Orc Warmask', 1)]);
        const sold = { ...ch, equipment: ch.equipment.filter(e => e.name !== 'Orc Warmask') };
        const reopened = prepareStoredCharacter(sold);
        expect(reopened.equipment.some(e => e.name === 'Orc Warmask')).toBe(false);
    });

    it('Tough Skin indossata: alla riapertura resta indossata (la CA non cambia)', () => {
        const ch = build('Kashrishi', [rawFeat('Tough Skin', 1)]);
        expect(ch.equippedArmor).toBeTruthy();
        const reopened = prepareStoredCharacter(ch);
        expect(reopened.equippedArmor).toBe(ch.equippedArmor);
        expect(reopened.equippedArmorInstanceId).toBe(ch.equippedArmorInstanceId);
        expect(reopened.armorClass.acBonus).toBe(ch.armorClass.acBonus);
        expect(reopened.equipment.filter(e => e.name === 'Tough Skin')).toHaveLength(1);
    });
});

