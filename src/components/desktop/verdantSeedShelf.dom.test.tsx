// @vitest-environment happy-dom
/**
 * Difetti 4g1, punto 5: scendendo sotto il livello di Arma Verdeggiante (o spegnendo l'Archetipo Libero da cui viene) l'arma-seme spariva
 * con le sue rune e le sue personalizzazioni, e risalendo tornava spoglia. Ora la voce resta da parte e torna com'era; finche' il talento
 * non vale non compare nei Colpi, nell'Equipaggiamento, nella vendita, nell'ordine da telefono, nella stampa e nell'Ingombro.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { classes } from '../../data';
import { getShields, getWeapons } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { VERDANT_WEAPON_INSTANCE } from '../../utils/druidGaps';
import { getHandsFreeCounts } from '../../utils/handsFree';
import { getBulkStatus } from '../../utils/encumbrance';
import { getEquippedStrikeItems } from '../../utils/strikeData';
import { getInventoryGroups } from '../../utils/printInventory';
import { MobileInventoryOrder } from '../mobile/MobileSheetControls';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const weaponId = (name: string) => getWeapons().find(w => w.name === name)!.id;
const verdant = (extra: Partial<CharacterFeat> = {}) => ({ featId: 'verdant-weapon', level: 4, source: 'class', slotType: 'class', ...extra }) as CharacterFeat;
const RUNES = { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['ghost-touch'] } as unknown as EquippedItem['runes'];
const CUSTOM = { customName: 'Ramo di Quercia', bonusDamage: 1 };
const ownSpear = (): EquippedItem => ({ id: weaponId('Spear'), instanceId: 'inst-spear', name: 'Spear', bulk: 1, quantity: 1 });
const ownStaff = (): EquippedItem => ({ id: weaponId('Staff'), instanceId: 'inst-staff', name: 'Staff', bulk: 1, quantity: 1 });

const sheet = (feats: CharacterFeat[], extra: Partial<Character> = {}) => recalculateCharacter({
    ...createEmptyCharacter(), classId: classId('Druid'), classSpecializationId: 'order_leaf', level: 6, feats, druidVerdantWeapon: weaponId('Staff'), ...extra,
} as Character);
const seed = (c: Character) => c.equipment.filter(e => e.instanceId === VERDANT_WEAPON_INSTANCE);
/** L'arma-seme impugnata, con rune e personalizzazioni, come la lasciano i pannelli */
const forge = (c: Character) => recalculateCharacter({
    ...c, equipment: c.equipment.map(e => (e.instanceId === VERDANT_WEAPON_INSTANCE ? { ...e, runes: RUNES, customization: CUSTOM, wielded: { hands: 1 as const } } : e)),
});
const at = (c: Character, level: number) => recalculateCharacter({ ...c, level });
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
const FULL = { id: () => weaponId('Staff'), runes: RUNES, customization: CUSTOM, wielded: { hands: 1 } };
const expectForged = (c: Character) => {
    expect(seed(c)).toHaveLength(1);
    expect(seed(c)[0]).toMatchObject({ id: FULL.id(), runes: FULL.runes, customization: FULL.customization, wielded: FULL.wielded });
    expect(seed(c)[0].grantedInactive).toBeUndefined();
};

let host: HTMLDivElement;
let root: Root;
const update = vi.fn();
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    update.mockClear();
    vi.unstubAllGlobals();
});
const show = (node: React.ReactNode) => act(() => root.render(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>));

describe('Arma Verdeggiante: l\'arma-seme non perde rune e personalizzazioni', () => {
    it.each(['verdant-weapon', 'qPFWEyihvbWsCcUv'])('%s: giù al 2° (o al 1°) e di nuovo al 6°', featId => {
        const c = forge(sheet([verdant({ featId })]));
        expectForged(c);
        for (const low of [2, 1]) {
            expect(seed(at(c, low))).toEqual([]);
            expectForged(at(at(c, low), 6));
            // piu' volte, e fermandosi a meta'
            expectForged(at(at(at(at(c, low), 3), low), 4));
        }
    });

    it('salvando e riaprendo al 2°', () => {
        const low = reopen(at(forge(sheet([verdant()])), 2));
        expect(seed(low)).toEqual([]);
        expectForged(at(low, 6));
        expectForged(at(reopen(low), 6));
    });

    it('spegnendo e riaccendendo l\'Archetipo Libero da cui viene il talento', () => {
        const on = { freeArchetype: true } as Character['variantRules'], off = { freeArchetype: false } as Character['variantRules'];
        const c = forge(sheet([verdant({ slotType: 'archetype' })], { classId: classId('Fighter'), classSpecializationId: undefined, variantRules: on }));
        expectForged(c);
        const without = recalculateCharacter({ ...c, variantRules: off });
        expect(seed(without)).toEqual([]);
        expect(seed(reopen(without))).toEqual([]);
        expectForged(recalculateCharacter({ ...without, variantRules: on }));
    });

    it('la voce torna al suo posto fra gli altri oggetti, e ricalcolare non cambia nulla', () => {
        const base = forge(sheet([verdant()]));
        const c = recalculateCharacter({ ...base, equipment: [...base.equipment, ownSpear()] });
        const low = at(c, 2);
        expect(recalculateCharacter(low).equipment).toEqual(low.equipment);
        expect(at(low, 6).equipment).toEqual(c.equipment);
    });

    it('cambiando seme passano al nuovo rune e personalizzazioni, anche se il cambio avviene sotto il livello', () => {
        const c = forge(sheet([verdant()]));
        const club = weaponId('Club');
        for (const moved of [recalculateCharacter({ ...c, druidVerdantWeapon: club }), at(recalculateCharacter({ ...at(c, 2), druidVerdantWeapon: club }), 6)]) {
            expect(seed(moved)).toHaveLength(1);
            expect(seed(moved)[0]).toMatchObject({ id: club, name: 'Club (verdant)', runes: RUNES, customization: CUSTOM });
            // come prima: la nuova arma non e' gia' in mano
            expect(seed(moved)[0].wielded).toBeUndefined();
        }
    });

    describe('tornando al livello del talento le mani restano due', () => {
        const held = (item: EquippedItem, hands: 1 | 2 = 1): EquippedItem => ({ ...item, wielded: { hands } });
        const free = (c: Character) => getHandsFreeCounts(c).free;
        const shield = () => getShields().find(s => s.name === 'Steel Shield')!.id;
        const buckler = () => getShields().find(s => s.name === 'Buckler')!.id;
        /** Al 2° il giocatore prende in mano altro, poi torna al 6° */
        const back = (c: Character, extra: Partial<Character>) => {
            const low = at(c, 2);
            return at(reopen(recalculateCharacter({ ...low, ...extra, equipment: [...low.equipment, ...(extra.equipment ?? [])] })), 6);
        };
        const inHand = (c: Character) => c.equipment.filter(e => e.wielded).map(e => e.instanceId);

        it.each(['verdant-weapon', 'qPFWEyihvbWsCcUv'])('%s: mani piene, l\'arma-seme torna con rune e personalizzazioni ma non impugnata', featId => {
            const c = forge(sheet([verdant({ featId })]));
            const cases: Array<[string, Partial<Character>]> = [
                ['due armi', { equipment: [held(ownSpear()), held(ownStaff())] }],
                ['un\'arma a due mani', { equipment: [held({ ...ownSpear(), id: weaponId('Greatsword'), name: 'Greatsword' }, 2)] }],
                ['arma e scudo', { equipment: [held(ownSpear())], equippedShield: shield() }],
                ['arma e un altro oggetto in mano', { equipment: [held(ownSpear())], activeToggles: ['held-object'] }],
            ];
            for (const [name, extra] of cases) {
                const up = back(c, extra);
                expect(seed(up), name).toHaveLength(1);
                expect(seed(up)[0], name).toMatchObject({ runes: RUNES, customization: CUSTOM });
                expect(seed(up)[0].wielded, name).toBeUndefined();
                expect(inHand(up), name).toEqual((extra.equipment ?? []).map(e => e.instanceId));
                // resta così, anche riaprendo e rifacendo il giro
                expect(seed(at(at(reopen(up), 1), 6))[0].wielded, name).toBeUndefined();
            }
        });

        it('con una mano libera torna impugnata com\'era', () => {
            const c = forge(sheet([verdant()]));
            for (const extra of [{ equipment: [held(ownSpear())] }, { equippedShield: shield() }, { equipment: [held(ownSpear())], equippedShield: buckler() }] as Partial<Character>[]) {
                const up = back(c, extra);
                expectForged(up);
                expect(free(up)).toBe(0);
            }
        });

        it('impugnata a due mani ne vuole due libere', () => {
            const one = forge(sheet([verdant()]));
            const both = recalculateCharacter({ ...one, equipment: one.equipment.map(e => ({ ...e, wielded: { hands: 2 as const } })) });
            expect(seed(at(at(both, 2), 6))[0].wielded).toEqual({ hands: 2 });
            expect(seed(back(both, { equipment: [held(ownSpear())] }))[0].wielded).toBeUndefined();
        });

        it('vale anche riaccendendo l\'Archetipo Libero', () => {
            const on = { freeArchetype: true } as Character['variantRules'], off = { freeArchetype: false } as Character['variantRules'];
            const c = forge(sheet([verdant({ slotType: 'archetype' })], { classId: classId('Fighter'), classSpecializationId: undefined, variantRules: on }));
            const without = recalculateCharacter({ ...c, variantRules: off });
            const busy = recalculateCharacter({ ...without, equipment: [...without.equipment, held(ownSpear()), held(ownStaff())] });
            expect(seed(recalculateCharacter({ ...busy, variantRules: on }))[0].wielded).toBeUndefined();
        });
    });

    it('tolto il talento se ne va anche la voce da parte; riprendendolo il seme è nuovo', () => {
        const low = at(forge(sheet([verdant()])), 2);
        const lost = recalculateCharacter({ ...low, feats: [] });
        expect(lost.equipment).toEqual([]);
        const again = at(recalculateCharacter({ ...lost, feats: [verdant()], druidVerdantWeapon: weaponId('Staff') }), 6);
        expect(seed(again)).toHaveLength(1);
        expect(seed(again)[0].runes).toBeUndefined();
    });

    it('buttata via dal giocatore, la vecchia arma non torna con le rune', () => {
        const c = forge(sheet([verdant()]));
        const thrown = recalculateCharacter({ ...c, equipment: [] });
        expect(seed(thrown).map(e => e.runes)).toEqual([undefined]);
        expect(seed(at(at(thrown, 2), 6)).map(e => e.runes)).toEqual([undefined]);
    });
});

describe('Arma Verdeggiante sotto il livello del talento: non si vede e non pesa', () => {
    it('fuori da Colpi, Ingombro e stampa', () => {
        const c = forge(sheet([verdant()], { equipment: [ownSpear()] }));
        const low = at(c, 2);
        const bare = at(sheet([], { equipment: [ownSpear()], druidVerdantWeapon: undefined }), 2);
        const strikes = (x: Character) => getEquippedStrikeItems(x, getWeapons(), { includeInactive: true }).map(i => i.id);
        expect(strikes(c)).toContain(weaponId('Staff'));
        expect(strikes(low)).toEqual(strikes(bare));
        expect(getBulkStatus(low)).toEqual(getBulkStatus(bare));
        expect(getInventoryGroups(low, 'it')).toEqual(getInventoryGroups(bare, 'it'));
    });

    it('fuori dal pannello Equipaggiamento (posizioni e vendita); con la sola voce da parte lo zaino è vuoto', () => {
        const panel = (c: Character) => {
            show(<GearPanel character={c} onCharacterUpdate={update} onAddGear={() => undefined} />);
            // la vendita elenca gli oggetti quando si apre
            const sell = host.querySelector<HTMLButtonElement>('.gear-sell-toggle[aria-expanded="false"]');
            if (sell) act(() => sell.click());
            return host.textContent ?? '';
        };
        const c = forge(sheet([verdant()], { equipment: [ownStaff()] }));
        expect(panel({ ...c, equipment: c.equipment.map(e => ({ ...e, wielded: undefined })) })).toContain('Ramo di Quercia');
        const low = panel(at(c, 2));
        expect(low).toContain('Bastone');
        expect(low).not.toContain('Ramo di Quercia');
        // il bastone del giocatore non diventa «Bastone · 2»
        expect(low).not.toContain('· 2');
        panel(at(forge(sheet([verdant()])), 2));
        expect(host.querySelector('.empty-state')).toBeTruthy();
    });

    it('fuori dall\'ordine da telefono, e gli altri oggetti si scambiano saltandola', () => {
        const base = forge(sheet([verdant()], { equipment: [ownSpear()] }));
        const low = at(recalculateCharacter({ ...base, equipment: [...base.equipment, ownStaff()] }), 2);
        show(<MobileInventoryOrder character={low} onCharacterUpdate={update} />);
        const rows = [...host.querySelectorAll('.mobile-stat-row')];
        expect(rows.map(r => r.querySelector('span')!.textContent)).toEqual(['Lancia', 'Bastone']);
        const [up, down] = rows[0].querySelectorAll('button');
        expect([up.disabled, down.disabled]).toEqual([true, false]);
        act(() => down.click());
        const moved = update.mock.calls[0][0] as Character;
        expect(moved.equipment.filter(e => !e.grantedInactive).map(e => e.instanceId)).toEqual(['inst-staff', 'inst-spear']);
        expectForged(at(recalculateCharacter(moved), 6));
    });
});
