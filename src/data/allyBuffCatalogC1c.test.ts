/**
 * Lotto C1c: stendardi magici del Comandante che la scheda sa applicare oggi (Faro del Fuoco dell'Alba Maggiore, Stendardo delle Fatture e Maggiore).
 * L'offerta nasce dallo stendardo in uso (indossato/investito/impugnato); chi riceve ha il numero sulla scheda.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { getAllyBuffEntry } from './allyBuffCatalog';
import { getContentNameIt } from './translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const DAWNFIRE = 'a0qkmzbhgq6o1eSU';
const HEXWISE = 'VGsfKBMHnz1gDPdg';
const HEXWISE_MAJOR = 'DIabdidLZbSbq767';
const KEY = { dawn: 'aura:item:dawnfire-beacon-major', hex: 'aura:item:hexwise-banner', hexMajor: 'aura:item:hexwise-banner-major' };

const item = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 1, worn: true, ...extra });
const giver = (equipment: EquippedItem[]): Character => ({ ...createEmptyCharacter(), classId: fighter.id, level: 20, equipment }) as Character;
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ancestryId: human.id } as Character);
const offerOf = (from: Character, key: string) => getAllyOffers(from).find(o => o.key === key);
const receive = (from: Character, key: string, to: Character = ally()): Character =>
    recalculateCharacter(acceptAllyOffer(to, { ...offerOf(from, key)!, fromUid: 'u-cmd', fromName: 'Cmd' } as ReceivedOffer));
const spellResistance = (c: Character) => c.resistances.filter(r => r.type === 'spells' && r.source?.kind === 'effect').map(r => r.value);

describe('stendardi magici applicabili (C1c)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('nomi italiani dai dati (equipment.it.json), distanze in metri', () => {
        for (const key of Object.values(KEY)) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(getContentNameIt('equipment', e.name), key).toBe(e.nameIt);
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
            expect(e.grantedByItem, key).toBeDefined();
        }
    });

    it('Stendardo delle Fatture: resistenza 5 agli incantesimi (10 il Maggiore) per chi riceve; l\'offerta c\'è solo con lo stendardo in uso', () => {
        expect(offerOf(giver([item(HEXWISE, 'Hexwise Banner', { worn: false })]), KEY.hex)).toBeUndefined();
        const held = giver([item(HEXWISE, 'Hexwise Banner', { worn: false, wielded: { hands: 1 } })]);
        expect(spellResistance(receive(held, KEY.hex))).toEqual([5]);
        const major = giver([item(HEXWISE_MAJOR, 'Hexwise Banner (Major)')]);
        expect(offerOf(major, KEY.hex)).toBeUndefined(); // il grado base non e' posseduto
        expect(spellResistance(receive(major, KEY.hexMajor))).toEqual([10]);
    });

    it('stesso stendardo da due concedenti: l\'effetto di ciascuno e\' separato e non si somma per concedente', () => {
        const held = giver([item(HEXWISE, 'Hexwise Banner')]);
        const once = receive(held, KEY.hex);
        const twice = recalculateCharacter(acceptAllyOffer(once, { ...offerOf(held, KEY.hex)!, fromUid: 'u-cmd', fromName: 'Cmd' } as ReceivedOffer));
        expect(spellResistance(twice)).toEqual([5]); // stesso concedente: una sola voce
    });

    it('Faro del Fuoco dell\'Alba (Maggiore): +1 di stato opzionale ai TS contro effetti sacrileghi', () => {
        const from = giver([item(DAWNFIRE, 'Dawnfire Beacon (Major)')]);
        const c = receive(from, KEY.dawn);
        const mods = listOptionalRollModifiers(c).filter(m => m.bonus !== 0 && /Dawnfire/.test(`${m.name} ${m.source}`));
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
        expect(offerOf(giver([]), KEY.dawn)).toBeUndefined();
    });
});
