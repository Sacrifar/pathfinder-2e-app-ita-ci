/**
 * Divine Castigation (Chierico, livello 1, Player Core): «When you cast a harm or heal spell, you can add your holy or unholy trait to it. If you do, the spell
 * deals damage to creatures with the opposing trait, even if it wouldn't normally damage them. The spell deals spirit damage when used this way.» Nei dati:
 * RollOption `divine-castigation` (toggleable, `placement: spellcasting`) + ItemAlteration (tratto holy/unholy) + DamageAlteration `damage-type` -> `spirit`,
 * tutto con predicato `self:trait:holy|unholy` e `item:slug:harm|heal`. Sulla scheda: la stessa scelta per incantesimo del Spell Trickster (spellModifications.ts),
 * una per Harm e una per Heal, che resta finché la si cambia; con la scelta accesa il ramo DANNO diventa spirito, il ramo CURA non cambia.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getFeatById, getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellVariant } from './spellVariants';
import { formatResolvedSpellDamage, resolveSpellDamage } from './spellRollModifiers';
import { getActiveSpellModification, getSpellModificationsFor, setSpellModification, SPELL_MODIFICATIONS } from './spellModifications';

const SLUG = 'divine-castigation';
const spell = (name: string) => getSpells().find(s => s.name === name && s.rank === 1)!;
const feat = (level = 1, id?: string) => ({ featId: id ?? getFeatById(SLUG)!.rawId!, level, source: 'class' as const, slotType: 'class' as const });
const cleric = (over: Partial<Character> = {}, level = 5): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, deityId: 'deity-abraxas', feats: [feat()], ...over,
    } as Character);
const withChoice = (c: Character, ...names: string[]): Character => names.reduce((acc, n) => setSpellModification(acc, spell(n), SLUG), c);

/** Danno e cura di Harm / Heal alle azioni e al rango dati, come la riga e il tiro: variante -> resolveSpellDamage */
function resolved(c: Character, name: 'Harm' | 'Heal', actions: number, rank: number, buff = 0) {
    const s = spell(name);
    const variant = getSpellVariant(s, actions, rank); // dal rango base dell'incantesimo, innalzato al rango dato
    const char = buff ? { ...c, buffs: [{ id: 'b', name: 'Buff', bonus: buff, type: 'status', selector: 'damage' }] } as Character : c;
    return resolveSpellDamage(char, s, variant.damage, rank, variant.extraHealing ?? 0);
}

describe('Divine Castigation: il tipo di danno del ramo danno diventa spirito', () => {
    it('senza la scelta Harm resta void e Heal vitality (riferimento)', () => {
        const c = cleric();
        expect(resolved(c, 'Harm', 1, 1).damage).toBe('1d8 void');
        expect(resolved(c, 'Heal', 1, 1).damage).toBe('1d8 vitality');
    });
    it.each([['Harm', 'void'], ['Heal', 'vitality']] as const)('%s: 1, 2 e 3 azioni, base e innalzata (rango 3): il danno è spirito, la cura non cambia', (name, oldType) => {
        const plain = cleric();
        const on = withChoice(plain, 'Harm', 'Heal');
        for (const rank of [1, 3]) {
            for (const actions of [1, 2, 3]) {
                const before = resolved(plain, name, actions, rank);
                const after = resolved(on, name, actions, rank);
                expect(before.damage, `${name} ${actions}a r${rank} prima`).toBe(`${rank}d8 ${oldType}`);
                expect(after.damage, `${name} ${actions}a r${rank} dopo`).toBe(`${rank}d8 spirit`);
                expect(after.healing, `${name} ${actions}a r${rank}: la cura non cambia`).toBe(before.healing);
                // la cura a 2 azioni ha i suoi +8 per rango sopra il proprio (Harm/Heal rango 1: +8 a rango 1, +24 a rango 3), mai spirito
                expect(after.healing).toBe(actions === 2 ? `${rank}d8+${8 * rank} ${oldType}` : `${rank}d8 ${oldType}`);
            }
        }
    });
    it('un bonus ai danni sempre attivo va al ramo danno spirito, non alla cura', () => {
        const on = withChoice(cleric(), 'Heal');
        const r = resolved(on, 'Heal', 1, 1, 2);
        expect(r.damage).toBe('1d8+2 spirit');
        expect(r.healing).toBe('1d8 vitality');
    });
    it('una scelta su Harm non cambia Heal e viceversa (una scelta per incantesimo)', () => {
        const onlyHarm = withChoice(cleric(), 'Harm');
        expect(resolved(onlyHarm, 'Harm', 1, 1).damage).toBe('1d8 spirit');
        expect(resolved(onlyHarm, 'Heal', 1, 1).damage).toBe('1d8 vitality');
    });
    it('colonna Danni: con la scelta accesa il ramo cura (tipo diverso) ha la sua etichetta, mai un «void» / «vitality» senza nome; senza scelta resta una sola formula', () => {
        const same = (f: string) => f;
        const col = (c: Character, name: 'Harm' | 'Heal') => formatResolvedSpellDamage(resolved(c, name, 1, 6), same, 'Danni', '', 'Cura');
        const plain = cleric();
        const on = withChoice(plain, 'Harm', 'Heal');
        expect(col(plain, 'Harm')).toBe('6d8 void');
        expect(col(on, 'Harm')).toBe('Cura: 6d8 void · Danni: 6d8 spirit');
        expect(col(on, 'Heal')).toBe('Cura: 6d8 vitality · Danni: 6d8 spirit');
        // il tipo del tiro è lo stesso della colonna
        expect(resolved(on, 'Harm', 1, 6).damage).toBe('6d8 spirit');
        // senza etichetta (chiamanti vecchi) il formato non cambia
        expect(formatResolvedSpellDamage(resolved(on, 'Harm', 1, 6), same, 'Danni')).toBe('6d8 void · Danni: 6d8 spirit');
    });
    it('un altro incantesimo non è toccato', () => {
        const c = cleric();
        expect(getSpellModificationsFor(c, { name: 'Fireball' })).toEqual([]);
        expect(resolveSpellDamage(withChoice(c, 'Harm'), { name: 'Fireball' }, '6d6 fire', 3).damage).toBe('6d6 fire');
    });
});

describe('Divine Castigation: quando il selettore c\'è', () => {
    it('con il talento e un tratto (Chierico unholy per divinità): una modifica per Harm e per Heal, col tratto aggiunto e il tipo dai dati', () => {
        const c = cleric();
        for (const name of ['Harm', 'Heal']) {
            const mods = getSpellModificationsFor(c, spell(name));
            expect(mods.map(m => m.feat), name).toEqual([SLUG]);
            expect(mods[0].addsTrait).toBe('unholy');
            expect(mods[0].damageType).toBe('spirit');
            expect(mods[0].changesDice).toBe(false);
        }
    });
    it('il tratto è quello del personaggio: sacro per una divinità che lo ammette e scelto', () => {
        const holy = cleric({ deityId: 'deity-sarenrae', sanctification: 'holy' });
        expect(getSpellModificationsFor(holy, spell('Heal'))[0].addsTrait).toBe('holy');
    });
    it('senza tratto sacro/sacrilego (divinità con scelta «nessuno», o nessuna divinità) niente selettore, e una scelta vecchia non cambia il danno', () => {
        for (const over of [{ deityId: 'deity-abadar', sanctification: 'none' as const }, { deityId: 'deity-abadar' }, { deityId: undefined }]) {
            const none = cleric(over as Partial<Character>);
            expect(getSpellModificationsFor(none, spell('Harm')), JSON.stringify(over)).toEqual([]);
            expect(setSpellModification(none, spell('Harm'), SLUG)).toBe(none); // non si può scegliere
            const stale = { ...none, spellModification: { harm: SLUG } } as Character;
            expect(getActiveSpellModification(stale, spell('Harm'))).toBeUndefined();
            expect(resolved(stale, 'Harm', 1, 1).damage).toBe('1d8 void');
        }
    });
    it('senza il talento niente selettore e la scelta salvata non conta', () => {
        const noFeat = cleric({ feats: [] });
        expect(getSpellModificationsFor(noFeat, spell('Harm'))).toEqual([]);
        expect(resolved({ ...noFeat, spellModification: { harm: SLUG } } as Character, 'Harm', 1, 1).damage).toBe('1d8 void');
    });
    it('invariante del builder: il talento preso a un livello sopra quello del personaggio non conta e torna salendo; la scelta resta salvata', () => {
        const late = cleric({ feats: [feat(7)] }, 5);
        expect(getSpellModificationsFor(late, spell('Harm'))).toEqual([]);
        const chosen = { ...late, spellModification: { harm: SLUG } } as Character;
        expect(resolved(chosen, 'Harm', 1, 1).damage).toBe('1d8 void');
        const risen = { ...chosen, level: 7 } as Character;
        expect(getActiveSpellModification(risen, spell('Harm'))?.feat).toBe(SLUG);
        expect(resolved(risen, 'Harm', 1, 1).damage).toBe('1d8 spirit');
        expect(risen.spellModification).toEqual({ harm: SLUG });
    });
    it('il talento si riconosce salvato per slug e per _id Foundry (preso dai dati)', () => {
        const rawId = getFeatById(SLUG)!.rawId!;
        expect(rawId).not.toBe(SLUG);
        for (const id of [SLUG, rawId]) {
            const c = withChoice(cleric({ feats: [feat(1, id)] }), 'Harm');
            expect(resolved(c, 'Harm', 1, 1).damage, id).toBe('1d8 spirit');
        }
    });
    it('«Normale» toglie la scelta e il danno torna void', () => {
        const on = withChoice(cleric(), 'Harm');
        const off = setSpellModification(on, spell('Harm'), undefined);
        expect(off.spellModification).toBeUndefined();
        expect(resolved(off, 'Harm', 1, 1).damage).toBe('1d8 void');
    });
});

describe('Divine Castigation: legata ai dati e all\'audit', () => {
    it('il tipo spirito viene dalla DamageAlteration `damage-type` del talento, e i due incantesimi sono quelli dei predicati `item:slug`', () => {
        const rules = (getFeats().find(f => f.id === SLUG)!.rules ?? []) as Array<{ key?: string; property?: string; value?: string; predicate?: unknown }>;
        const alteration = rules.find(r => r.key === 'DamageAlteration' && r.property === 'damage-type');
        expect(alteration?.value).toBe('spirit');
        const slugs = new Set([...JSON.stringify(alteration?.predicate).matchAll(/item:slug:([a-z-]+)/g)].map(m => m[1]));
        expect([...slugs].sort()).toEqual(['harm', 'heal']);
    });
    it('la tabella Spell Trickster non cambia (25 voci): Castigazione sta in una tabella a parte', () => {
        expect(SPELL_MODIFICATIONS).toHaveLength(25);
        expect(SPELL_MODIFICATIONS.some(m => m.feat === SLUG)).toBe(false);
    });
    it('la riga dell\'audit toggle dice dove è gestita (spellModifications.ts)', () => {
        const text = readFileSync('src/utils/situationalToggleCoverage.audit.test.ts', 'utf8');
        const row = text.split('\n').find(l => l.includes(`'${SLUG}|${SLUG}'`)) ?? '';
        expect(row).toMatch(/gestito altrove \(src\/utils\/spellModifications\.ts/);
    });
});
