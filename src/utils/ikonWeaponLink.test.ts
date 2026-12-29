/**
 * Esemplare: l'arma legata a un ikon e' UNA voce dello zaino (instanceId), non l'identificativo di catalogo, e deve rispettare la riga «Usage» dell'ikon
 * (lotto 2B, K9E-02 e K9E-06). Gli attesi vengono dalle descrizioni dei privilegi in src/data/pf2e/class-features.
 * Stelle Gemelle: «your ikon splits itself accordingly into two corresponding halves... your divine spark empowers the two halves as if they were a single ikon».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types/character';
import { getHeritages, getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { getEnergizedSparkTraits, getIkonWeaponOptions, ikonAdmitsFist, ikonAdmitsWeapon, isIkonWeapon, setIkonWeaponItem, setImbue, setTwinSplit } from './exemplarSpark';
import { IKON } from './exemplarImmanence';
import { getFeatPlanChoices } from './featPlanChoices';
import { EPITHET_ENERGIZED_OPTIONS } from './exemplarEpithets';

const weapon = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const entry = (name: string, instanceId: string, wielded = true): EquippedItem =>
    ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, ...(wielded ? { wielded: { hands: 1 as const } } : {}) });
const exemplar = (equipment: EquippedItem[], ikon: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Exemplar')!, level: 5, equipment,
    exemplarIkons: { selectedIkons: [ikon], activeIkon: ikon }, ...extra,
} as Character);
const line = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId);
    if (!item) throw new Error(`Strike ${instanceId} not found`);
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
};
const view = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!;
    return buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, item.isTwoHanded, () => '').view;
};
const hasSpirit = (c: Character, instanceId: string): boolean => /spirit/i.test(line(c, instanceId).damageText);
/** The ikon ticks of a Strike, without the «weapon:<key>|» scope of their ids */
const ikonTicks = (c: Character, instanceId: string): string[] => (view(c, instanceId).optionalModifiers ?? []).map(m => m.id.slice(m.id.indexOf('exemplar:'))).filter(id => id.startsWith('exemplar:'));

const swords = [entry('Longsword', 'a'), entry('Longsword', 'b'), entry('Dagger', 'c')];

describe('arma legata a un ikon: la voce dello zaino', () => {
    it('le icone riservate alle armi escludono anche Colpi concessi già legati in un salvataggio', () => {
        for (const ikon of [IKON.barrow, IKON.bow, IKON.starshot, IKON.harvest]) {
            const ranged = ikon === IKON.bow || ikon === IKON.starshot;
            const c = exemplar([], ikon, { level: 20, ancestryId: ancestries.find(a => a.name === 'Kholo')!.id,
                feats: [{ featId: 'vitality-manipulating-stance', level: 20, source: 'class' },
                    { featId: 'thlipit-contestant-dedication', level: 2, source: 'class' }],
                activeToggles: ['stance:vitality-manipulating-stance'] });
            const id = ranged ? 'stance-vitality-blast' : ikon === IKON.harvest ? 'granted-thlipit-contestant-dedication-lash' : 'granted-bite-jaws';
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === id)!;
            expect.soft(ikonAdmitsWeapon(ikon, item.weaponData), ikon).toBe(false);
            const linked = setIkonWeaponItem(c, ikon, item.id);
            expect.soft(isIkonWeapon(linked, ikon, item.id)).toBe(false);
            const damage = (pg: Character) => getStrikeLine(pg, item, { language: 'en', t: k => k }).damageText;
            expect.soft(damage(linked)).toBe(damage(c));
            for (const pg of [c, linked]) {
                const { view } = buildWeaponStrikeViews(pg, item.weaponData, item as unknown as EquippedItem, false, () => '');
                expect(view.optionalModifiers?.some(m => m.id.includes(`exemplar:ikon:${ikon}:`))).toBeFalsy();
            }
        }
    });

    it('le fauci del Kholo sono ammesse da Hands of the Wildling ma non da Gleaming Blade', () => {
        const c = exemplar([], IKON.hands, { ancestryId: ancestries.find(a => a.name === 'Kholo')!.id });
        const jaws = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.damageType === 'piercing')!;
        expect(ikonAdmitsWeapon(IKON.blade, jaws.weaponData)).toBe(false);
        expect(ikonAdmitsWeapon(IKON.hands, jaws.weaponData)).toBe(true);
        const linked = setIkonWeaponItem(c, IKON.hands, jaws.id);
        expect(getStrikeLine(linked, jaws, { language: 'en', t: k => k }).damageText).toMatch(/spirit/i);
    });

    it('le sette concessioni di Scintilla Energizzata compaiono fra i talenti, senza una seconda scelta', () => {
        for (const [dominion, options] of Object.entries(EPITHET_ENERGIZED_OPTIONS)) {
            const c = exemplar([], IKON.blade, { level: 7, exemplarEpithets: { dominion, energizedChoice: options[0] } });
            expect(c.feats.filter(f => f.featId === 'energized-spark')).toMatchObject([{ level: 7, source: 'bonus' }]);
            expect(getEnergizedSparkTraits(c)).toEqual([options[0]]);
            expect(getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name })).toHaveLength(0);
            const low = recalculateCharacter({ ...c, level: 6 });
            expect(getEnergizedSparkTraits(low)).toEqual([]);
            expect(getEnergizedSparkTraits(recalculateCharacter({ ...low, level: 7 }))).toEqual([options[0]]);
        }
    });

    it('Lama Splendente si lega agli artigli e al Colpo di posizione, salva il legame e lo ripristina al livello giusto', () => {
        const c = exemplar([], IKON.blade, { heritageId: getHeritages().find(h => h.name === 'Clawed Catfolk')!.id,
            feats: [{ featId: 'tiger-stance', level: 4, source: 'class' }] });
        for (const pg of [c, { ...c, activeToggles: ['stance:tiger-stance'] }]) {
            const item = getEquippedStrikeItems(pg, getWeapons()).find(i => i.weaponData.damageType === 'slashing')!;
            const key = item.id;
            const saved = setIkonWeaponItem(pg, IKON.blade, key);
            const low = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify({ ...saved, level: 3 }))));
            expect(low.exemplarIkons?.weaponItems?.[IKON.blade]).toBe(key);
            const high = recalculateCharacter({ ...low, level: 5 });
            expect.soft(getStrikeLine(high, item, { language: 'en', t: k => k }).damageText).toMatch(/spirit/i);
            expect.soft(isIkonWeapon(high, IKON.blade, key)).toBe(true);
            if (pg !== c) expect(getEquippedStrikeItems(low, getWeapons()).some(i => i.id === key)).toBe(false);
        }
    });
    it('con due Spade Lunghe il danno spirituale va solo alla voce legata, anche per una copia aggiunta dopo', () => {
        const c = recalculateCharacter(setIkonWeaponItem(exemplar(swords, IKON.barrow), IKON.barrow, 'a'));
        expect(hasSpirit(c, 'a')).toBe(true);
        expect(hasSpirit(c, 'b')).toBe(false);
        expect(ikonTicks(c, 'b')).toEqual([]);
        expect(ikonTicks(c, 'a')).toContain(`exemplar:ikon:${IKON.barrow}:half`);
        const more = recalculateCharacter({ ...c, equipment: [...c.equipment, entry('Longsword', 'dopo')] });
        expect(hasSpirit(more, 'dopo')).toBe(false);
    });

    it('arma legata tolta dallo zaino: la scelta resta e nessun\'altra arma riceve niente, neppure una spunta', () => {
        const c = recalculateCharacter(setIkonWeaponItem(exemplar(swords, IKON.barrow), IKON.barrow, 'a'));
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'a') });
        expect(without.exemplarIkons?.weaponItems?.[IKON.barrow]).toBe('a');
        expect(hasSpirit(without, 'b')).toBe(false);
        expect(ikonTicks(without, 'b')).toEqual([]);
    });

    it('un legame che l\'ikon non ammette non da\' niente (Margine del Tumulo su una Mazza)', () => {
        const c = recalculateCharacter(setIkonWeaponItem(exemplar([entry('Mace', 'e'), entry('Longsword', 'a')], IKON.barrow), IKON.barrow, 'e'));
        expect(hasSpirit(c, 'e')).toBe(false);
        expect(ikonTicks(c, 'e')).toEqual([]);
        expect(ikonTicks(c, 'a')).toEqual([]);
    });

    it('senza legame il danno resta una spunta facoltativa sul Colpo (invariato)', () => {
        const c = exemplar(swords, IKON.barrow);
        expect(hasSpirit(c, 'a')).toBe(false);
        expect(ikonTicks(c, 'a')).toContain(`exemplar:ikon:${IKON.barrow}:base`);
    });

    it('le bende non sono un Colpo: la tendina non le offre, e un vecchio legame alle bende lascia la spunta facoltativa sul Pugno', () => {
        const equipment = [...swords, entry('Handwraps of Mighty Blows', 'w', false)];
        const base = exemplar(equipment, IKON.hands);
        expect(getIkonWeaponOptions(base, IKON.hands).map(e => e.instanceId)).not.toContain('w');
        const old = migrateCharacter({ ...base, exemplarIkons: { ...base.exemplarIkons!, weaponItems: { [IKON.hands]: weapon('Handwraps of Mighty Blows').id } } });
        const c = recalculateCharacter(old);
        expect(c.exemplarIkons?.weaponItems?.[IKON.hands]).toBe('w');
        const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.isFist)!;
        const ticks = buildWeaponStrikeViews(c, fist.weaponData, fist as unknown as EquippedItem, false, () => '').view.optionalModifiers ?? [];
        expect(ticks.some(m => m.id.includes(`exemplar:ikon:${IKON.hands}`))).toBe(true);
    });

    // War of Immortals: «a melee free-hand weapon or a melee unarmed Strike» (Hands of the Wildling), «any your melee unarmed Strikes that deals bludgeoning
    // damage» (Titan's Breaker); la Lama Lucente vuole un attacco senz'armi TAGLIENTE, e il Pugno e' contundente
    it.each([[IKON.hands, true], [IKON.breaker, true], [IKON.blade, false], [IKON.barrow, false]] as const)('il Pugno si offre solo agli ikon che lo ammettono: %s → %s', (ikon, admitted) => {
        expect(ikonAdmitsFist(exemplar(swords, ikon), ikon)).toBe(admitted);
    });

    it('ikon legato al Pugno: danno spirituale e tratto dell\'imbuizione sul solo Pugno', () => {
        const hammer = [...swords, entry('Warhammer', 'm')];
        const hurl = { feats: [{ featId: 'hurl-at-the-horizon', level: 2, source: 'class' }] } as unknown as Partial<Character>;
        const c = recalculateCharacter(setImbue(setIkonWeaponItem(exemplar(hammer, IKON.breaker, hurl), IKON.breaker, 'fist'), 'hurl-at-the-horizon', IKON.breaker));
        const strike = (id: (i: { isFist?: boolean; instanceId?: string }) => boolean) => getEquippedStrikeItems(c, getWeapons()).find(i => id(i as { isFist?: boolean; instanceId?: string }))!;
        const fist = strike(i => !!i.isFist);
        const spirit = (item: ReturnType<typeof strike>) => /spirit/i.test(getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).damageText);
        expect(spirit(fist)).toBe(true);
        expect(spirit(strike(i => i.instanceId === 'm'))).toBe(false);
        expect(isIkonWeapon(c, IKON.breaker, 'fist')).toBe(true);
        const thrownTrait = (item: ReturnType<typeof strike>) => getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).traitBadges;
        expect(JSON.stringify(thrownTrait(fist))).toMatch(/thrown/i);
        expect(JSON.stringify(thrownTrait(strike(i => i.instanceId === 'm')))).not.toMatch(/thrown/i);
    });

    it('«Pugno» e\' un Colpo solo: con artigli di stirpe e scudo imbracciato, danno, tratto e spunte vanno al solo Pugno', () => {
        const claw = getHeritages().find(h => h.name === 'Clawed Catfolk')!;
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        const hurl = { feats: [{ featId: 'hurl-at-the-horizon', level: 2, source: 'class' }], heritageId: claw.id, equippedShield: shield.id } as unknown as Partial<Character>;
        // la Spada Lunga: nessun tratto da lancio di suo (il Pugnale lo ha, e confonderebbe il controllo)
        const c = recalculateCharacter(setImbue(setIkonWeaponItem(exemplar([entry('Longsword', 'a')], IKON.breaker, hurl), IKON.breaker, 'fist'), 'hurl-at-the-horizon', IKON.breaker));
        const strikes = getEquippedStrikeItems(c, getWeapons());
        const others = strikes.filter(i => i.id !== 'fist');
        expect(strikes.filter(i => i.id === 'fist')).toHaveLength(1);
        expect(others.some(i => (i as { isGranted?: boolean }).isGranted), 'artigli').toBe(true);
        expect(others.some(i => (i as { isShieldBash?: boolean }).isShieldBash), 'colpo di scudo').toBe(true);
        for (const item of strikes) {
            const lineText = getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
            const mods = buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, item.isTwoHanded, () => '').view.optionalModifiers ?? [];
            const got = { spirit: /spirit/i.test(lineText.damageText), thrown: /thrown/i.test(JSON.stringify(lineText.traitBadges)), ticks: mods.some(m => m.id.includes(`exemplar:ikon:${IKON.breaker}`)) };
            expect(got, item.weaponData.name).toEqual({ spirit: item.id === 'fist', thrown: item.id === 'fist', ticks: false });
        }
    });

    // Il Colpo del Pugno riprende la voce { id: 'fist' } salvata nello zaino, che ha un suo instanceId: resta il Pugno
    it('un Pugno con una voce salvata nello zaino resta legato: danno sulla riga e sulla carta, tratto dell\'imbuizione, nessuna spunta', () => {
        const saved = { id: 'fist', instanceId: 'x', name: 'Fist', bulk: 0, quantity: 1 } as EquippedItem;
        const hurl = { feats: [{ featId: 'hurl-at-the-horizon', level: 2, source: 'class' }] } as unknown as Partial<Character>;
        const c = recalculateCharacter(setImbue(setIkonWeaponItem(exemplar([entry('Longsword', 'a'), saved], IKON.breaker, hurl), IKON.breaker, 'fist'), 'hurl-at-the-horizon', IKON.breaker));
        const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.isFist && i.id === 'fist')!;
        expect((fist as { instanceId?: string }).instanceId, 'il Colpo porta l\'instanceId della voce').toBe('x');
        const lineText = getStrikeLine(c, fist, { language: 'en', t: (k: string) => k });
        const { view: card } = buildWeaponStrikeViews(c, fist.weaponData, fist as unknown as EquippedItem, false, () => '');
        const ikon = (card.optionalModifiers ?? []).filter(m => m.id.includes(`exemplar:ikon:${IKON.breaker}`)).map(m => m.id);
        expect({ line: /spirit/i.test(lineText.damageText), card: /spirit/i.test(JSON.stringify({ ...card, optionalModifiers: [] })), thrown: /thrown/i.test(JSON.stringify(lineText.traitBadges)), ticks: ikon })
            .toEqual({ line: true, card: true, thrown: true, ticks: [] });
    });

    it('il Pugno legato a un ikon che non lo ammette (Margine del Tumulo) non da\' niente, a nessun Colpo', () => {
        const c = recalculateCharacter(setIkonWeaponItem(exemplar(swords, IKON.barrow), IKON.barrow, 'fist'));
        expect(isIkonWeapon(c, IKON.barrow, 'fist')).toBe(false);
        expect(hasSpirit(c, 'a')).toBe(false);
    });

    it('il Colpo da lancio della voce legata tiene la voce: danno spirituale anche sul lancio, non sull\'altra copia', () => {
        const hammers = [entry('Light Hammer', 'h1'), entry('Light Hammer', 'h2')];
        const c = recalculateCharacter(setIkonWeaponItem(exemplar(hammers, IKON.breaker), IKON.breaker, 'h1'));
        const thrownOf = (id: string) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === id)!;
            return buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, item.isTwoHanded, () => '').thrown!;
        };
        expect(JSON.stringify(thrownOf('h1'))).toMatch(/spirit/i);
        expect(JSON.stringify(thrownOf('h2'))).not.toMatch(/spirit/i);
    });

    it('19 naturale (Branched Tree of Pain): solo la voce legata', () => {
        const base = exemplar(swords, IKON.barrow, {
            level: 18, feats: [{ featId: 'branched-tree-of-pain', level: 18, source: 'class' }],
        } as Partial<Character>);
        const c = recalculateCharacter(setImbue(setIkonWeaponItem(base, IKON.barrow, 'a'), 'branched-tree-of-pain', IKON.barrow));
        expect(view(c, 'a').critOnNatural).toBe(19);
        expect(view(c, 'b').critOnNatural).not.toBe(19);
    });
});

describe('Stelle Gemelle: le due meta\' sono un ikon solo', () => {
    const twin = (equipment: EquippedItem[]) => {
        const base = exemplar(equipment, IKON.barrow, { feats: [{ featId: 'twin-stars', level: 1, source: 'class' }] } as Partial<Character>);
        return recalculateCharacter(setImbue(setIkonWeaponItem(base, IKON.barrow, 'a'), 'twin-stars', IKON.barrow));
    };
    const two = [entry('Longsword', 'a'), entry('Longsword', 'b')];

    it('divisione spenta: solo la voce legata, senza twin', () => {
        const c = twin(two);
        expect(hasSpirit(c, 'a')).toBe(true);
        expect(hasSpirit(c, 'b')).toBe(false);
        expect(line(c, 'a').strikeTraits).not.toContain('twin');
    });

    it('divisione accesa: la voce legata e l\'altra copia hanno scintilla e twin', () => {
        const c = recalculateCharacter(setTwinSplit(twin(two), true));
        for (const id of ['a', 'b']) {
            expect(hasSpirit(c, id), id).toBe(true);
            expect(line(c, id).strikeTraits, id).toContain('twin');
        }
    });

    it('con tre copie le meta\' sono due: la legata e un\'altra, prima quella impugnata', () => {
        const c = recalculateCharacter(setTwinSplit(twin([entry('Longsword', 'a'), entry('Longsword', 'riposta', false), entry('Longsword', 'b')]), true));
        expect(hasSpirit(c, 'a')).toBe(true);
        expect(hasSpirit(c, 'b')).toBe(true);
        const stored = recalculateCharacter({ ...c, equipment: c.equipment.map(e => (e.instanceId === 'riposta' ? { ...e, wielded: { hands: 1 as const } } : e)) });
        expect([hasSpirit(stored, 'riposta'), hasSpirit(stored, 'b')]).toEqual([true, false]);
    });
});

describe('«Usage» dei nove ikon d\'arma', () => {
    // [ikon, frase della description, ammesse, non ammesse]
    const usages: Array<[keyof typeof IKON, string, string[], string[]]> = [
        ['hands', 'a melee free-hand weapon or a melee unarmed Strike', ['Gauntlet'], ['Longsword', 'Shortbow']],
        ['sheath', 'a holster or sheath shaped for a one-handed thrown weapon of light Bulk or less', ['Dagger', 'Shuriken', 'Javelin'], ['Longsword', 'Trident', 'Shortbow']],
        ['bow', 'a ranged weapon', ['Shortbow', 'Longbow', 'Dart', 'Crossbow'], ['Dagger', 'Longsword']],
        ['starshot', 'a ranged weapon', ['Shortbow', 'Crossbow'], ['Hatchet', 'Longsword']],
        ['breaker', 'any melee weapon in the club, hammer, or axe group, or any your melee unarmed Strikes that deals bludgeoning damage', ['Warhammer', 'Club', 'Battle Axe'], ['Longsword', 'Shortbow']],
        ['branch', 'a staff, bo staff, fighting stick, khakkara, or any weapon in the spear or polearm weapon group', ['Staff', 'Bo Staff', 'Fighting Stick', 'Khakkhara', 'Spear', 'Halberd'], ['Club', 'Longsword']],
        ['harvest', 'a sickle or any weapon from the axe, flail, or polearm group', ['Sickle', 'Battle Axe', 'Flail', 'Halberd'], ['Longsword', 'Spear']],
        ['blade', 'a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage', ['Longsword', 'Dagger'], ['Mace', 'Spear']],
        ['barrow', 'melee weapon that deals slashing or piercing damage', ['Longsword', 'Dagger', 'Spear', 'Morningstar'], ['Mace', 'Shortbow']],
    ];
    it.each(usages)('%s: «%s»', (key, _phrase, yes, no) => {
        for (const name of yes) expect(ikonAdmitsWeapon(IKON[key], weapon(name)), name).toBe(true);
        for (const name of no) expect(ikonAdmitsWeapon(IKON[key], weapon(name)), name).toBe(false);
    });

    it('la tendina offre le voci ammesse, una per voce (due Spade Lunghe = due voci)', () => {
        const c = exemplar([entry('Longsword', 'a'), entry('Longsword', 'b'), entry('Shortbow', 'd'), entry('Mace', 'e')], IKON.barrow);
        expect(getIkonWeaponOptions(c, IKON.barrow).map(e => e.instanceId)).toEqual(['a', 'b']);
    });
});

describe('scheda salvata con l\'identificativo di catalogo', () => {
    const saved = (equipment: EquippedItem[]) => JSON.parse(JSON.stringify({
        ...exemplar(equipment, IKON.barrow),
        exemplarIkons: { selectedIkons: [IKON.barrow], activeIkon: IKON.barrow, weaponItems: { [IKON.barrow]: weapon('Longsword').id } },
    })) as Character;

    it('il legame passa alla prima voce impugnata di quell\'arma, e una seconda lettura non cambia niente', () => {
        const old = saved([entry('Longsword', 'riposta', false), entry('Longsword', 'a'), entry('Longsword', 'b')]);
        const once = migrateCharacter(old);
        expect(once.exemplarIkons?.weaponItems).toEqual({ [IKON.barrow]: 'a' });
        expect(migrateCharacter(JSON.parse(JSON.stringify(once))).exemplarIkons?.weaponItems).toEqual({ [IKON.barrow]: 'a' });
        expect(hasSpirit(recalculateCharacter(once), 'a')).toBe(true);
    });

    it('senza una voce di quell\'arma il valore resta com\'e\' (la scelta non si cancella)', () => {
        const once = migrateCharacter(saved([entry('Dagger', 'c')]));
        expect(once.exemplarIkons?.weaponItems?.[IKON.barrow]).toBe(weapon('Longsword').id);
    });

    it('un legame gia\' per voce resta com\'e\', anche se punta alla copia riposta', () => {
        const old = saved([entry('Longsword', 'a'), entry('Longsword', 'riposta', false)]);
        old.exemplarIkons!.weaponItems = { [IKON.barrow]: 'riposta' };
        expect(migrateCharacter(old).exemplarIkons?.weaponItems?.[IKON.barrow]).toBe('riposta');
    });

    it('le voci senza instanceId lo ricevono prima della migrazione del legame', () => {
        const { instanceId: _gone, ...bare } = entry('Longsword', 'x');
        const once = migrateCharacter(saved([bare as EquippedItem]));
        const id = once.equipment[0].instanceId;
        expect(id).toBeTruthy();
        expect(once.exemplarIkons?.weaponItems?.[IKON.barrow]).toBe(id);
    });
});
