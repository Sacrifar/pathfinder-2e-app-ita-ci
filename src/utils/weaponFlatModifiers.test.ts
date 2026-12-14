import { afterEach, describe, expect, it } from 'vitest';
import { it as itDict } from '../i18n/it';
import equipmentIt from '../data/i18n/equipment.it.json';
import equipmentCombatIt from '../data/i18n/equipment-combat.it.json';
import { localizeSourceByKind } from './sourceNameLabel';
import { rollOptionToggleName } from './rollOptionToggleName';
import { getDeities } from '../data/deities';
import { getEffectiveConditions } from './conditionModifiers';
import { en as enDict } from '../i18n/en';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtoms } from './rollAtomLabel';
import { getActiveRules } from './activeRules';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier, sumArmedModifiers } from './optionalRollStore';
import { toggleItemInvestment } from '../components/desktop/InvestToggleLogic';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import type { BonusSelector } from '../types/character';
import { ancestries, classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { getRuleSelectors, mapEquipmentSelector } from './recalcModifiers';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { movedToSection } from './inventoryData';
import { wieldExistingWeapon } from './weaponInventory';
import { wieldActiveWeaponCopy } from './grantedItemsLabels';
import { getAC } from './sheetStats';
import { calculateSavingThrow } from './pf2e-math';
import { calculateConditionPenalties } from './conditionModifiers';

/* QA E1-5, P: con il Bastone delle Terre dei Sogni (allora con un altro nome italiano) impugnato e «Nelle Terre dei Sogni» accesa, la riga
 * prometteva +1 a Sopravvivenza e il valore non cambiava. Il ricalcolo leggeva le regole degli oggetti indossati, dell'armatura e dello scudo, mai quelle delle armi. */

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
type Carry = 'wielded' | 'stowed' | 'invested';
const entry = (name: string, carry: Carry, extra: Partial<EquippedItem> = {}): EquippedItem => ({
    id: weapon(name).id, instanceId: `w-${name}`, name, bulk: 0,
    ...(carry === 'wielded' ? { wielded: { hands: 1 } } : {}), ...(carry === 'invested' ? { invested: true, worn: true } : {}), ...extra,
} as EquippedItem);
const sheet = (equipment: EquippedItem[], toggles: string[] = []): Character => {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), level: 20, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        classId: classes.find(c => c.name === 'Fighter')!.id, equipment,
    } as Character);
    return toggles.length ? recalculateCharacter(toggles.reduce((c, atom) => setSituationToggle(c, atom, true), base)) : base;
};
const bonus = (character: Character, selector: string) => getBuffBonus(character.buffs, selector as BonusSelector);

describe('Bastone delle Terre dei Sogni', () => {
    const staff = 'Staff of the Dreamlands';

    it('impugnato e con «Nelle Terre dei Sogni» accesa: +1 di circostanza a Sopravvivenza', () => {
        const character = sheet([entry(staff, 'wielded')], ['terrain:dreamlands']);
        expect(bonus(character, 'skill-survival')).toBe(1);
        expect(character.buffs!.filter(b => b.selector === 'skill-survival').map(b => `${b.type} ${b.bonus}`)).toEqual(['circumstance 1']);
        // non è anche offerto come spunta sul tiro (si sommerebbe una seconda volta): l'unica spunta è quella sulle creature del sogno
        expect(listOptionalRollModifiers(character).filter(m => m.source === staff && !m.conditions.includes('target:trait:dream'))).toEqual([]);
        // la riga resta, e un secondo ricalcolo non lo raddoppia
        expect(collectSituationalEffects(character).groups.map(g => g.toggle)).toContain('terrain:dreamlands');
        expect(bonus(recalculateCharacter(character), 'skill-survival')).toBe(1);
    });

    it('con la riga spenta non c’è', () => {
        expect(bonus(sheet([entry(staff, 'wielded')]), 'skill-survival')).toBe(0);
    });

    it('nello zaino non c’è, anche con la spunta salvata accesa', () => {
        const wielded = sheet([entry(staff, 'wielded')], ['terrain:dreamlands']);
        const stowed = recalculateCharacter({ ...wielded, equipment: [entry(staff, 'stowed')] });
        expect(bonus(stowed, 'skill-survival')).toBe(0);
    });

    // Un'arma presa da un contenitore ne conservava il segno, e spostarla di nuovo con il selettore non la toglieva di mano
    it('spostato in un contenitore dal pannello Equipaggiamento non è più impugnato', () => {
        const wielded = sheet([entry(staff, 'wielded')], ['terrain:dreamlands']);
        const moved = movedToSection(wielded.equipment[0], 'stowed', 'zaino');
        expect(moved.wielded).toBeUndefined();
        expect(bonus(recalculateCharacter({ ...wielded, equipment: [moved] }), 'skill-survival')).toBe(0);
        // spostarlo tra «Pronto» e «Indossato» non lo toglie di mano
        expect(movedToSection(wielded.equipment[0], 'worn').wielded).toBeDefined();
    });

    it('impugnandolo di nuovo esce dal contenitore', () => {
        const stowed = { ...entry(staff, 'stowed'), containerId: 'zaino' };
        expect(wieldActiveWeaponCopy([stowed], stowed.id, 1)![0].containerId).toBeUndefined();
        expect(wieldExistingWeapon([stowed], stowed.id, 1)![0].containerId).toBeUndefined();
    });
});

describe('altre armi con un bonus sulla scheda', () => {
    it.each([
        ['Chronomancer Staff', 'initiative', 1],
        ['Mattock of the Titans', 'skill-athletics', 3],
        ['Glaive of the Artist', 'skill-crafting', 2],
        // la formula legge la runa di potenza dell'arma: Gloaming Arc è +2, quindi +1 a Furtività
        ['Gloaming Arc', 'skill-stealth', 1],
    ])('%s: %s +%i quando è impugnata, niente nello zaino', (name, selector, value) => {
        expect(bonus(sheet([entry(name, 'wielded')]), selector)).toBe(value);
        expect(bonus(sheet([entry(name, 'stowed')]), selector)).toBe(0);
    });

    it('la runa di potenza incisa sull’arma conta nella formula (Battle Lute, «mentre la suoni»)', () => {
        expect(bonus(sheet([entry('Battle Lute', 'wielded')], ['playing']), 'skill-performance')).toBe(0);
        expect(bonus(sheet([entry('Battle Lute', 'wielded', { runes: { potencyRune: 2 } })], ['playing']), 'skill-performance')).toBe(2);
    });

    it('una condizione legata all’azione resta una spunta sul tiro, non un bonus fisso', () => {
        const character = sheet([entry('Staff of Providence', 'wielded')]);
        expect(bonus(character, 'skill-survival')).toBe(0);
        expect(bonus(character, 'skill-religion')).toBe(0);
        expect(listOptionalRollModifiers(character).some(m => m.source === 'Staff of Providence' && m.conditions.includes('action:subsist'))).toBe(true);
    });

    it('una formula sulla runa dà un numero anche alle spunte sul tiro (Soulcutter, +potenza ai TS contro effetti mentali)', () => {
        const ticks = listOptionalRollModifiers(sheet([entry('Soulcutter', 'wielded', { runes: { potencyRune: 3 } })])).filter(m => m.source === 'Soulcutter');
        expect(ticks.map(m => m.bonus)).toContain(3);
    });

    it('Whisperer of Souls non ha il bonus fisso scritto nei dati: né la descrizione né il manuale lo danno', () => {
        const character = sheet([entry('Whisperer of Souls', 'wielded')]);
        expect(bonus(character, 'skill-crafting')).toBe(0);
        expect(bonus(character, 'skill-performance')).toBe(0);
    });

    it('due armi con lo stesso tipo di bonus non si sommano', () => {
        const character = sheet([entry('Mattock of the Titans', 'wielded'), entry('Gloaming Arc', 'wielded'), entry('Glaive of the Artist', 'wielded')]);
        expect(bonus(character, 'skill-athletics')).toBe(3);
        expect(bonus(character, 'skill-crafting')).toBe(2);
    });
});

/* Seguito di QA E1-5: gli effetti che l'app dava diversi dal testo dell'arma. */

const ticksOf = (character: Character, name: string) => listOptionalRollModifiers(character).filter(m => m.source === name);
const groupsOf = (character: Character) => collectSituationalEffects(character).groups.map(g => g.toggle);
const rulesOf = (character: Character, name: string) => getActiveRules(character).filter(r => r.source.kind === 'item' && r.source.name === name);
const noPenalties = calculateConditionPenalties([]);
const italian = (character: Character, name: string, conditions: string[]) => {
    const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
    return formatRollAtoms(conditions, { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) }, name);
};
/** L'arma spostata in un contenitore con la stessa funzione del pannello Equipaggiamento */
const putAway = (character: Character): Character => recalculateCharacter({ ...character, equipment: character.equipment.map(e => movedToSection(e, 'stowed', 'zaino')) });
const invest = (character: Character, name: string): Character => {
    const result = toggleItemInvestment(character, `w-${name}`);
    if (result.status !== 'toggled') throw new Error(result.status);
    return result.character;
};

afterEach(() => clearArmedModifiers());

describe('1. Arco del Giuramento: il +2 vale solo per Seguire Tracce della creatura giurata', () => {
    it('con la creatura giurata scelta, Sopravvivenza non cambia: il +2 è una spunta sul tiro per Seguire Tracce', () => {
        const character = sheet([entry('Oathbow', 'wielded')], ['target:oathbow']);
        expect(bonus(character, 'skill-survival')).toBe(0);
        const ticks = getOptionalRollModifiers(character, 'skill-survival').filter(m => m.source === 'Oathbow');
        expect(ticks.map(m => [m.bonus, m.bonusType, m.conditions])).toEqual([[2, 'circumstance', ['target:oathbow', 'action:track']]]);
        expect(italian(character, 'Oathbow', ticks[0].conditions)).toMatch(/bersaglio è quello giurato.*Seguire Tracce/);
        // la spunta è offerta solo ai tiri di Sopravvivenza
        expect(ticksOf(character, 'Oathbow').flatMap(m => m.selectors)).toEqual(['skill-survival']);
    });

    it('la riga della creatura giurata resta (ne dipendono i danni extra) e da spenta non offre il +2', () => {
        const off = sheet([entry('Oathbow', 'wielded')]);
        expect(groupsOf(off)).toContain('target:oathbow');
        expect(ticksOf(off, 'Oathbow').filter(m => m.selectors.includes('skill-survival'))).toEqual([]);
    });
});

describe('2. Tagliaincantesimi e Ramo Deviante: +4 per un solo incantesimo o un solo attacco', () => {
    it.each([
        ['Spellcutter', 'spellcutter', 'absorb-triggering-spell', 'status', ['ac', 'will', 'reflex', 'fortitude']],
        ['Deflecting Branch', 'deflecting-branch', 'knock-away-ranged-attack', 'circumstance', ['ac']],
    ])('%s: nessuna riga da accendere, solo una spunta sul tiro (anche con la vecchia riga salvata accesa)', (name, oldToggle, condition, type, selectors) => {
        const off = sheet([entry(name, 'wielded')]);
        const saved = sheet([entry(name, 'wielded')], [oldToggle]);
        for (const character of [off, saved]) {
            expect(groupsOf(character)).not.toContain(oldToggle);
            expect(getAC(character, noPenalties)).toBe(getAC(off, noPenalties));
            expect(calculateSavingThrow(character, 'will')).toBe(calculateSavingThrow(off, 'will'));
            for (const selector of selectors) {
                const ticks = getOptionalRollModifiers(character, selector).filter(m => m.source === name);
                expect(ticks.map(m => [m.bonus, m.bonusType, m.conditions])).toEqual([[4, type, [condition]]]);
            }
        }
        for (const lang of [itDict, enDict] as Array<Record<string, string>>) expect(lang[`situational.situation.${condition}`]).toBeTruthy();
        // la condizione si legge: il nome dell'arma non la fa sparire dalla spunta
        expect(italian(off, name, [condition])).toBe((itDict as Record<string, string>)[`situational.situation.${condition}`]);
        // nello zaino non si offre
        expect(ticksOf(putAway(off), name)).toEqual([]);
    });

    it('il tiro salvezza che usa la spunta la consuma', () => {
        const character = sheet([entry('Spellcutter', 'wielded')]);
        const tick = getOptionalRollModifiers(character, 'will').find(m => m.source === 'Spellcutter')!;
        setArmedModifier(tick, true);
        expect(sumArmedModifiers('ac', character.buffs)).toBe(4);
        expect(applyArmedModifiers('will', 10, character.buffs).modifier).toBe(14);
        expect(getArmedModifiers()).toEqual([]);
        expect(applyArmedModifiers('will', 10, character.buffs).modifier).toBe(10);
    });
});

describe('3. «In tuo possesso» / «mentre la porti»: vale anche per l’arma trasportata e non impugnata', () => {
    it('Athame a Spirale: +4 a Medicina in mano, pronto o nello zaino, una volta sola anche con due copie', () => {
        const wielded = sheet([entry('Spiral Athame', 'wielded')]);
        expect(bonus(wielded, 'skill-medicine')).toBe(4);
        expect(bonus(putAway(wielded), 'skill-medicine')).toBe(4);
        expect(bonus(sheet([entry('Spiral Athame', 'stowed')]), 'skill-medicine')).toBe(4);
        const two = sheet([entry('Spiral Athame', 'wielded'), entry('Spiral Athame', 'stowed', { instanceId: 'seconda' })]);
        expect(two.buffs!.filter(b => b.selector === 'skill-medicine').map(b => b.bonus)).toEqual([4]);
    });

    it('Athame a Spirale non impugnato: solo il bonus del possesso, nessun’altra regola dell’arma', () => {
        expect(rulesOf(sheet([entry('Spiral Athame', 'stowed')]), 'Spiral Athame').map(r => r.rule.key)).toEqual(['FlatModifier']);
        expect(rulesOf(sheet([entry('Spiral Athame', 'wielded')]), 'Spiral Athame').length).toBeGreaterThan(1);
    });

    it('un bonus perso se l’arma non c’è più o è un oggetto concesso inattivo', () => {
        expect(bonus(sheet([]), 'skill-medicine')).toBe(0);
        expect(bonus(sheet([entry('Spiral Athame', 'stowed', { grantedInactive: true })]), 'skill-medicine')).toBe(0);
    });

    it.each([
        ['Axe of the Dwarven Lords', 4],
        ['Boughshatter', 4],
        ["Gravedigger's Call", 1],
        ['Soulcutter', 3],
        ['Staff of the Black Desert', 2],
        ['Staff of the Black Desert (Greater)', 2],
        // «una creatura che la impugna o la trasporta»: la penalità a Mentire
        ["Lumber Lord's Axe", -4],
    ])('%s trasportata offre la sua spunta (%i)', (name, value) => {
        const ticks = ticksOf(sheet([entry(name, 'stowed', { runes: { potencyRune: 3 } })]), name);
        expect(ticks.map(m => m.bonus)).toContain(value);
    });

    it('Soulcutter (Heroic) trasportata vale solo da investita, e solo contro gli effetti mentali (il +4 a un’abilità resta di chi la impugna)', () => {
        const name = 'Soulcutter (Heroic)';
        const stowed = sheet([entry(name, 'stowed', { runes: { potencyRune: 3 }, ruleChoices: { skill: 'nature' } })]);
        expect(ticksOf(stowed, name)).toEqual([]);
        const invested = invest(stowed, name);
        expect(ticksOf(invested, name).map(m => m.bonus)).toContain(3);
        expect(bonus(invested, 'skill-nature')).toBe(0);
    });

    it.each(['Fearcutter', 'Kortos Diamond', 'Mattock of the Titans'])('%s chiede di impugnarla (o sguainarla): nello zaino niente', name => {
        expect(rulesOf(sheet([entry(name, 'stowed')]), name)).toEqual([]);
        expect(rulesOf(sheet([entry(name, 'wielded')]), name).length).toBeGreaterThan(0);
    });
});

describe('4. Bastone delle Terre dei Sogni: +1 per Ricordare Conoscenza sulle creature con il tratto sogno', () => {
    it.each(['Staff of the Dreamlands', 'Staff of the Dreamlands (Greater)', 'Staff of the Dreamlands (Major)'])('%s impugnato: spunta sul tiro, senza la riga delle Terre dei Sogni', name => {
        const character = sheet([entry(name, 'wielded')]);
        const ticks = getOptionalRollModifiers(character, 'skill-occultism').filter(m => m.source === name);
        expect(ticks.map(m => [m.bonus, m.bonusType, m.conditions])).toEqual([[1, 'circumstance', ['action:recall-knowledge', 'target:trait:dream']]]);
        expect(italian(character, name, ticks[0].conditions)).toMatch(/Ricordare Conoscenza.*Sogno/i);
        expect(bonus(character, 'skill-occultism')).toBe(0);
        expect(bonus(character, 'skill-survival')).toBe(0);
        expect(ticksOf(sheet([entry(name, 'stowed')]), name)).toEqual([]);
        // la riga delle Terre dei Sogni continua a dare il suo +1 a Sopravvivenza
        expect(bonus(sheet([entry(name, 'wielded')], ['terrain:dreamlands']), 'skill-survival')).toBe(1);
    });
});

describe('il nome approvato dall’utente il 2026-11-27: «Bastone delle Terre dei Sogni»', () => {
    it.each([
        ['Staff of the Dreamlands', 'Bastone delle Terre dei Sogni'],
        ['Staff of the Dreamlands (Greater)', 'Bastone delle Terre dei Sogni (Superiore)'],
        ['Staff of the Dreamlands (Major)', 'Bastone delle Terre dei Sogni (Maggiore)'],
    ])('%s è «%s», anche sulle spunte', (name, italianName) => {
        expect(localizeSourceByKind('item', name, 'it')).toBe(italianName);
        expect(ticksOf(sheet([entry(name, 'wielded')]), name).map(m => m.nameIt)).toEqual([italianName]);
    });

    it('nei testi italiani degli oggetti il nome vecchio non c’è più, né come luogo', () => {
        const texts = JSON.stringify([equipmentIt, equipmentCombatIt]);
        expect(texts.match(/regn[io] d(?:el|ei) sogn[oi]/gi)).toBeNull();
        expect(texts).toContain('Bastone delle Terre dei Sogni');
    });
});

describe('Shadowpiercer: Prosciugato 4 e Infiacchito 4 al fedele di Zon-Kuthon, impugnata o trasportata', () => {
    const faithful = (name: string) => ({ deityId: getDeities().find(d => d.name === name)!.id });
    const holder = (deity: string, carry: Carry) => recalculateCharacter({ ...sheet([entry('Shadowpiercer', carry)]), ...faithful(deity) } as Character);
    const conditions = (character: Character) => getEffectiveConditions(character).map(c => `${c.id} ${c.value}`).sort();

    it.each<Carry>(['wielded', 'stowed'])('%s: le condizioni ci sono e i PF massimi calano', carry => {
        const cursed = holder('Zon-Kuthon', carry);
        expect(conditions(cursed)).toEqual(['drained 4', 'enfeebled 4']);
        expect(cursed.hitPoints.max).toBeLessThan(holder('Sarenrae', carry).hitPoints.max);
    });

    it('un’altra divinità, o nessuna: niente', () => {
        expect(conditions(holder('Sarenrae', 'stowed'))).toEqual([]);
        expect(conditions(sheet([entry('Shadowpiercer', 'stowed')]))).toEqual([]);
    });
});

describe('«Doppio Colpo Velenoso» (approvato dall’utente il 2026-11-27)', () => {
    it('la riga e il «solo se:» delle Fasce dell’Anfisbena hanno il nome approvato', () => {
        expect(rollOptionToggleName('twin-venom-strike', 'it')).toBe('Fasce alle Mani dell\'Anfisbena – Doppio Colpo Velenoso');
        expect(rollOptionToggleName('twin-venom-strike', 'en')).toBe('Amphisbaena Handwraps - Twin Venom Strike');
        const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
        expect(formatRollAtoms(['twin-venom-strike'], { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) })).toBe('Doppio Colpo Velenoso');
    });

    it('la descrizione italiana chiama l’attivazione allo stesso modo', () => {
        const texts = JSON.stringify([equipmentIt, equipmentCombatIt]);
        expect(texts).toContain('Doppio Colpo Velenoso');
        expect(texts).not.toContain('Colpo Doppio Velenoso');
    });
});

describe('5. Armi indossate e non impugnate', () => {
    const worn = (name: string): Character => {
        const ready = sheet([entry(name, 'stowed', { containerId: undefined })]);
        return invest(recalculateCharacter({ ...ready, equipment: ready.equipment.map(e => movedToSection(e, 'worn')) }), name);
    };

    it('Fasce del Drago indossate e investite: +4 ad Atletica per Afferrare o Spingere', () => {
        const ticks = ticksOf(worn('Dragon Handwraps'), 'Dragon Handwraps');
        expect(ticks.map(m => [m.bonus, m.conditions])).toEqual([[4, ['action:grapple', 'action:shove']]]);
    });

    it('Fasce dell’Anfisbena indossate e investite: la riga del Doppio Colpo Velenoso', () => {
        expect(groupsOf(worn('Amphisbaena Handwraps'))).toContain('twin-venom-strike');
    });

    it.each(['Scalding Gauntlets', 'Scalding Gauntlets (Greater)', 'Mageslayer'])('%s: il testo dice «mentre indossi», le regole valgono anche da indossata', name => {
        const data = weapon(name);
        const equipped = data.traits.includes('invested') ? worn(name) : sheet([entry(name, 'stowed', { containerId: undefined, worn: true })]);
        const key = name === 'Mageslayer' ? 'Resistance' : 'Note';
        expect(rulesOf(equipped, name).map(r => r.rule.key)).toContain(key);
        // nello zaino no
        expect(rulesOf(sheet([entry(name, 'stowed', { invested: false })]), name).map(r => r.rule.key)).not.toContain(key);
    });

    it('un’arma da tenere in mano, solo indossata (alla cintura), non dà i bonus di quando la impugni', () => {
        expect(bonus(sheet([entry('Mattock of the Titans', 'stowed', { containerId: undefined, worn: true })]), 'skill-athletics')).toBe(0);
    });

    it('Fasce solo trasportate, non indossate: niente', () => {
        expect(rulesOf(sheet([entry('Dragon Handwraps', 'stowed')]), 'Dragon Handwraps')).toEqual([]);
    });
});

describe('6. Un’arma con il tratto investito non investita non offre spunte né righe', () => {
    it.each(['Fiendbreaker (Heroic)', 'Soulcutter (Heroic)', 'Whispering Staff', 'Dragon Handwraps', 'Amphisbaena Handwraps'])('%s', name => {
        const plain = sheet([entry(name, 'wielded', { runes: { potencyRune: 3 } })]);
        expect(ticksOf(plain, name)).toEqual([]);
        expect(rulesOf(plain, name)).toEqual([]);
        expect(rulesOf(invest(plain, name), name).length).toBeGreaterThan(0);
    });
});

/* Guardia sul catalogo: ogni modificatore di un'arma che la scheda può applicare da sola (senza condizioni, o con le sole spunte
 * dell'arma) e che non riguarda i suoi Colpi diventa un bonus quando l'arma è in uso e le spunte sono accese */
describe('guardia: i modificatori delle armi sulla scheda', () => {
    /** Regole del catalogo con una formula sulla runa: valgono 0 senza runa, quindi si provano con una runa +3 */
    const runes = { potencyRune: 3 };

    it('tutte le armi del catalogo', () => {
        const missing: string[] = [];
        const twice: string[] = [];
        let checked = 0;
        for (const item of getWeapons()) {
            const rules = (item.rules ?? []) as Array<Record<string, unknown>>;
            const switches = rules.filter(r => r.key === 'RollOption' && r.toggleable === true).map(r => String(r.option));
            const applicable = rules.filter(r => r.key === 'FlatModifier'
                && getRuleSelectors(r.selector).some(s => mapEquipmentSelector(s))
                && (r.predicate === undefined || (Array.isArray(r.predicate) && r.predicate.every(atom => typeof atom === 'string' && switches.includes(atom)))));
            if (applicable.length === 0) continue;
            const invested = item.traits.includes('invested');
            const character = sheet([{ ...entry(item.name, 'wielded', { runes }), ...(invested ? { invested: true } : {}) }],
                applicable.flatMap(r => (r.predicate as string[] | undefined) ?? []));
            const ticks = [...listOptionalRollModifiers(character), ...listOptionalRollModifiers(character, { forStrike: true })].filter(m => m.source === item.name);
            for (const rule of applicable) {
                for (const selector of getRuleSelectors(rule.selector).map(mapEquipmentSelector)) {
                    if (!selector) continue;
                    checked++;
                    const buffs = character.buffs!.filter(b => b.selector === selector && b.source === `equipment:${item.name}`);
                    if (buffs.length === 0) missing.push(`${item.name}: ${selector}`);
                    if (buffs.length > 1) twice.push(`${item.name}: ${selector} (${buffs.length} bonus)`);
                    // lo stesso numero offerto anche come spunta sul tiro si sommerebbe una seconda volta
                    if (ticks.some(m => m.selectors.some(s => mapEquipmentSelector(s) === selector))) twice.push(`${item.name}: ${selector} (bonus e spunta sul tiro)`);
                }
            }
        }
        expect([...new Set(missing)]).toEqual([]);
        expect([...new Set(twice)]).toEqual([]);
        expect(checked).toBeGreaterThan(10);
    }, 60000);
});
