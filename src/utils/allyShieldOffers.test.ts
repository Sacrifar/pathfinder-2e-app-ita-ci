/**
 * Shield bonuses given to an ally: offers of the session (never library entries: the owner is not their own ally).
 * Each one: the giver publishes it -> `acceptAllyOffer` -> `recalculateCharacter` -> the number on the ally's sheet.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getShields, getSpells } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getAllyBuffEntry } from '../data/allyBuffCatalog';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers } from './situationalEffects';
import { acceptAllyOffer, reconcileAllyEffects } from './allyEffects';
import { addManualAllyOffer, getAllyOffers, type ReceivedOffer } from './allyOffers';
import { validateOffer } from '../services/allyOffersValidation';
import { getAC } from './sheetStats';
import { describeActiveEffect } from './effectDescribe';
import { getBuffBonus } from './conditionModifiers';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { buildMyAllyOffersView } from '../components/desktop/MyAllyOffersSection';
import { formatRollAtom } from './rollAtomLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fixture = (file: string) => JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', `${file}.json`), 'utf8')) as Character;
const receiverFixture = fixture('SC2-guerriero-alleato-scudo-L5');
const guardianFixture = fixture('SC4-guardiano-difesa-tappeto-L14');
const commanderFixture = fixture('SC5-comandante-recupero-schermato-L4');
const championFixture = fixture('SC6-campione-sicurezza-L8');
const thaumaturgeFixture = fixture('SC7-taumaturgo-scudo-paragone-L17');

const BLANKET = 'ability:guardian:blanket-defense';
const ARROWS = 'ability:guardian:shield-from-arrows';
const RECOVERY = 'ability:commander:shielded-recovery';
const SPIRITS = 'spell:shields-of-the-spirit';
const SECURITY = 'ability:champion:security';
const GREATER = 'ability:champion:greater-security';
const PARAGON = 'aura:thaumaturge:shield-paragon';

beforeAll(async () => { await loadContentTranslations(); });

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
const shieldId = (name: string) => getShields().find(s => s.name === name)!.id;

/** A giver holding a shield (a Steel Shield, +2, unless told otherwise) */
const giver = (cls: string, level: number, extra: Partial<Character> = {}, { shield = 'Steel Shield', raised = true, currentHp = 20 } = {}): Character => ({
    ...createEmptyCharacter(), classId: classId(cls), level,
    equipment: [{ id: shieldId(shield), name: shield, bulk: 1, instanceId: 's1' }] as Character['equipment'],
    equippedShield: shieldId(shield), equippedShieldInstanceId: 's1', shieldState: { currentHp, raised }, ...extra,
}) as Character;

const guardian = (level = 14, shield?: Parameters<typeof giver>[3]) => giver('Guardian', level, { feats: [feat('blanket-defense', 14), feat('wzJnJI6d2PaoTZIZ', 8)] }, shield);
const commander = (shield?: Parameters<typeof giver>[3]) => giver('Commander', 4, { feats: [feat('shielded-recovery', 4)] }, { raised: false, ...shield });
const champion = (shield?: Parameters<typeof giver>[3]) => {
    const spell = getSpells().find(s => s.name === 'Shields of the Spirit')!.id;
    return giver('Champion', 8, { feats: [feat('security', 4), feat('greater-security', 8)], spellcasting: { devotionFocusSpells: [spell] } as Character['spellcasting'] }, shield);
};
const thaumaturge = (level = 17, shield?: Parameters<typeof giver>[3]) => giver('Thaumaturge', level, {
    thaumaturgeImplements: { implements: ['shield', 'amulet', 'mirror'], adeptImplements: ['shield', 'amulet'], paragonImplement: 'shield' },
}, shield);

const offerOf = (from: Character, key: string) => getAllyOffers(from).find(o => o.key === key);
const offering = (from: Character, key: string) => addManualAllyOffer(from, { key });
const ally = (patch: Partial<Character> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: classId('Fighter'), level: 8, ...patch } as Character);
const receive = (from: Character, key: string, to: Character = ally()): Character => {
    const published = offerOf(from, key);
    if (!published) throw new Error(`offer ${key} missing`);
    const valid = validateOffer(published);
    expect(valid).toEqual(published);
    return recalculateCharacter(acceptAllyOffer(to, { ...valid!, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
};
const ac = (c: Character) => getAC(c, { ac: 0 } as never);
const gain = (c: Character) => ac(c) - ac(ally());
const ticks = (c: Character, selector: string) => listOptionalRollModifiers(c).filter(m => m.selectors.includes(selector) && m.bonus !== 0);

describe('Blanket Defense: «each ally that ends their turn adjacent to you gains the benefits of your raised shield»', () => {
    it('the ally gets the circumstance bonus of the giver\'s shield: +2 Steel, +1 Buckler', () => {
        expect(gain(receive(offering(guardian(), BLANKET), BLANKET))).toBe(2);
        expect(gain(receive(offering(guardian(14, { shield: 'Buckler' }), BLANKET), BLANKET))).toBe(1);
    });

    it('Cenotaph offre il bonus di scudo anche senza azione manuale e lo ritira alla rottura', () => {
        const pg = guardian(20, { raised: false });
        const active = createActiveEffect(getEffectByName('Cenotaph Stance')!, 'cenotaph');
        const g = offering(recalculateCharacter({ ...pg, activeEffects: [active] }), BLANKET);
        expect(gain(receive(g, BLANKET))).toBe(2);
        const broken = recalculateCharacter({ ...g, shieldState: { currentHp: 10, raised: false } });
        expect(offerOf(broken, BLANKET)).toBeUndefined();
        expect(broken.activeEffects).toContainEqual(active);
    });

    it('circumstance: nothing more for an ally whose own shield is already raised', () => {
        const own = ally({ equippedShield: shieldId('Steel Shield'), shieldState: { currentHp: 20, raised: true } });
        expect(ac(receive(offering(guardian(), BLANKET), BLANKET, own))).toBe(ac(own));
    });

    it('not offered by itself, nor with the shield lowered or broken, nor below level 14', () => {
        expect(offerOf(guardian(), BLANKET)).toBeUndefined();
        for (const g of [guardian(14, { raised: false }), guardian(14, { currentHp: 10 }), guardian(13)]) {
            expect(buildMyAllyOffersView(g).offerable.map(o => o.entry.key)).not.toContain(BLANKET);
        }
        expect(buildMyAllyOffersView(guardian()).offerable.map(o => o.entry.key)).toContain(BLANKET);
    });

    it('«until you no longer have your shield raised»: lowering it withdraws the offer and the ally loses the bonus', () => {
        const g = offering(guardian(), BLANKET);
        const got = receive(g, BLANKET);
        const lowered = { ...g, shieldState: { currentHp: 20, raised: false } };
        const after = recalculateCharacter(reconcileAllyEffects(got, { 'u-giver': getAllyOffers(lowered) }, ['u-giver']));
        expect(gain(after)).toBe(0);
    });
});

describe('the giver\'s turn and shield: «until the start of your next turn or until you no longer have your shield raised»', () => {
    const after = (from: Character, key: string, turn: (c: Character) => Character) => {
        const got = receive(from, key);
        const next = turn(from);
        return recalculateCharacter(reconcileAllyEffects(got, { 'u-giver': getAllyOffers(next) }, ['u-giver']));
    };

    it('the end of the giver\'s own turn does not take the bonus away: the enemies act after it', () => {
        expect(gain(after(offering(guardian(), BLANKET), BLANKET, tickTurnEffects))).toBe(2);
        expect(gain(after(offering(commander(), RECOVERY), RECOVERY, tickTurnEffects))).toBe(1);
        expect(gain(after(offering(champion(), SPIRITS), SPIRITS, tickTurnEffects))).toBe(1);
    });

    it('the start of the giver\'s next turn removes it', () => {
        const nextTurn = (c: Character) => applyTurnStartEffects(tickTurnEffects(c));
        expect(gain(after(offering(guardian(), BLANKET), BLANKET, nextTurn))).toBe(0);
        expect(gain(after(offering(commander(), RECOVERY), RECOVERY, nextTurn))).toBe(0);
        expect(gain(after(offering(champion(), SPIRITS), SPIRITS, nextTurn))).toBe(0);
        expect(gain(after(offering(champion({ raised: false }), SECURITY), SECURITY, nextTurn))).toBe(1);
    });

    it('lowering the shield drops the stored offer: raising it again does not bring it back', () => {
        const g = offering(offering(guardian(), BLANKET), ARROWS);
        const lowered = recalculateCharacter({ ...g, shieldState: { currentHp: 20, raised: false } });
        expect(lowered.manualAllyOffers).toBeUndefined();
        const raised = recalculateCharacter({ ...lowered, shieldState: { currentHp: 20, raised: true } });
        expect(getAllyOffers(raised)).toEqual([]);
    });

    it('the number follows the sheet: a tower shield taking cover gives +4', () => {
        const g = guardian(14, { shield: 'Tower Shield' });
        expect(gain(receive(offering(g, BLANKET), BLANKET))).toBe(2);
        expect(gain(receive(offering({ ...g, activeToggles: ['take-cover'] }, BLANKET), BLANKET))).toBe(4);
    });
});

describe('the numbers of the QA recipes (docs/report/fix-scudi-effetti.md)', () => {
    const sheet = (json: unknown, raised = true) => {
        const c = json as Character;
        return recalculateCharacter({ ...c, shieldState: { ...c.shieldState!, raised } });
    };

    const SPIRIT_NOTE = itDict['effects.note.shieldsOfTheSpirit' as keyof typeof itDict];

    it('what the card of each offer says to the receiver', () => {
        const card = (from: Character, key: string) => {
            const got = receive(offering(from, key), key, sheet(receiverFixture, false));
            return describeActiveEffect(got, got.activeEffects![0], k => (itDict as Record<string, string>)[k] ?? k, 'it');
        };
        // La riga «a mano» del Parare con lo Scudo concesso (noteKeys) sta sulle carte che lo danno
        const BLOCK_NOTE = (itDict as Record<string, string>)['effects.note.allyShieldBlock'];
        expect({
            blanket: card(sheet(guardianFixture), BLANKET),
            arrows: card(sheet(guardianFixture), ARROWS),
            recovery: card(sheet(commanderFixture, false), RECOVERY),
            spirits: card(sheet(championFixture), SPIRITS),
            security: card(sheet(championFixture, false), SECURITY),
            greater: card(sheet(championFixture), GREATER),
            paragon: card(sheet(thaumaturgeFixture), PARAGON),
        }).toEqual({
            blanket: ['+2 Circostanza Classe armatura (CA)', BLOCK_NOTE],
            arrows: ['+4 Circostanza Classe armatura (CA) (situazionale)'],
            recovery: ['+1 Circostanza Classe armatura (CA)', '+1 Circostanza Tiro riflessi'],
            spirits: ['+1 Status Classe armatura (CA)', SPIRIT_NOTE],
            security: ['+1 Status Classe armatura (CA)', SPIRIT_NOTE],
            greater: ['+2 Circostanza Classe armatura (CA)', BLOCK_NOTE],
            paragon: ['+2 Circostanza Classe armatura (CA)', '+2 Status Tutti i tiri salvezza (situazionale)', BLOCK_NOTE],
        });
    });

    it('receiver SC2, givers SC4-SC7', () => {
        const to = sheet(receiverFixture, false);
        const after = (from: Character, ...keys: string[]) => ac(keys.reduce((c, key) => receive(keys.reduce(offering, from), key, c), to));
        expect({
            alone: ac(to),
            ownShield: ac(sheet(receiverFixture)),
            blanket: after(sheet(guardianFixture), BLANKET),
            recovery: after(sheet(commanderFixture, false), RECOVERY),
            spirits: after(sheet(championFixture), SPIRITS),
            security: after(sheet(championFixture, false), SECURITY),
            greater: after(sheet(championFixture), SECURITY, GREATER),
            paragon: ac(receive(sheet(thaumaturgeFixture), PARAGON, to)),
        }).toEqual({ alone: 20, ownShield: 22, blanket: 22, recovery: 21, spirits: 21, security: 21, greater: 23, paragon: 22 });
    });
});

describe('Shield from Arrows: «+4 circumstance bonus to AC against the triggering attack»', () => {
    it('never always on: a tick of the AC with its own label', () => {
        const got = receive(offering(guardian(), ARROWS), ARROWS);
        expect(gain(got)).toBe(0);
        expect(ticks(got, 'ac')).toMatchObject([{ bonus: 4, bonusType: 'circumstance', conditions: ['shield-from-arrows-attack'] }]);
        expect(formatRollAtom('shield-from-arrows-attack', { t: k => (itDict as Record<string, string>)[k] ?? k, language: 'it' }))
            .toBe('Contro l\'attacco a distanza che ha innescato la reazione');
        expect(enDict['situational.situation.shield-from-arrows-attack' as keyof typeof enDict]).toBeTruthy();
    });

    it('needs the raised shield', () => {
        expect(offering(guardian(14, { raised: false }), ARROWS).manualAllyOffers).toBeUndefined();
    });
});

describe('Shielded Recovery: «+1 circumstance bonus to AC and Reflex saves»', () => {
    it('AC and Reflex, with the shield only held', () => {
        const got = receive(offering(commander(), RECOVERY), RECOVERY);
        expect(gain(got)).toBe(1);
        expect(getBuffBonus(got.buffs, 'reflex') - getBuffBonus(ally().buffs, 'reflex')).toBe(1);
        expect(getBuffBonus(got.buffs, 'will') - getBuffBonus(ally().buffs, 'will')).toBe(0);
    });

    it('not with a broken shield or none', () => {
        expect(offering(commander({ currentHp: 10 }), RECOVERY).manualAllyOffers).toBeUndefined();
        expect(offering({ ...commander(), equippedShield: undefined }, RECOVERY).manualAllyOffers).toBeUndefined();
    });

    // «When you use Battle Medicine on an ally while wielding a shield»: lo scudo conta all'uso, non per la durata
    it('the shield is needed only when you use it: put away or broken afterwards, the bonus lasts to your next turn', () => {
        const g = offering(commander(), RECOVERY);
        for (const after of [
            recalculateCharacter({ ...g, equippedShield: undefined, equippedShieldInstanceId: undefined }),
            recalculateCharacter({ ...g, shieldState: { currentHp: 10, raised: false } }),
        ]) {
            expect(offerOf(after, RECOVERY)).toMatchObject({ rounds: 1 });
            expect(gain(receive(after, RECOVERY))).toBe(1);
            expect(offerOf(applyTurnStartEffects(after), RECOVERY)).toBeUndefined();
        }
    });
});

describe('Shields of the Spirit and the companion shield', () => {
    it('the spell: +1 status to AC for the allies, shield raised, with the damage to the attacker as a note', () => {
        const got = receive(offering(champion(), SPIRITS), SPIRITS);
        expect(gain(got)).toBe(1);
        expect(offering(champion({ raised: false }), SPIRITS).manualAllyOffers).toBeUndefined();
        expect(getAllyBuffEntry(SPIRITS)!.noteKeys).toEqual(['effects.note.shieldsOfTheSpirit']);
        for (const dict of [itDict, enDict]) expect((dict as Record<string, string>)['effects.note.shieldsOfTheSpirit']).toContain('1d4');
    });

    it('Security: one ally, 10 rounds, «even if your shield isn\'t raised»; status bonuses do not stack', () => {
        const g = offering(champion({ raised: false }), SECURITY);
        expect(offerOf(g, SECURITY)).toMatchObject({ rounds: 10 });
        expect(gain(receive(g, SECURITY))).toBe(1);
        const both = offering(offering(champion(), SPIRITS), SECURITY);
        expect(gain(receive(both, SECURITY, receive(both, SPIRITS)))).toBe(1);
    });

    it('Greater Security: «if your shield is raised, the ally … gets the same bonus to AC your shield grants»', () => {
        const g = offering(offering(champion(), SECURITY), GREATER);
        expect(gain(receive(g, GREATER, receive(g, SECURITY)))).toBe(3);
        expect(offerOf({ ...g, shieldState: { currentHp: 20, raised: false } }, GREATER)).toBeUndefined();
    });

    it('Greater Security is a 1-minute effect that applies «if your shield is raised»: it pauses and comes back', () => {
        const g = offering(champion(), GREATER);
        const lowered = recalculateCharacter({ ...g, shieldState: { currentHp: 20, raised: false } });
        expect(getAllyOffers(lowered)).toEqual([]);
        const raised = recalculateCharacter({ ...lowered, shieldState: { currentHp: 20, raised: true } });
        expect(offerOf(raised, GREATER)).toMatchObject({ rank: 2, rounds: 10 });
    });
});

describe('Paragon Benefit (Shield): the shield\'s bonuses to allies within 15 feet', () => {
    it('offered by itself while the shield is raised: AC bonus, and the save bonus as a tick against magic', () => {
        const got = receive(thaumaturge(), PARAGON);
        expect(gain(got)).toBe(2);
        expect(ticks(got, 'all-saves')).toMatchObject([{ bonus: 2, bonusType: 'status', conditions: ['defend-against-magic'] }]);
    });

    it('a Thaumaturge as the second class of Dual Class too; a class no longer Thaumaturge does not', () => {
        const dual = { ...thaumaturge(), classId: classId('Fighter'), secondaryClassId: classId('Thaumaturge'), variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } as Character;
        expect(offerOf(dual, PARAGON)).toMatchObject({ rank: 2 });
        expect(offerOf({ ...thaumaturge(), classId: classId('Fighter') }, PARAGON)).toBeUndefined();
    });

    // The broken shield implement can still be raised, with one less to AC (class feature Shield): before the difetti 4g1 fix it gave nothing
    it('with the shield implement broken: the reduced bonus; not with the shield lowered, nor below level 17, nor with another paragon implement', () => {
        expect(offerOf(thaumaturge(17, { currentHp: 10 }), PARAGON)).toMatchObject({ rank: 1 });
        expect(offerOf(thaumaturge(17, { currentHp: 10, raised: false }), PARAGON)).toBeUndefined();
        expect(offerOf(thaumaturge(17, { raised: false }), PARAGON)).toBeUndefined();
        expect(offerOf(thaumaturge(16), PARAGON)).toBeUndefined();
        expect(offerOf({ ...thaumaturge(), thaumaturgeImplements: { implements: ['shield', 'amulet'], adeptImplements: ['shield', 'amulet'], paragonImplement: 'amulet' } }, PARAGON)).toBeUndefined();
    });
});
