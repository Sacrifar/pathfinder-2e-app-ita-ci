/**
 * Rune degli oggetti SPECIFICI: Foundry le tiene in `system.runes` (quelle incise) e in `system.specific.runes` (quelle incorporate dell'oggetto).
 * Il loader leggeva solo `system.runes`: gli oggetti con `specific.runes` piu' alte (Rod of Razors +2 greater striking, Nyctessa's Staff +2 greater striking:
 * `system.runes` 0) apparivano senza rune. Censimento sui dati (676 oggetti con `specific.runes`, 23 con `system.runes` diverso): 2 hanno le specifiche
 * PIU' ALTE; negli altri 21 `system.runes` e' gia' quello vero (versioni «Greater/Major»: le specifiche sono quelle del livello base) e non si deve toccare.
 * Delle 2, solo la Rod of Razors dichiara le rune nella descrizione («+2 adamantine greater striking halberd»): le specifiche si leggono SOLO per gli oggetti
 * di un elenco esplicito (`SPECIFIC_RUNES_DECLARED_BY_DESCRIPTION`). Nyctessa's Staff ha 2/2 ma la descrizione non nomina nessuna runa: dato sbagliato di Foundry, resta senza rune.
 * Per gli oggetti dell'elenco si prende il MASSIMO per ogni rune fondamentale e l'unione delle proprieta': mai la somma (niente rune raddoppiate).
 * La flechette della Rod of Razors (Strike concesso dall'oggetto, martial dart, 1d8 nel dato) prende le rune dell'oggetto con le sue `ItemAlteration`
 * (`runes-potency` / `runes-striking` = `@item.system.runes.*`): +2 e greater striking → 3d8 (la descrizione dice «The flechette inflicts 3d8»).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeExistingBonuses, getStrikeLine } from './strikeData';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getABPBonuses } from './pf2e-math';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const armor = (name: string) => getArmor().find(a => a.name === name)!;

describe('il loader legge le rune specifiche (system.specific.runes), prendendo il massimo e mai la somma', () => {
    it('Rod of Razors: system.runes 0, la descrizione dice «+2 adamantine greater striking halberd» (specific +2 / 2) → baseRunes potenza 2, greaterStriking', () => {
        expect(weapon('Rod of Razors').baseRunes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
    });

    it('Nyctessa\'s Staff ha specific.runes 2/2 ma la descrizione non nomina nessuna runa (dato sbagliato di Foundry): resta senza rune', () => {
        expect(weapon("Nyctessa's Staff").baseRunes).toBeUndefined();
    });

    it('nessun oggetto fuori dall\'elenco esplicito prende le rune di system.specific.runes: il loader legge sempre solo system.runes, tranne la Rod of Razors', () => {
        const dir = join(process.cwd(), 'src/data/pf2e/equipment');
        const strikingRank: Record<string, number> = { striking: 1, greaterStriking: 2, majorStriking: 3, mythicStriking: 4 };
        const wrong: string[] = [];
        let checkedWithSpecific = 0;
        for (const file of readdirSync(dir)) {
            if (!file.endsWith('.json')) continue;
            const raw = JSON.parse(readFileSync(join(dir, file), 'utf8')) as { _id: string; name: string; type: string; system: { runes?: { potency?: number; striking?: number }; specific?: { runes?: { potency?: number; striking?: number } } } };
            if (raw.type !== 'weapon' || !raw.system.specific?.runes || raw.name === 'Rod of Razors') continue;
            const own = raw.system.runes ?? {};
            const loaded = getWeapons().find(w => w.id === raw._id);
            if (!loaded) continue;
            checkedWithSpecific++;
            const potency = loaded.baseRunes?.potencyRune ?? 0;
            const striking = loaded.baseRunes?.strikingRune ? strikingRank[loaded.baseRunes.strikingRune] : 0;
            if (potency !== (own.potency || 0) || striking !== (own.striking || 0)) wrong.push(`${raw.name}: ${potency}/${striking} invece di ${own.potency || 0}/${own.striking || 0}`);
        }
        expect(checkedWithSpecific).toBeGreaterThan(100);
        expect(wrong).toEqual([]);
    });

    it('dove system.runes e\' gia\' piu\' alto delle specifiche (Flashblade Greater 2/2 contro 1/1, Blast Lance Greater, Blood Red Bludgeon Greater) non cambia: niente rune ridotte ne\' raddoppiate', () => {
        expect(weapon('Flashblade (Greater)').baseRunes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
        expect(weapon('Flashblade (Major)').baseRunes).toEqual({ potencyRune: 3, strikingRune: 'greaterStriking' });
        expect(weapon('Blast Lance (Greater)').baseRunes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
        expect(weapon('Blood Red Bludgeon (Greater)').baseRunes).toEqual({ potencyRune: 2, strikingRune: 'striking' });
        expect(armor('Plate of Yled (Major)').baseRunes).toEqual({ potencyRune: 2, resilientRune: 1 });
    });

    it('dove le due coincidono (Aerekostes, Alicorn Trigger, Blackaxe) non cambia', () => {
        expect(weapon('Aerekostes').baseRunes).toEqual({ potencyRune: 1, strikingRune: 'striking', propertyRunes: ['shifting'] });
        expect(weapon('Alicorn Trigger').baseRunes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
        expect(weapon('Blackaxe').baseRunes?.potencyRune).toBe(4);
    });

    it('un oggetto senza specific.runes e senza system.runes resta senza rune (Longsword); uno scudo specifico mantiene la sua runa di rinforzo', () => {
        expect(weapon('Longsword').baseRunes).toBeUndefined();
        expect(getShields().find(s => s.name === 'Stifling Shield')?.baseRunes?.reinforcingRune).toBe(3);
    });
});

describe('la flechette della Rod of Razors prende le rune della verga (+2 greater striking: 3d8)', () => {
    const rodEntry = (extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: weapon('Rod of Razors').id, name: 'Rod of Razors', quantity: 1, worn: true, invested: true, wielded: true, ...extra } as unknown as EquippedItem);
    const build = (over: Partial<Character> = {}, entry: EquippedItem = rodEntry()): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
        abilityBaseScores: { str: 14, dex: 14, con: 10, int: 10, wis: 10, cha: 10 }, equipment: [entry], ...over,
    } as unknown as Character);
    const flechetteItem = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === 'granted-rod-of-razors-flechette') as { runes?: { potencyRune?: number; strikingRune?: string } } | undefined;
    const line = (c: Character, id: string) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
        expect(item, id).toBeDefined();
        return getStrikeLine(c, item, { language: 'en', t: k => k });
    };

    it('il Colpo concesso porta le rune dell\'oggetto: potenza 2 e greater striking', () => {
        const c = build();
        expect(strikesOf(c)).toContain('granted-rod-of-razors-flechette');
        expect(flechetteItem(c)?.runes).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
    });

    it('danno 3d8 (greater striking su 1d8) e +2 di bonus di oggetto all\'attacco (potenza), come la verga stessa impugnata con le rune materializzate sulla voce', () => {
        const c = build();
        const flechette = line(c, 'granted-rod-of-razors-flechette');
        expect(flechette.damageText).toMatch(/^3d8/);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === 'granted-rod-of-razors-flechette') as unknown as { weaponData: Parameters<typeof getStrikeExistingBonuses>[1]; runes?: Parameters<typeof getStrikeExistingBonuses>[2] };
        expect(getStrikeExistingBonuses(c, item.weaponData, item.runes).attack.filter(b => b.type === 'item').map(b => b.bonus)).toEqual([2]);
        // la verga come arma (le stesse rune incorporate, materializzate sulla voce): stesso +2 di oggetto e 3 dadi
        // (il ricalcolo materializza le rune incorporate sulla voce: applyBaseRunesToEquipment, nessun withBaseRunes a mano)
        const withRunes = build({}, rodEntry());
        const rodItem = getEquippedStrikeItems(withRunes, getWeapons()).find(i => (i as { id?: string }).id === weapon('Rod of Razors').id) as unknown as { weaponData: Parameters<typeof getStrikeExistingBonuses>[1]; runes?: Parameters<typeof getStrikeExistingBonuses>[2] };
        expect(getStrikeExistingBonuses(withRunes, rodItem.weaponData, rodItem.runes).attack.filter(b => b.type === 'item').map(b => b.bonus)).toEqual([2]);
        expect(line(withRunes, weapon('Rod of Razors').id).damageText).toMatch(/^3d10/);
    });

    it('le rune incise dal giocatore sopra quelle della verga contano per il massimo, mai la somma: +1 incisa e +2 incorporata = +2; +3 incisa = +3', () => {
        expect(flechetteItem(build({}, rodEntry({ runes: { potencyRune: 1 } } as Partial<EquippedItem>)))?.runes?.potencyRune).toBe(2);
        expect(flechetteItem(build({}, rodEntry({ runes: { potencyRune: 3 } } as Partial<EquippedItem>)))?.runes?.potencyRune).toBe(3);
    });

    it('personaggio NON ricalcolato e voce della Rod senza flag baseRunesApplied (salvataggio vecchio): la flechette ha comunque le rune dell\'oggetto, calcolate al volo', () => {
        const entry = rodEntry();
        expect(entry.baseRunesApplied).toBeUndefined();
        const raw = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment: [entry] } as unknown as Character;
        const item = getEquippedStrikeItems(raw, getWeapons()).find(i => (i as { id?: string }).id === 'granted-rod-of-razors-flechette') as { runes?: { potencyRune?: number; strikingRune?: string } } | undefined;
        expect(item?.runes).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
    });

    it('due Rod nell\'inventario: il Colpo prende le rune della copia impugnata/indossata, non della prima in elenco', () => {
        const spare = rodEntry({ worn: false, invested: false, wielded: undefined, instanceId: 'rod-spare', runes: { potencyRune: 1 } } as Partial<EquippedItem>);
        const inUse = rodEntry({ instanceId: 'rod-in-use', runes: { potencyRune: 3 } } as Partial<EquippedItem>);
        const raw = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment: [spare, inUse] } as unknown as Character;
        const item = getEquippedStrikeItems(raw, getWeapons()).find(i => (i as { id?: string }).id === 'granted-rod-of-razors-flechette') as { runes?: { potencyRune?: number } } | undefined;
        // la copia in uso ha +3 inciso (massimo con il +2 incorporato); la prima, riposta, avrebbe dato +2
        expect(item?.runes?.potencyRune).toBe(3);
    });

    it('un\'altra arma concessa (Venom Glands, senza rune proprie) non riceve rune; la verga con il Colpo spento (non indossata) non da\' il Colpo', () => {
        const venom = build({}, { id: 'oYFeq5nbGKx7VfuF', name: 'Venom Glands', quantity: 1, worn: true, invested: true } as unknown as EquippedItem);
        const item = getEquippedStrikeItems(venom, getWeapons()).find(i => (i as { id?: string }).id?.includes('venom-glands')) as { runes?: unknown } | undefined;
        expect(item?.runes).toBeUndefined();
        expect(strikesOf(build({}, rodEntry({ worn: false, invested: false, wielded: undefined })))).not.toContain('granted-rod-of-razors-flechette');
    });

    it('con i Bonus Automatici di Progressione il bonus di potenza e\' quello del livello, non quello della runa (niente +2 in piu\')', () => {
        const c = build({ variantRules: { ...createEmptyCharacter().variantRules, automaticBonusProgression: true } });
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === 'granted-rod-of-razors-flechette') as unknown as { weaponData: Parameters<typeof getStrikeExistingBonuses>[1]; runes?: Parameters<typeof getStrikeExistingBonuses>[2] };
        const attack = getStrikeExistingBonuses(c, item.weaponData, item.runes).attack.filter(b => b.type === 'item');
        // livello 5: ABP da' +1 di potenza (una sola voce di oggetto), anche se la runa dice +2
        expect(attack).toHaveLength(1);
        expect(attack[0].bonus).toBe(1);
        // e i dadi: quelli del livello (striking di ABP), non i 3 della greater striking incorporata
        const abp = getABPBonuses(5);
        expect(line(c, 'granted-rod-of-razors-flechette').damageText).toMatch(new RegExp(`^${1 + abp.striking}d8`));
    });
});

const strikesOf = (c: Character): string[] => getRuleGrantedStrikes(c).map(s => s.id);
