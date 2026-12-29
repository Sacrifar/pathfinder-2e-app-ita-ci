/**
 * Nel pannello situazionale solo voci che lì si attivano davvero (difetti 4g1b, punto 6; decisione dell'utente del 2026-11-13): niente doppioni di una spunta
 * che vive altrove (Assalto Vantaggioso), niente interruttori che non cambiano nulla (Occhiali dell'Alchimista), niente righe sotto la condizione che spegne la regola.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getAncestries, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { withBaseRunes } from './baseRunes';
import { collectSituationalEffects, getOptionalRollModifiers, groupsForPanel, listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getSpellHealingBonusModifiers } from './spellHealingBonus';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const build = (cls: string, level: number, extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), id: 'inert', classId: getClassIdByName(cls)!, level, ...extra } as Character);
const worn = (g: { id: string; name: string }): EquippedItem => ({ id: g.id, name: g.name, bulk: 0, worn: true, invested: true });
const held = (name: string): EquippedItem => {
    const w = getWeapons().find(x => x.name === name)!;
    return withBaseRunes({ id: w.id, name: w.name, bulk: 1, worn: true, wielded: { hands: 1 } } as never) as EquippedItem;
};
const reopened = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
/** Gli interruttori sotto cui il pannello elenca una fonte */
const panel = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups);
const rowsOf = (c: Character, source: string) => panel(c).filter(g => g.effects.some(e => e.source.name === source)).map(g => g.toggle);
const listed = (c: Character, source: string) => collectSituationalEffects(c).unresolved.some(e => e.source.name === source);

describe('Assalto Vantaggioso: la spunta è quella dell\'arma, nessuna riga nel pannello', () => {
    const strikeTicks = (c: Character) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.name === 'Longsword')!;
        return (buildWeaponStrikeViews(c, item.weaponData, item as never, item.isTwoHanded, () => '').view.optionalModifiers ?? []).filter(m => m.source === 'Advantageous Assault');
    };
    it.each([feat('Advantageous Assault').id, feat('Advantageous Assault').rawId!])('%s', featId => {
        const c = build('Fighter', 6, { feats: [{ featId, level: 6, source: 'class' }] as Character['feats'], equipment: [held('Longsword')] });
        const low = recalculateCharacter({ ...c, level: 1 });
        for (const sheet of [c, reopened(c), recalculateCharacter({ ...c, activeToggles: ['advantageous-assault'] }), recalculateCharacter({ ...low, level: 6 })]) {
            expect(rowsOf(sheet, 'Advantageous Assault')).toEqual([]);
            expect(listed(sheet, 'Advantageous Assault')).toBe(false);
            // Con una mano e con due: 1 dado d'arma, +2 a due mani
            expect(strikeTicks(sheet).map(m => m.bonus)).toEqual([1, 3]);
        }
        expect(low.feats.some(f => f.featId === featId)).toBe(true);
        expect(strikeTicks(low)).toEqual([]);
    });
});

describe('Occhiali dell\'Alchimista: nessun interruttore per il danno da schizzo che la scheda non calcola', () => {
    it.each([['Alchemist Goggles', 1], ['Alchemist Goggles (Greater)', 2], ['Alchemist Goggles (Major)', 3]] as const)('%s: resta il +%i ad Artigianato', (name, bonus) => {
        const c = build('Alchemist', 17, { equipment: [worn(getGear().find(g => g.name === name)!)] });
        for (const sheet of [c, reopened(c), recalculateCharacter({ ...c, activeToggles: ['alchemist-goggles-failure'] })]) {
            expect(rowsOf(sheet, name)).toEqual([]);
            expect(listed(sheet, name)).toBe(false);
            expect(getOptionalRollModifiers(sheet, 'skill-crafting').filter(m => m.source === name).map(m => m.bonus)).toEqual([bonus]);
        }
    });

    it.each([['Staff of Healing', 1], ['Staff of Healing (Greater)', 2], ['Staff of Healing (Major)', 3], ['Staff of Healing (True)', 4]] as const)('%s: il +%i è la spunta del tiro di Heal, nel pannello niente', (name, bonus) => {
        const c = build('Cleric', 20, { equipment: [held(name)] });
        expect(listed(c, name)).toBe(false);
        expect(rowsOf(c, name)).toEqual([]);
        expect(getSpellHealingBonusModifiers(c, { name: 'Heal' }).map(m => m.bonus)).toEqual([bonus]);
    });

    it('nessun oggetto del catalogo offre un interruttore di soli numeri che acceso non cambia la scheda', () => {
        const print = (c: Character) => JSON.stringify([c.buffs, c.speed, c.hitPoints.max, listOptionalRollModifiers(c, { forStrike: true }),
            getEquippedStrikeItems(c, getWeapons()).map(i => buildWeaponStrikeViews(c, i.weaponData, i as never, i.isTwoHanded, () => '').view)]);
        const human = getAncestries().find(a => a.name === 'Human')!.id;
        const inert: string[] = [];
        let rows = 0;
        const withNumbers = getGear().filter(g => ((g.rules ?? []) as Array<{ key?: string; predicate?: unknown }>).some(r => (r.key === 'FlatModifier' || r.key === 'DamageDice') && r.predicate));
        for (const g of withNumbers) {
            const off = build('Fighter', 20, { ancestryId: human, equipment: [worn(g), held('Longsword')] });
            for (const group of panel(off)) {
                // Senza `value` non c'è un numero da dare ora (Battle Lute: +0 sotto il 3°)
                if (group.on || group.effects.some(e => e.source.name !== g.name || (e.kind !== 'modifier' && e.kind !== 'damage-dice') || !e.value)) continue;
                rows += 1;
                if (print(recalculateCharacter(setSituationToggle(off, group.toggle, true))) === print(off)) inert.push(`${g.name}|${group.toggle}`);
            }
        }
        expect(rows).toBeGreaterThan(10);
        expect(inert).toEqual([]);
    }, 120_000);
});

describe('una condizione che la regola nomina solo negata non ha la riga della regola', () => {
    it.each([
        ['Cut From the Air', 'Fighter', 10, ['cut-from-the-air']],
        ['Deflect Projectile', 'Monk', 4, ['deflect-projectile']],
        ['Sanguine Mastery', 'Necromancer', 12, ['sanguine-mastery']],
        // Senza il tipo di danno scelto non c'è altra riga: la resistenza valeva solo «non Impreparato»
        ['Deflecting Wave', 'Kineticist', 1, []],
    ] as const)('%s', (name, cls, level, toggles) => {
        for (const featId of [feat(name).id, feat(name).rawId!]) {
            const c = build(cls, level, { feats: [{ featId, level: feat(name).level, source: 'class' }] as Character['feats'] });
            expect(rowsOf(c, name)).toEqual(toggles);
            expect(rowsOf(reopened(c), name)).toEqual(toggles);
        }
    });

    it('Swashbuckler\'s Speed: sotto il Panache il solo +10, non anche il +5 di chi non ce l\'ha', () => {
        const feats = ['Swashbuckler Dedication', "Swashbuckler's Speed"].map(n => ({ featId: feat(n).id, level: feat(n).level, source: 'class' })) as Character['feats'];
        const c = build('Fighter', 20, { feats });
        const rows = panel(c).filter(g => g.toggle === 'self:effect:panache').flatMap(g => g.effects).filter(e => e.source.name === "Swashbuckler's Speed");
        expect(rows.map(e => e.value)).toEqual([10]);
    });

    it('una condizione affermata tiene la sua riga (Sudden Terror: da Nascosto)', () => {
        const c = build('Rogue', 20, { feats: [{ featId: feat('Sudden Terror').id, level: 1, source: 'ancestry' }] as Character['feats'] });
        expect(rowsOf(c, 'Sudden Terror')).toContain('self:condition:hidden');
    });
});
