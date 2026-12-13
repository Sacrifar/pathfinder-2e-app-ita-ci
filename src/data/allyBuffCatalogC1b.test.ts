/**
 * Lotto C1b: aure di talento e di oggetto che prima non avevano offerta agli alleati.
 * Ogni voce: il concedente la offre dal possesso (talento al livello giusto, oggetto in uso) -> `acceptAllyOffer` -> `recalculateCharacter` -> numero atteso.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getArmor } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from './allyBuffCatalog';
import { effectNameIt } from './effectLibrary';
import { getContentNameIt } from './translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBuffBonus } from '../utils/conditionModifiers';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyOffer, reconcileAllyEffects } from '../utils/allyEffects';
import { getAllyOffers, toggleSuspendedAura } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { validateOffer } from '../services/allyOffersValidation';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;

const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
/** Un concedente (non ricalcolato: i valori scritti a mano restano quelli del test) */
const giver = (level: number, extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), classId: fighter.id, level, ...extra }) as Character;
const ally = (level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: human.id } as Character);
const worn = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 0, worn: true, ...extra });
const offerOf = (from: Character, key: string) => getAllyOffers(from).find(o => o.key === key);
const receive = (from: Character, key: string, to: Character = ally()): Character => {
    const published = offerOf(from, key);
    if (!published) throw new Error(`offerta ${key} assente`);
    return recalculateCharacter(acceptAllyOffer(to, { ...published, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
};
const effectBuff = (c: Character, selector: string) => c.buffs.find(b => b.selector === selector && b.source?.startsWith('effect:'));
const resistance = (c: Character, type: string) => c.resistances.filter(r => r.type === type && r.source?.kind === 'effect').map(r => r.value);
const optional = (c: Character, re: RegExp) => listOptionalRollModifiers(c).filter(m => m.bonus !== 0 && re.test(`${m.name} ${m.source}`));

const KEYS = [
    'aura:monk:enlightened-presence', 'aura:overwatch:overwatch-field', 'aura:ascended-celestial:nimbus',
    'aura:druid:primal-aegis', 'aura:guardian:area-armor', 'aura:item:forge-warden', 'aura:item:shield-of-the-unified-legion',
    'aura:item:shadowpiercer', 'aura:item:standard-of-the-primeval-howl', 'aura:item:the-hollow-star',
];
const FORGE_WARDEN = 'NoTUhKkiTY5BQU5T';
const LEGION = 'PlYr5AhYwHIztMw2';
const SHADOWPIERCER = 'ehvsr3D5tgdyUF4E';
const PRIMEVAL_HOWL = 'isWSWeuJR2cYVdfi';
const HOLLOW_STAR = 'MPwrN4KBPycME0tl';

describe('catalogo C1b: forma delle voci', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('undici aure con regole valide, nomi italiani dalle traduzioni, distanze in metri, un solo modo di possesso', () => {
        for (const key of KEYS) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(e.category, key).toBe('aura');
            expect(e.source.type, key).toBe('rules');
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
            expect(getContentNameIt('feat', e.name) ?? getContentNameIt('equipment', e.name) ?? effectNameIt({ name: e.name, category: 'feat' }), key).toBe(e.nameIt);
            expect([e.grantedBy, e.grantedByJunction, e.grantedByItem, e.grantedByHeritage, e.grantedByFeature].filter(Boolean), key).toHaveLength(1);
        }
    });
});

describe('aure di talento: offerta per possesso e numeri sulla scheda dell\'alleato', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Presenza Illuminata (Monaco 16): +2 di stato a Volontà contro mentale, opzionale; sopra livello nessuna offerta', () => {
        const from = giver(16, { feats: [feat('enlightened-presence', 16)] });
        const c = receive(from, 'aura:monk:enlightened-presence');
        const mods = optional(c, /Enlightened Presence/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
        expect(offerOf(giver(15, { feats: [feat('enlightened-presence', 16)] }), 'aura:monk:enlightened-presence')).toBeUndefined();
    });

    it('Dedizione dell\'Osservatore: +2 di circostanza all\'iniziativa solo se tirata con Percezione (slug e _id), mai un bonus fisso', () => {
        for (const featId of ['overwatch-dedication', 't03Tc5I4B8RHsyqs']) {
            const c = receive(giver(2, { feats: [feat(featId, 2)] }), 'aura:overwatch:overwatch-field');
            // niente bonus fisso all'iniziativa (Furtivita' o altre abilita' non lo ricevono)
            expect(getBuffBonus(c.buffs, 'initiative'), featId).toBe(0);
            const mods = listOptionalRollModifiers(c).filter(m => m.bonus === 2 && /Overwatch/.test(`${m.name} ${m.source}`));
            expect(mods, featId).toHaveLength(1);
            expect(mods[0].selectors, featId).toEqual(['initiative-perception']);
            expect(mods[0].bonusType, featId).toBe('circumstance');
        }
    });

    it('Dedizione del Celeste Asceso: +1 di stato ai TS contro paura, opzionale', () => {
        const mods = optional(receive(giver(12, { feats: [feat('ascended-celestial-dedication', 12)] }), 'aura:ascended-celestial:nimbus'), /Ascended Celestial/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
    });

    it('Convinzione Immortale NON viene offerta ai PG alleati: vale per i non morti sotto controllo del concedente', () => {
        expect(getAllyBuffEntry('aura:shared:undying-conviction')).toBeUndefined();
        expect(getAllyOffers(giver(4, { feats: [feat('undying-conviction', 4)] }))).toEqual([]);
    });

    it('Egida Primordiale: resistenza a sei tipi pari al modificatore di Saggezza del druido (grado pubblicato = modificatore), segue il modificatore', () => {
        const at = (wis: number) => giver(18, { feats: [feat('primal-aegis', 18)], abilityScores: { ...createEmptyCharacter().abilityScores, wis } });
        expect(offerOf(at(18), 'aura:druid:primal-aegis')).toEqual({ key: 'aura:druid:primal-aegis', kind: 'aura', rank: 4 });
        expect(offerOf(at(10), 'aura:druid:primal-aegis')).toBeUndefined(); // modificatore 0: niente da offrire
        const c = receive(at(18), 'aura:druid:primal-aegis');
        for (const type of ['acid', 'cold', 'electricity', 'fire', 'vitality', 'void']) expect(resistance(c, type), type).toEqual([4]);
        // il druido sale a Saggezza 20 (+5): l'alleato passa a 5 senza riaccettare
        const up = recalculateCharacter(reconcileAllyEffects(c, { 'u-giver': getAllyOffers(at(20)).map(o => ({ key: o.key, rank: o.rank })) }, ['u-giver']));
        expect(resistance(up, 'fire')).toEqual([5]);
        expect(validateOffer(offerOf(at(18), 'aura:druid:primal-aegis')!)).toBeDefined();
    });

    it('Armatura d\'Area: +1 di circostanza al Riflessi contro effetti ad area, +2 se il Guardiano è maestro nell\'armatura; senza armatura media o pesante nessuna offerta', () => {
        const medium = getArmor().find(a => a.category === 'medium')!;
        const light = getArmor().find(a => a.category === 'light')!;
        const from = (proficiency: 'expert' | 'master', armorId: string) =>
            giver(4, { feats: [feat('area-armor', 4)], equippedArmor: armorId, armorProficiencies: [{ category: 'medium', proficiency }, { category: 'light', proficiency }] });
        expect(offerOf(from('expert', medium.id), 'aura:guardian:area-armor')).toEqual({ key: 'aura:guardian:area-armor', kind: 'aura', rank: 1 });
        expect(offerOf(from('master', medium.id), 'aura:guardian:area-armor')).toEqual({ key: 'aura:guardian:area-armor', kind: 'aura', rank: 2 });
        expect(offerOf(from('master', light.id), 'aura:guardian:area-armor')).toBeUndefined();
        expect(offerOf(giver(4, { feats: [feat('area-armor', 4)] }), 'aura:guardian:area-armor')).toBeUndefined();
        const one = optional(receive(from('expert', medium.id), 'aura:guardian:area-armor'), /Area Armor/);
        const two = optional(receive(from('master', medium.id), 'aura:guardian:area-armor'), /Area Armor/);
        expect([one[0].bonus, two[0].bonus]).toEqual([1, 2]);
        expect(one[0].bonusType).toBe('circumstance');
    });

    it('«Sospendi aura» toglie anche queste offerte', () => {
        const from = giver(16, { feats: [feat('enlightened-presence', 16)] });
        expect(getAllyOffers(toggleSuspendedAura(from, 'aura:monk:enlightened-presence'))).toEqual([]);
    });
});

describe('aure di oggetto: offerta solo con l\'oggetto in uso', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Guardiano della Forgia: resistenza al fuoco 5 solo con lo scudo equipaggiato E alzato', () => {
        const key = 'aura:item:forge-warden';
        const base = giver(10, { equipment: [worn(FORGE_WARDEN, 'Forge Warden', { worn: false })], equippedShield: FORGE_WARDEN });
        expect(offerOf(base, key)).toBeUndefined();
        const raised = { ...base, shieldState: { currentHp: 40, raised: true } };
        expect(offerOf(raised, key)).toEqual({ key, kind: 'aura' });
        expect(resistance(receive(raised, key), 'fire')).toEqual([5]);
        expect(offerOf({ ...raised, equippedShield: '' }, key)).toBeUndefined();
        // Rotto (Soglia di Rottura 20): lo scudo non dà niente
        expect(offerOf({ ...base, shieldState: { currentHp: 20, raised: true } }, key)).toBeUndefined();
    });

    it('Scudo della Legione Unificata: +2 di circostanza alla CA con lo scudo alzato', () => {
        const key = 'aura:item:shield-of-the-unified-legion';
        const from = giver(20, { equipment: [worn(LEGION, 'Shield of the Unified Legion', { worn: false })], equippedShield: LEGION, shieldState: { currentHp: 64, raised: false } });
        expect(offerOf(from, key)).toBeUndefined();
        const raised = { ...from, shieldState: { currentHp: 64, raised: true } };
        const start = ally();
        const c = receive(raised, key, start);
        expect(effectBuff(c, 'ac')).toMatchObject({ type: 'circumstance', bonus: 2 });
        expect([getBuffBonus(start.buffs, 'ac'), getBuffBonus(c.buffs, 'ac')]).toEqual([0, 2]);
    });

    it('Perforaombre (arma impugnata): +2 di stato ai TS contro oscurità e ombra, opzionale', () => {
        const key = 'aura:item:shadowpiercer';
        expect(offerOf(giver(23, { equipment: [worn(SHADOWPIERCER, 'Shadowpiercer', { worn: false })] }), key)).toBeUndefined();
        // un'arma solo indossata/investita (non impugnata) non offre nulla: vale solo impugnata
        expect(offerOf(giver(23, { equipment: [worn(SHADOWPIERCER, 'Shadowpiercer', { worn: true, invested: true })] }), key)).toBeUndefined();
        const from = giver(23, { equipment: [worn(SHADOWPIERCER, 'Shadowpiercer', { worn: false, wielded: { hands: 1 } })] });
        const mods = optional(receive(from, key), /Shadowpiercer/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
    });

    it('Stendardo dell\'Ululato Primevo: +1 di oggetto all\'iniziativa; La Stella Cava: +1 di oggetto a Occultismo', () => {
        const flag = giver(10, { equipment: [worn(PRIMEVAL_HOWL, 'Standard of the Primeval Howl')] });
        expect(getBuffBonus(receive(flag, 'aura:item:standard-of-the-primeval-howl').buffs, 'initiative')).toBe(1);
        const star = giver(9, { equipment: [worn(HOLLOW_STAR, 'The Hollow Star')] });
        expect(effectBuff(receive(star, 'aura:item:the-hollow-star'), 'skill-occultism')).toMatchObject({ type: 'item', bonus: 1 });
        // oggetto nell'inventario ma non in uso: nessuna offerta
        expect(offerOf(giver(9, { equipment: [worn(HOLLOW_STAR, 'The Hollow Star', { worn: false })] }), 'aura:item:the-hollow-star')).toBeUndefined();
    });

    it('un oggetto concesso e disattivato (grantedInactive) non offre nulla', () => {
        const from = giver(9, { equipment: [worn(HOLLOW_STAR, 'The Hollow Star', { grantedInactive: true })] });
        expect(offerOf(from, 'aura:item:the-hollow-star')).toBeUndefined();
    });
});

describe('catalogo: nessuna voce fuori dall\'elenco atteso', () => {
    it('le voci con grantedByItem sono esattamente le cinque aure di oggetto', () => {
        // (+ i tre stendardi magici del lotto C1c, provati in allyBuffCatalogC1c.test.ts)
        // (+ i sei stendardi di danno sul critico, Ardente e del Furfante: allyBuffCatalogC1cStrikeBanners.test.ts)
        // (+ Demon's Knot del lotto C2, provato in allyBuffCatalogC2.test.ts)
        const C1C = ['aura:item:demons-knot', 'aura:item:dawnfire-beacon-major', 'aura:item:hexwise-banner', 'aura:item:hexwise-banner-major',
            ...['blazing-banner', 'blazing-banner-greater', 'blazing-banner-major', 'knaves-standard', 'knaves-standard-greater', 'knaves-standard-major', 'banner-of-the-restful', 'banner-of-the-restful-greater', 'banner-of-the-restful-major'].map(s => `aura:item:${s}`)];
        expect(ALLY_BUFF_CATALOG.filter(e => e.grantedByItem && !C1C.includes(e.key)).map(e => e.key)).toEqual(KEYS.filter(k => k.startsWith('aura:item:')));
    });
});
