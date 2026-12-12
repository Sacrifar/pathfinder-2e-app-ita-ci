/**
 * Cuori incantati e talismani applicati (Treasure Vault: un cuore si applica come un talismano; un solo cuore o talismano per oggetto).
 * GM Core, «Talismans»: si attiva solo indossando o impugnando l'oggetto ospite, e il talismano attivato si consuma (`consumeTalisman`).
 * Il cuore va su armatura o arma; il talismano dove dice il suo «Usage» (`TALISMAN_HOSTS`: armatura, scudo, arma di un certo tipo, copricapo, bastone).
 * Il legame è salvato sul cuore o sul talismano (`EquippedItem.affixedTo` = chiave della copia ospite) e riletto ogni volta: un ospite venduto o perso non vale.
 */
import type { Character, EquippedItem } from '../types/character';
import { getArmor, getGear, getShields, getWeapons, type LoadedArmor, type LoadedGear, type LoadedShield, type LoadedWeapon } from '../data/pf2e-loader';
import { getSpellGrantingItem, type AffixHostKind, type AffixRule } from '../data/spellGrantingItems';
import { itemKey, matchesItemKey } from './equipmentInstance';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { activeEquipment } from './grantedItemsActive';

export interface AffixHost {
    key: string;
    /** Nome inglese del catalogo (l'UI lo traduce) */
    name: string;
    entry: EquippedItem;
    kind: AffixHostKind;
    /** Armatura indossata, scudo imbracciato, arma impugnata: solo così il cuore o il talismano si può attivare */
    inUse: boolean;
    /** La chiave dell'altro cuore o talismano già applicato a questo oggetto */
    takenBy?: string;
}

export type AffixStatus = 'not-affixed' | 'host-idle' | 'active';

type AffixCharacter = Pick<Character, 'equipment'> & Partial<Pick<Character, 'equippedArmor' | 'equippedArmorInstanceId' | 'equippedShield' | 'equippedShieldInstanceId'>>;

/** Corazze di metallo: cotte di maglia, piastre e composite; cuoio, stoffa, legno e ossa non lo sono */
const METAL_GROUPS = new Set(['chain', 'plate', 'composite']);

type Candidate =
    | { type: 'armor'; item: LoadedArmor }
    | { type: 'shield'; item: LoadedShield }
    | { type: 'weapon'; item: LoadedWeapon }
    | { type: 'gear'; item: LoadedGear };
type HostTest = (c: Candidate) => boolean;

const heartHost = (rule: AffixRule): HostTest => c => c.type === 'weapon'
    || (c.type === 'armor' && (rule === 'armorOrWeapon' || (rule === 'metalArmorOrWeapon') === METAL_GROUPS.has(c.item.group)));

const armor: HostTest = c => c.type === 'armor';
const shield: HostTest = c => c.type === 'shield';
const weapon = (test: (w: LoadedWeapon) => boolean = () => true): HostTest => c => c.type === 'weapon' && test(c.item);
const gun = (w: LoadedWeapon) => w.group === 'firearm';
const gunOrBow = (w: LoadedWeapon) => w.group === 'firearm' || w.group === 'crossbow';
const any = (...tests: HostTest[]): HostTest => c => tests.some(test => test(c));

/** «Usage» dei talismani nei dati → a quali oggetti dell'inventario si applicano. Un metallo che l'arma non dichiara non si controlla */
const TALISMAN_HOSTS: Record<string, HostTest> = {
    'affixed-to-armor': armor,
    'applied-to-armor': armor,
    'affixed-to-armor-or-travelers-clothing': armor,
    'affixed-to-medium-heavy-metal-armor': c => c.type === 'armor' && (c.item.category === 'medium' || c.item.category === 'heavy') && METAL_GROUPS.has(c.item.group),
    'affixed-to-unarmored-defense-item': c => c.type === 'armor' && c.item.category === 'unarmored',
    'affixed-to-a-shield': shield,
    'affixed-to-a-shield-or-weapon': any(shield, weapon()),
    'affixed-to-armor-shield-or-weapon': any(armor, shield, weapon()),
    'affixed-to-weapon': weapon(),
    'affixed-to-a-metal-weapon': weapon(),
    'affixed-to-melee-weapon': weapon(w => !w.range),
    'affixed-to-a-ranged-weapon': weapon(w => !!w.range),
    'affixed-to-a-thrown-weapon': weapon(w => w.traits.some(t => t.startsWith('thrown'))),
    'affixed-to-a-slashing-weapon': weapon(w => w.damageType === 'slashing'),
    'affixed-to-firearm': weapon(gun),
    'affixed-to-crossbow-or-firearm': weapon(gunOrBow),
    'affixed-to-a-two-handed-firearm-or-crossbow': weapon(w => gunOrBow(w) && w.hands === 2),
    'affixed-to-a-one-handed-firearm-or-hand-crossbow': weapon(w => gunOrBow(w) && w.hands === 1),
    'affixed-to-firearm-with-the-kickback-trait': weapon(w => gun(w) && w.traits.includes('kickback')),
    'affixed-to-firearm-with-a-reload-of-1': weapon(w => gun(w) && w.reload === '1'),
    'affixed-to-headgear': c => c.type === 'gear' && /^worn(headwear|mask|circlet)$/.test(c.item.usage ?? ''),
    'affixed-to-a-magical-staff': c => (c.type === 'weapon' || c.type === 'gear') && c.item.traits.includes('staff'),
    'affixed-to-an-innovation': any(armor, weapon()),
};

/** Pacificatore: si attiva subito dopo aver riposto l'arma a cui è applicato, quindi vale anche con l'arma non impugnata */
const WORKS_STOWED = new Set(['yO0CjTBpv5O9HhTJ']);

interface HostCatalog {
    sources: unknown[];
    byId: Map<string, Candidate>;
    /** I talismani che si applicano → il loro «Usage» */
    talismans: Map<string, string>;
}
let catalog: HostCatalog | undefined;

function hostCatalog(): HostCatalog {
    const sources = [getArmor(), getShields(), getWeapons(), getGear()] as const;
    if (!catalog || catalog.sources.some((s, i) => s !== sources[i])) {
        const [armors, shields, weapons, gear] = sources;
        const byId = new Map<string, Candidate>();
        // le bombe sono consumabili: non ricevono né rune né talismani (GM Core, «Alchemical Bombs»)
        for (const item of weapons) if (item.group !== 'bomb') byId.set(item.id, { type: 'weapon', item });
        for (const item of gear) if (!byId.has(item.id)) byId.set(item.id, { type: 'gear', item });
        for (const item of armors) byId.set(item.id, { type: 'armor', item });
        for (const item of shields) byId.set(item.id, { type: 'shield', item });
        // «Three Bird Pinion» si tiene in mano: è un talismano che non si applica a niente
        const talismans = new Map(gear.filter(g => g.traits.includes('talisman') && g.usage && !g.usage.startsWith('held')).map(g => [g.id, g.usage!]));
        catalog = { sources: [...sources], byId, talismans };
    }
    return catalog;
}

/** Perché l'oggetto si applica a un altro: un cuore incantato (la sua regola), un talismano, o niente */
export function affixRuleOf(itemId: string): AffixRule | 'talisman' | undefined {
    return getSpellGrantingItem(itemId)?.affix ?? (hostCatalog().talismans.has(itemId) ? 'talisman' : undefined);
}

function hostTestOf(itemId: string): HostTest | undefined {
    const rule = affixRuleOf(itemId);
    if (!rule) return undefined;
    if (rule !== 'talisman') return heartHost(rule);
    return TALISMAN_HOSTS[hostCatalog().talismans.get(itemId)!] ?? any(armor, shield, weapon());
}

/** La copia che occupa un oggetto: la prima dell'inventario (due sullo stesso oggetto: vale una sola) */
const occupant = (equipment: EquippedItem[], hostKey: string): EquippedItem | undefined =>
    equipment.find(i => i.affixedTo === hostKey && affixRuleOf(i.id));

/** Gli oggetti dell'inventario a cui questo cuore o talismano si può applicare */
export function getAffixHosts(character: AffixCharacter, spellheart: EquippedItem): AffixHost[] {
    const test = hostTestOf(spellheart.id);
    if (!test) return [];
    const { byId } = hostCatalog();
    const equipment = activeEquipment(character.equipment);
    const worn = getEquippedArmorEntry(character as Character);
    const held = getEquippedShieldEntry(character as Character);
    return equipment.flatMap((entry): AffixHost[] => {
        const candidate = entry.custom ? undefined : byId.get(entry.id);
        if (!candidate || !test(candidate)) return [];
        const key = itemKey(entry);
        const other = occupant(equipment, key);
        const inHand = !!entry.wielded && !entry.containerId;
        const { type, item } = candidate;
        return [{
            key,
            name: item.name,
            entry,
            kind: type === 'weapon' ? (item.range ? 'ranged' : 'melee') : type,
            inUse: type === 'armor' ? !!worn && itemKey(worn) === key
                : type === 'shield' ? !!held && itemKey(held) === key
                    : type === 'weapon' ? inHand
                        : !entry.containerId && !!(entry.worn || entry.wielded || entry.invested),
            ...(other && itemKey(other) !== itemKey(spellheart) ? { takenBy: itemKey(other) } : {}),
        }];
    });
}

/** A cosa è applicato il cuore o il talismano e se si può attivare adesso */
export function getAffix(character: AffixCharacter, spellheart: EquippedItem): { status: AffixStatus; host?: AffixHost } {
    const host = spellheart.affixedTo ? getAffixHosts(character, spellheart).find(h => h.key === spellheart.affixedTo) : undefined;
    if (!host || host.takenBy) return { status: 'not-affixed' };
    return { status: host.inUse || WORKS_STOWED.has(spellheart.id) ? 'active' : 'host-idle', host };
}

/** Il talismano attivato si consuma: uno in meno nella pila, e quello che resta non è applicato. Solo se si può attivare adesso */
export function consumeTalisman(character: Character, talismanKey: string): Character {
    const talisman = character.equipment.find(i => matchesItemKey(i, talismanKey));
    if (!talisman || affixRuleOf(talisman.id) !== 'talisman' || getAffix(character, talisman).status !== 'active') return character;
    const equipment = character.equipment.flatMap(item => {
        if (item !== talisman) return [item];
        const { affixedTo: _used, ...rest } = item;
        const left = (item.quantity ?? 1) - 1;
        return left > 0 ? [{ ...rest, quantity: left }] : [];
    });
    return { ...character, equipment };
}

/** Manca uno degli oggetti che l'incantesimo vuole applicati (`needsAffixed`: Scudetto Artiglio di Drago): la riga non c'è */
export function lacksNeededAffixed(character: AffixCharacter, needsAffixed: readonly string[] | undefined, equipment: Character['equipment'] = character.equipment): boolean {
    return !!needsAffixed?.some(id => !equipment.some(i => i.id === id && getAffix(character, i).status !== 'not-affixed'));
}

/** Applica il cuore o il talismano a un oggetto (staccando l'altro che c'era) o lo stacca (`hostKey` assente) */
export function setSpellheartAffix(character: Character, spellheartKey: string, hostKey: string | undefined): Character {
    const equipment = character.equipment.map(item => {
        if (matchesItemKey(item, spellheartKey)) {
            const { affixedTo: _previous, ...rest } = item;
            return hostKey ? { ...rest, affixedTo: hostKey } : rest;
        }
        if (hostKey && item.affixedTo === hostKey && affixRuleOf(item.id)) {
            const { affixedTo: _moved, ...rest } = item;
            return rest;
        }
        return item;
    });
    return { ...character, equipment };
}
