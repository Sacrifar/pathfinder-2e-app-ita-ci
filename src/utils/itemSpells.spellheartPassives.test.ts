/**
 * Benefici passivi «Armor / Weapon» dei cuori incantati: valgono solo sull'oggetto che ospita il cuore, e solo se è indossato o impugnato.
 * Le attese sono scritte a mano dal testo degli oggetti.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellheartBenefit, SPELLHEART_NOT_APPLIED } from '../data/spellheartBenefits';
import { recalculateCharacter } from './characterRecalculator';
import { getBulkLimitAddends } from './equipmentRules';
import { listOptionalRollModifiers } from './situationalEffects';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getElementalRuneDisplays } from './damageBreakdown';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { getEffectLibrary } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { en } from '../i18n/en';
import { it as itStrings } from '../i18n/it';
import { localizeDefenseType } from './defenseTypeLabel';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const wielded = (name: string) => item(name, { wielded: { hands: 1 } });
const on = (name: string, host: string) => item(name, { affixedTo: `i-${host}` });
const armorId = (name: string) => getArmor().find(a => a.name === name)!.id;

const build = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character =>
    // un mago: nessuna specializzazione d'armatura che aggiunga resistenze sue
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 15, equipment, ...extra } as Character);
/** Cuore applicato all'armatura indossata: di cuoio, o di maglia per quelli che vogliono il metallo */
const METAL_HEARTS = /^(Five-Feather Wreath|Spiny Lodestone)/;
const inArmor = (heart: string, armor = METAL_HEARTS.test(heart) ? 'Chain Mail' : 'Leather Armor') =>
    build([item(armor, { worn: true }), on(heart, armor)], { equippedArmor: armorId(armor), equippedArmorInstanceId: `i-${armor}` });
const inWeapon = (heart: string, weapon = 'Longsword') => build([wielded(weapon), on(heart, weapon)]);

const resistances = (c: Character) => (c.resistances ?? []).map(r => [r.type, r.value]);
const buffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('equipment:')).map(b => [b.selector, b.bonus, b.type]);
const rollOptions = (c: Character, source: string) => listOptionalRollModifiers(c).filter(m => m.source === source).map(m => ({ bonus: m.bonus, selectors: m.selectors, conditions: m.conditions }));
const strike = (c: Character, weapon: string) => buildWeaponStrikeView(c, getWeapons().find(w => w.name === weapon)!, c.equipment.find(e => e.name === weapon)!, false, () => '');

describe('cuori incantati: il beneficio di armatura', () => {
    it('Stella Fiammeggiante: resistenza al fuoco secondo la versione, sull\'armatura indossata', () => {
        expect(resistances(inArmor('Flaming Star'))).toEqual([['fire', 2]]);
        expect(resistances(inArmor('Flaming Star (Greater)'))).toEqual([['fire', 5]]);
        expect(resistances(inArmor('Flaming Star (Major)'))).toEqual([['fire', 10]]);
    });

    it('niente senza ospite, con l\'armatura non indossata o applicato a un\'arma', () => {
        expect(resistances(build([item('Leather Armor', { worn: true }), item('Flaming Star')], { equippedArmor: armorId('Leather Armor') }))).toEqual([]);
        // Un cuore che vuole il metallo su un'armatura di cuoio non è applicato
        expect(resistances(inArmor('Spiny Lodestone', 'Leather Armor'))).toEqual([]);
        expect(resistances(build([item('Leather Armor'), on('Flaming Star', 'Leather Armor')]))).toEqual([]);
        expect(resistances(inWeapon('Flaming Star'))).toEqual([]);
    });

    it('Magnetite Spinosa (Maggiore): +2 di oggetto ad Atletica e resistenza 10 ai danni non letali', () => {
        const c = inArmor('Spiny Lodestone (Major)');
        expect(buffs(c)).toContainEqual(['skill-athletics', 2, 'item']);
        // una volta sola, da qualunque lettore dei rule element
        expect((c.buffs ?? []).filter(b => b.selector === 'skill-athletics')).toHaveLength(1);
        // Medaglione della Desolazione (Maggiore): oltre al +4, il fallimento critico contro le emozioni diventa fallimento
        expect(listOptionalRollModifiers(inArmor('Desolation Locket (Major)')).filter(m => m.source === 'Desolation Locket (Major)')).toHaveLength(2);
        expect(resistances(c)).toEqual([['nonlethal damage', 10]]);
    });

    it('Campanella Allegra: il +1 ai tiri salvezza contro le emozioni è una casella sul tiro, non un bonus fisso', () => {
        const c = inArmor('Cheery Chime');
        expect(buffs(c).filter(b => String(b[0]).startsWith('save') || b[0] === 'all-saves')).toEqual([]);
        expect(rollOptions(c, 'Cheery Chime')).toEqual([{ bonus: 1, selectors: ['all-saves'], conditions: ['item:trait:emotion'] }]);
    });

    it('Mano Soccorritrice (Superiore): +2 ai limiti di Ingombro', () => {
        expect(getBulkLimitAddends(inArmor('Helping Hand (Greater)'))).toEqual({ encumberedAfter: 2, max: 2 });
        expect(getBulkLimitAddends(inWeapon('Helping Hand (Greater)'))).toEqual({ encumberedAfter: 0, max: 0 });
    });

    it('Punta Saurica (Maggiore): olfatto preciso a 18 m', () => {
        expect((inArmor('Saurian Spike (Major)').senseDetails ?? []).find(s => s.type === 'scent')).toMatchObject({ acuity: 'precise', range: 60 });
    });

    it('le resistenze a parole hanno il nome italiano', () => {
        const names = ['All-Seeing Eye', 'Five-Feather Wreath', 'Hydrating Pinwheel', 'Pickled Demon Tongue', 'Perfect Droplet', 'Sanguine Fang', 'Spiny Lodestone', 'Warding Statuette']
            .flatMap(heart => (inArmor(heart).resistances ?? []).map(r => [r.type, localizeDefenseType(r.type, k => itStrings[k] ?? k, 'it'), localizeDefenseType(r.type, k => en[k] ?? k, 'en')]));
        expect(names.map(n => n[1])).toEqual([
            'Danni da effetti illusione', 'Danni da caduta', 'Danni persistenti da acido', 'Danni persistenti da fuoco', 'Acido', 'Tutti i danni dai demoni',
            'Tutti i danni dalle creature e dalle capacità con il tratto acqua', 'Sanguinamento persistente', 'Danni non letali', 'Attacchi con armi a distanza',
        ]);
        for (const [type, , english] of names) expect(english, type).not.toContain('defense.');
    });
});

describe('cuori incantati: il beneficio di arma', () => {
    it('Piuma di Jyoti: la runa Vitalizzante vale sui Colpi di quell\'arma, senza finire tra le rune incise', () => {
        const c = build([wielded('Longsword'), wielded('Dagger'), on('Jyoti\'s Feather', 'Longsword')]);
        expect(strike(c, 'Longsword').weaponRunes?.propertyRunes).toEqual(['vitalizing']);
        expect(strike(c, 'Dagger').weaponRunes?.propertyRunes ?? []).toEqual([]);
        expect((c.equipment.find(e => e.name === 'Longsword') as { runes?: unknown }).runes).toBeUndefined();
        expect(strike(inWeapon('Jyoti\'s Feather (Major)'), 'Longsword').weaponRunes?.propertyRunes).toEqual(['vitalizingGreater']);
        // Il danno della Vitalizzante è persistente: nessuna spunta sulla card, un tiro a parte (con ×2 e ×3) solo sui Colpi di quell'arma, 2d6 con il cuore maggiore
        const card = getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => i.name === 'Longsword')!, { language: 'it', t: k => itStrings[k] ?? k });
        expect(getElementalRuneDisplays(card.damageBreakdown, [])).toEqual([]);
        const persistent = (sheet: Character, weapon: string) => persistentStrikeButtons(strike(sheet, weapon).view.optionalModifiers ?? []).map(b => `${b.kind} ${b.formula} ${b.damageType}`);
        expect(persistent(c, 'Longsword')).toEqual(['base 1d6 vitality', 'critical 1d6 vitality', 'triple 1d6 vitality']);
        expect(persistent(c, 'Dagger')).toEqual([]);
        expect(persistent(inWeapon('Jyoti\'s Feather (Major)'), 'Longsword')[0]).toBe('base 2d6 vitality');
    });

    it('Maniglia Fantasmagorica (Superiore): sul critico di quell\'arma il bersaglio è Accecato', () => {
        const notes = strike(inWeapon('Phantasmal Doorknob (Greater)'), 'Longsword').view.outcomeNotes ?? [];
        expect(notes.map(n => [n.outcomes, n.textIt])).toEqual([[['criticalSuccess'], 'Colpo critico: il bersaglio è Accecato fino alla fine del suo prossimo turno, poi è temporaneamente immune a questo accecamento per 24 ore.']]);
        expect(strike(build([wielded('Longsword'), item('Phantasmal Doorknob (Greater)')]), 'Longsword').view.outcomeNotes).toBeUndefined();
    });

    it('con l\'effetto di libreria acceso sulla stessa arma la nota resta una', () => {
        const c = inWeapon('Phantasmal Doorknob (Greater)');
        const def = getEffectLibrary().find(e => e.name === 'Phantasmal Doorknob - Weapon')!;
        const choices: Record<string, string> = { ...defaultEffectChoices(def), 'phantasmal-doorknob': 'Compendium.pf2e.equipment-srd.Item.Phantasmal Doorknob (Greater)' };
        for (const choice of def.choices) if (choice.weapon) choices[choice.flag] = 'i-Longsword';
        const withEffect = recalculateCharacter({ ...c, activeEffects: [createActiveEffect(def, 'fx', { choices })] });
        const strikeItem = getEquippedStrikeItems(withEffect, getWeapons()).find(i => i.name === 'Longsword')!;
        const view = buildWeaponStrikeView(withEffect, strikeItem.weaponData, strikeItem as unknown as EquippedItem, false, () => '').view;
        expect((view.outcomeNotes ?? []).map(n => n.text)).toHaveLength(1);
    });

    it('Sigillo del Signore delle Bestie: sull\'arma da mischia il bonus a Sbilanciare; su quella a distanza niente di automatico', () => {
        expect(rollOptions(inWeapon('Beastmaster\'s Sigil (Major)'), 'Beastmaster\'s Sigil (Major)')).toEqual([{ bonus: 2, selectors: ['skill-athletics'], conditions: ['action:trip'] }]);
        // Treasure Vault p. 124: un'arma da mischia da lancio prende il beneficio da mischia
        expect(rollOptions(inWeapon('Beastmaster\'s Sigil (Major)', 'Dagger'), 'Beastmaster\'s Sigil (Major)')).toEqual([{ bonus: 2, selectors: ['skill-athletics'], conditions: ['action:trip'] }]);
        const ranged = inWeapon('Beastmaster\'s Sigil (Major)', 'Shortbow');
        expect(rollOptions(ranged, 'Beastmaster\'s Sigil (Major)')).toEqual([]);
        expect(strike(ranged, 'Shortbow').view.outcomeNotes).toBeUndefined();
    });
});

describe('cuori incantati: nessun beneficio passivo dimenticato', () => {
    const paragraphs = () => getGear().filter(g => g.traits.includes('spellheart')).flatMap(heart =>
        [...heart.rawDescription!.matchAll(/<strong>\s*(Armor|Weapon|Melee Weapon|Ranged Weapon)\s*<\/strong>([\s\S]*?)<\/li>/g)].map(m => {
            const text = m[2].replace(/@UUID\[[^\]]*?\.Item\.([^\]]+)\]/g, '$1').replace(/<[^>]+>/g, '').trim();
            const part = m[1] === 'Armor' ? 'armor' : m[1] === 'Melee Weapon' ? 'melee' : m[1] === 'Ranged Weapon' ? 'ranged' : 'weapon';
            // Un beneficio che parte da «Dopo aver lanciato…» non è passivo: lo accende l'attivazione
            return { name: heart.name, part: part as 'armor' | 'weapon' | 'melee' | 'ranged', text, activated: /^(\([^)]*\)\s*)?(After |When you cast)/.test(text) };
        }));

    it('ogni beneficio sempre attivo è nella tabella o ha il suo motivo; nessun altro è nella tabella', () => {
        const all = paragraphs();
        expect(all.length).toBeGreaterThan(240);
        const problems: string[] = [];
        for (const p of all) {
            const family = p.name.replace(/ \((Greater|Major)\)$/, '');
            const applied = !!getSpellheartBenefit(p.name, p.part);
            const reason = SPELLHEART_NOT_APPLIED[family]?.[p.part];
            if (p.activated) { if (applied || reason) problems.push(`${p.name} ${p.part}: si accende con l'attivazione, non va nella tabella`); }
            else if (applied === !!reason) problems.push(`${p.name} ${p.part}: ${applied ? 'applicato e anche escluso' : 'manca'}`);
        }
        expect(problems).toEqual([]);
    });

    it('i numeri della tabella sono quelli scritti nel testo', () => {
        const problems: string[] = [];
        for (const p of paragraphs()) {
            const benefit = getSpellheartBenefit(p.name, p.part);
            for (const rule of benefit?.rules ?? []) {
                const n = (rule.value ?? rule.range) as number | undefined;
                if (typeof n === 'number' && !new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p.text)) problems.push(`${p.name} ${p.part}: ${String(rule.key)} ${n} non è nel testo`);
            }
        }
        expect(problems).toEqual([]);
    });
});
