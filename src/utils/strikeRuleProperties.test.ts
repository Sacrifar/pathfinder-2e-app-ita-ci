/**
 * Lotto D1 (AdjustStrike): tratti, materiali e rune di proprieta' che le regole Foundry `AdjustStrike` (mode add) danno ai Colpi.
 * Forme provate: regola del proprio oggetto (bombe, Serithtial), passiva di talento (Ghost Dedication, Sacred Armaments), oggetto addosso (Moonsilver Necklace,
 * Aeon Stone), definizione su arma/disarmato, Colpo concesso dal proprio talento (Seedpod), regola che aspetta il bersaglio (conferma manuale nel pannello
 * situazionale: Ghost Hunter, Greenwatcher), regola che aspetta una scelta (non letta), livello del talento (invariante del builder).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { collectSituationalEffects } from './situationalEffects';
import { getActiveRules, manualRuleKey } from './activeRules';
import { strikeRuneId, strikePropertyNotRead } from './strikePropertyRules';
import { fixKnownFeatRules } from '../data/errataSystem';

const featEntry = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const findItem = (name: string) => {
    const item = [...getGear(), ...getWeapons()].find(x => x.name === name);
    if (!item) throw new Error(`item ${name} not found`);
    return item;
};
const build = (level: number, feats: Array<[string, number]> = [], items: Array<{ name: string; wielded?: boolean }> = [], extra: Partial<Character> = {}): Character => {
    const equipment = items.map(({ name, wielded }) => {
        const item = findItem(name);
        return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: wielded ?? false };
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats: feats.map(([n, l]) => featEntry(n, l)), equipment, ...extra,
    } as unknown as Character);
};
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons());
const strikeOf = (c: Character, name: string) => {
    const s = strikes(c).find(i => i.weaponData.name === name);
    if (!s) throw new Error(`strike ${name} not found in ${strikes(c).map(i => i.weaponData.name).join(', ')}`);
    return s.weaponData;
};
const fist = (c: Character) => strikes(c).find(i => i.isFist && !i.isGranted)!.weaponData;

describe('regola del proprio oggetto (definition item:id:{item|id}): materiali di bombe e armi', () => {
    it.each([
        ['Nail Bomb (Lesser)', 'cold-iron'],
        ['Silverscrap Bomb (Lesser)', 'silver'],
        ['Silversoul Bomb', 'silver'],
    ])('%s impugnata: materiale %s', (name, material) => {
        const c = build(5, [], [{ name, wielded: true }]);
        expect(strikeOf(c, name).materials).toContain(material);
    });

    it('la bomba non da\' il materiale al pugno ne\' ad un\'altra arma impugnata', () => {
        const c = build(5, [], [{ name: 'Silverscrap Bomb (Lesser)', wielded: true }, { name: 'Longsword', wielded: true }]);
        expect(strikeOf(c, 'Longsword').materials ?? []).not.toContain('silver');
        expect(fist(c).materials ?? []).not.toContain('silver');
    });

    it('non impugnata non conta (nessun Colpo)', () => {
        const c = build(5, [], [{ name: 'Silverscrap Bomb (Lesser)' }]);
        expect(strikes(c).some(i => i.weaponData.name === 'Silverscrap Bomb (Lesser)')).toBe(false);
    });
});

describe('talenti e oggetti addosso senza predicato: runa di proprieta\' su ogni Colpo', () => {
    it('Ghost Dedication (livello 2): tocco spettrale sul pugno e sull\'arma impugnata; sotto il livello niente (invariante del builder)', () => {
        const c = build(2, [['Ghost Dedication', 2]], [{ name: 'Longsword', wielded: true }]);
        expect(fist(c).ruleRunes).toEqual(['ghostTouch']);
        expect(strikeOf(c, 'Longsword').ruleRunes).toEqual(['ghostTouch']);
        const low = build(1, [['Ghost Dedication', 2]], [{ name: 'Longsword', wielded: true }]);
        expect(fist(low).ruleRunes).toBeUndefined();
    });

    it('Sacred Armaments (livello 6): tocco spettrale sulle armi', () => {
        const c = build(6, [['Sacred Armaments', 6]], [{ name: 'Longsword', wielded: true }]);
        expect(strikeOf(c, 'Longsword').ruleRunes).toEqual(['ghostTouch']);
        expect(strikeOf(build(5, [['Sacred Armaments', 6]], [{ name: 'Longsword', wielded: true }]), 'Longsword').ruleRunes).toBeUndefined();
    });

    it('Aeon Stone (Pearlescent Pyramid) investita: tocco spettrale; non investita no', () => {
        const stone = findItem('Aeon Stone (Pearlescent Pyramid)');
        const worn = (invested: boolean) => build(10, [], [{ name: 'Longsword', wielded: true }], {
            equipment: [
                { id: findItem('Longsword').id, name: 'Longsword', quantity: 1, wielded: true },
                { id: stone.id, name: stone.name, quantity: 1, worn: true, invested },
            ] as unknown as Character['equipment'],
        });
        expect(strikeOf(worn(true), 'Longsword').ruleRunes).toEqual(['ghostTouch']);
        expect(strikeOf(worn(false), 'Longsword').ruleRunes).toBeUndefined();
    });

    it('Moonsilver Necklace: solo i Colpi disarmati in mischia, argento e tocco spettrale', () => {
        const c = build(10, [], [{ name: 'Moonsilver Necklace' }, { name: 'Longsword', wielded: true }]);
        expect(fist(c).materials).toContain('silver');
        expect(fist(c).ruleRunes).toEqual(['ghostTouch']);
        expect(strikeOf(c, 'Longsword').materials ?? []).not.toContain('silver');
        expect(strikeOf(c, 'Longsword').ruleRunes).toBeUndefined();
    });

    it('la riga del Colpo mostra la runa come etichetta (non e\' nel nome dell\'arma)', () => {
        const c = build(2, [['Ghost Dedication', 2]]);
        const item = strikes(c).find(i => i.isFist && !i.isGranted)!;
        const t = (key: string) => key;
        expect(getStrikeLine(c, item, { language: 'it', t }).traitBadges.map(b => b.label)).toContain('Tocco Spettrale');
        expect(getStrikeLine(c, item, { language: 'en', t }).traitBadges.map(b => b.label)).toContain('Ghost Touch');
    });
});

describe('Colpo concesso dal proprio talento', () => {
    it('Seedpod: tratto manipulate sul suo Colpo e non sul pugno', () => {
        const c = build(1, [['Seedpod', 1]]);
        expect(strikeOf(c, 'Seedpod').traits).toContain('manipulate');
        expect(fist(c).traits).not.toContain('manipulate');
    });
});

describe('regole che aspettano il bersaglio: conferma manuale nel pannello situazionale', () => {
    const confirm = (c: Character, feat: string): Character => {
        const found = getActiveRules(c, ['AdjustStrike']).filter(r => r.source.name === feat && r.rule.predicate !== undefined);
        if (found.length === 0) throw new Error(`rule of ${feat} not found`);
        return { ...c, activeToggles: [...(c.activeToggles ?? []), ...found.map(ar => manualRuleKey(ar.source, ar.rule))] };
    };

    it('Ghost Hunter: la voce e\' nel pannello (runa) e senza conferma i Colpi non hanno il tocco spettrale; confermata si', () => {
        const c = build(1, [['Ghost Hunter', 1]], [{ name: 'Longsword', wielded: true }]);
        const listed = collectSituationalEffects(c).unresolved.filter(e => e.source.name === 'Ghost Hunter' && e.kind === 'damage-alteration');
        // one row and one confirmation for the two rules (same source, same condition)
        expect(listed).toHaveLength(1);
        expect(listed[0].strikeProperties!.map(p => `${p.kind}:${p.value}`).sort()).toEqual(['rune:ghost-touch', 'trait:magical']);
        expect(strikeOf(c, 'Longsword').ruleRunes).toBeUndefined();
        const on = confirm(c, 'Ghost Hunter');
        // "Weapon and unarmed Strikes against incorporeal creatures become magical; if already magical, they gain a ghost touch rune": the arm is not magical, so the trait
        expect(strikeOf(on, 'Longsword').traits).toContain('magical');
    });

    it('Ghost Hunter su un\'arma gia\' magica: la runa tocco spettrale, non il tratto', () => {
        const c0 = build(1, [['Ghost Hunter', 1]], [{ name: 'Longsword', wielded: true }]);
        const withRune = { ...c0, equipment: c0.equipment.map(e => ({ ...e, runes: { potencyRune: 1 } })) } as Character;
        const on = confirm(withRune, 'Ghost Hunter');
        expect(strikeOf(on, 'Longsword').ruleRunes).toEqual(['ghostTouch']);
        expect(strikeOf(on, 'Longsword').traits).not.toContain('magical');
    });

    it('Greenwatcher (livello 10): ferro freddo contro un folletto, solo dopo la conferma', () => {
        const c = build(10, [['Greenwatcher', 10]], [{ name: 'Longsword', wielded: true }]);
        expect(strikeOf(c, 'Longsword').materials ?? []).not.toContain('cold-iron');
        const row = collectSituationalEffects(c).unresolved.find(e => e.source.name === 'Greenwatcher');
        expect(row?.alterationProperty).toBe('strike-material');
        expect(row?.manualKey).toBeTruthy();
        expect(strikeOf(confirm(c, 'Greenwatcher'), 'Longsword').materials).toContain('cold-iron');
    });
});

describe('Shadow of Death: arma prediletta della divinita\' (item:deity-favored)', () => {
    const deity = getDeities().find(d => d.favoredWeapons.some(w => w.id === 'longsword'))!;
    const rowsOf = (c: Character, name: string) => collectSituationalEffects(c).unresolved.filter(e => e.source.name === name && e.kind === 'damage-alteration');

    it('con la divinita\' e la conferma (bersaglio condannato) solo l\'arma prediletta prende death', () => {
        const base = build(10, [['Shadow of Death', 10]], [{ name: 'Longsword', wielded: true }, { name: 'Dagger', wielded: true }], { deityId: deity.id });
        expect(rowsOf(base, 'Shadow of Death')).toHaveLength(1);
        const found = getActiveRules(base, ['AdjustStrike']).filter(r => r.source.name === 'Shadow of Death' && r.rule.predicate !== undefined);
        const on = { ...base, activeToggles: found.map(ar => manualRuleKey(ar.source, ar.rule)) } as Character;
        expect(strikeOf(on, 'Longsword').traits).toContain('death');
        expect(strikeOf(on, 'Dagger').traits).not.toContain('death');
        expect(strikeOf(base, 'Longsword').traits).not.toContain('death');
    });

    it('senza divinita\' (o senza un\'arma prediletta impugnata) nessuna riga nel pannello', () => {
        expect(rowsOf(build(10, [['Shadow of Death', 10]], [{ name: 'Longsword', wielded: true }]), 'Shadow of Death')).toHaveLength(0);
        expect(rowsOf(build(10, [['Shadow of Death', 10]], [{ name: 'Dagger', wielded: true }], { deityId: deity.id }), 'Shadow of Death')).toHaveLength(0);
    });

    it('un\'arma prediletta concessa ma inattiva non fa comparire la riga (stessi Colpi del pannello armi)', () => {
        const active = build(10, [['Shadow of Death', 10]], [{ name: 'Longsword', wielded: true }], { deityId: deity.id });
        expect(rowsOf(active, 'Shadow of Death')).toHaveLength(1);
        const inactive = { ...active, equipment: active.equipment.map(e => ({ ...e, grantedInactive: true, grantedBy: 'feat:x' })) } as Character;
        expect(rowsOf(inactive, 'Shadow of Death')).toHaveLength(0);
    });

    it('con una posizione attiva (i suoi Colpi sostituiscono le armi): la riga c\'e\' solo se la divinita\' ha il pugno, e il Colpo della posizione prende death', () => {
        const stanced = (deityId: string, items: Array<{ name: string; wielded?: boolean }>) =>
            setStrikeStance(build(10, [['Crane Stance', 4], ['Shadow of Death', 10]], items, { deityId }), 'stance:crane-stance', true);
        // arma prediletta impugnata ma posizione attiva (le armi non sono Colpi): nessuna riga
        expect(rowsOf(stanced(deity.id, [{ name: 'Longsword', wielded: true }]), 'Shadow of Death')).toHaveLength(0);
        // divinita' col pugno: i Colpi della posizione sono disarmati, quindi predilette
        const fistDeity = getDeities().find(d => d.favoredWeapons.some(w => w.id === 'fist'))!;
        const base = stanced(fistDeity.id, []);
        expect(rowsOf(base, 'Shadow of Death')).toHaveLength(1);
        const found = getActiveRules(base, ['AdjustStrike']).filter(r => r.source.name === 'Shadow of Death' && r.rule.predicate !== undefined);
        const on = { ...base, activeToggles: [...(base.activeToggles ?? []), ...found.map(ar => manualRuleKey(ar.source, ar.rule))] } as Character;
        expect(strikeOf(on, 'Crane Wing').traits).toContain('death');
        expect(strikeOf(base, 'Crane Wing').traits).not.toContain('death');
    });

    it('senza divinita\' nessun Colpo e\' prediletto', () => {
        const base = build(10, [['Shadow of Death', 10]], [{ name: 'Longsword', wielded: true }]);
        const found = getActiveRules(base, ['AdjustStrike']).filter(r => r.source.name === 'Shadow of Death' && r.rule.predicate !== undefined);
        const on = { ...base, activeToggles: found.map(ar => manualRuleKey(ar.source, ar.rule)) } as Character;
        expect(strikeOf(on, 'Longsword').traits).not.toContain('death');
    });
});

describe('nessuna voce nel pannello quando non serve', () => {
    const rowsOf = (c: Character, name: string) => collectSituationalEffects(c).unresolved.filter(e => e.source.name === name && e.kind === 'damage-alteration');

    it('regole senza predicato (Ghost Dedication) o decise dalla scheda (Sister of the Golden Erinys senza essere sacrilego): nessuna riga', () => {
        expect(rowsOf(build(2, [['Ghost Dedication', 2]]), 'Ghost Dedication')).toHaveLength(0);
        expect(rowsOf(build(2, [['Sister of the Golden Erinys Dedication', 2]]), 'Sister of the Golden Erinys Dedication')).toHaveLength(0);
        const stone = findItem('Aeon Stone (Pearlescent Pyramid)');
        const c = build(10, [], [], { equipment: [{ id: stone.id, name: stone.name, quantity: 1, worn: true, invested: true }] as unknown as Character['equipment'] });
        expect(collectSituationalEffects(c).unresolved.filter(e => e.source.name === stone.name && e.kind === 'damage-alteration')).toHaveLength(0);
    });

    it('Megaton Strike: nessuna riga e nessun tratto unstable sui Colpi (c\'e\' gia\' la sua spunta dell\'Inventore)', () => {
        // con i suoi interruttori accesi: senza l'esclusione la regola (predicato unstable-state + megaton-strike) passerebbe e darebbe unstable a ogni Colpo
        const c = build(4, [['Megaton Strike', 4]], [{ name: 'Longsword', wielded: true }], { activeToggles: ['unstable-state', 'megaton-strike'] });
        expect(rowsOf(c, 'Megaton Strike')).toHaveLength(0);
        const all = collectSituationalEffects(c);
        const lists = [...all.unresolved, ...all.rollModifiers, ...all.staticDegree, ...all.staticRollTwice, ...all.weaponDegree, ...all.groups.flatMap(g => g.effects)];
        expect(lists.filter(e => e.source.name === 'Megaton Strike' && e.kind === 'damage-alteration')).toHaveLength(0);
        expect(strikeOf(c, 'Longsword').traits).not.toContain('unstable');
    });

    it('Moonsilver Necklace non investita: ne\' argento ne\' runa', () => {
        const item = findItem('Moonsilver Necklace');
        const c = build(10, [], [], { equipment: [{ id: item.id, name: item.name, quantity: 1, worn: true, invested: false }] as unknown as Character['equipment'] });
        expect(fist(c).materials ?? []).not.toContain('silver');
        expect(fist(c).ruleRunes).toBeUndefined();
    });
});

describe('lettore e rilevatore concordano', () => {
    it('i nomi delle rune di Foundry diventano id della tabella; una runa sconosciuta no', () => {
        expect(strikeRuneId('ghost-touch')).toBe('ghostTouch');
        expect(strikeRuneId('thundering')).toBe('thundering');
        expect(strikeRuneId('no-such-rune')).toBeUndefined();
    });

    it('arma scelta a tavola, scudo, tag mai dato e aure altrui non si leggono', () => {
        const base = { key: 'AdjustStrike', mode: 'add', property: 'materials', value: 'silver' };
        expect(strikePropertyNotRead(base, 'x')).toBeNull();
        // Signature Weapon designa un oggetto dell'inventario (lotto D8): la regola si legge contro l'instanceId del Colpo; una fonte che NON designa resta «scelta»
        expect(strikePropertyNotRead({ ...base, definition: ['item:id:{item|flags.system.rulesSelections.weapon}'] }, 'signature-weapon')).toBeNull();
        expect(strikePropertyNotRead({ ...base, definition: ['item:id:{item|flags.system.rulesSelections.weapon}'] }, 'some-other-feat')).toBe('item-choice');
        // Shield Augmentation: l'aggiunta si legge contro lo scudo designato sulla voce (lotto D8); un'altra fonte con `item:group:shield` resta fuori
        expect(strikePropertyNotRead({ ...base, definition: ['item:group:shield'] }, 'shield-augmentation')).toBeNull();
        expect(strikePropertyNotRead({ ...base, definition: ['item:group:shield'] }, 'altro-oggetto')).toBe('shield-augmentation');
        // l'arma verdeggiante (voce d'inventario di Verdant Weapon) porta il tag `verdant-weapon`: Pristine Weapon si legge (lotto D8)
        expect(strikePropertyNotRead({ ...base, definition: ['item:tag:verdant-weapon'] }, 'pristine-weapon')).toBeNull();
        expect(strikePropertyNotRead({ ...base, predicate: ['parent:origin:trait:holy'] }, 'effect-aura-of-faith')).toBe('read-elsewhere');
        expect(strikePropertyNotRead({ ...base, predicate: ['parent:origin:trait:holy'] }, 'altro')).toBe('aura-of-other');
        expect(strikePropertyNotRead({ ...base, mode: 'override' }, 'x')).toBe('not-add');
    });

    it('Sister of the Golden Erinys Dedication: il tratto unholy aspetta che il personaggio sia sacrilego (errata)', () => {
        const feat = getFeats().find(f => f.name === 'Sister of the Golden Erinys Dedication')!;
        const rules = fixKnownFeatRules('sister-of-the-golden-erinys-dedication', feat.rules as Array<Record<string, unknown>>)!;
        const adjust = rules.find(r => r.key === 'AdjustStrike')!;
        expect(adjust.predicate).toEqual(['self:trait:unholy']);
    });
});
