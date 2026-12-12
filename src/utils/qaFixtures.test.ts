/**
 * Fixture QA `scripts/qa/fixtures/Q*.json` (lista QA «Seguiti finali 2», docs/report/sf2-qa-fixture.md).
 *
 * Per ogni specifica di `__fixtures__/qaFixtures*.ts`:
 *  1. il file salvato e' IDENTICO a quello rigenerato dalla specifica (`QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts` lo riscrive);
 *  2. e' gia' ASSESTATO: un PG seminato nel browser non viene ricalcolato all'apertura, quindi `recalculateCharacter(migrateCharacter(file))` deve dare
 *     lo stesso personaggio (date escluse): se no, il browser mostrerebbe numeri vecchi;
 *  3. i talenti chiave sono davvero EFFETTIVI (`getEffectiveFeats`: attivi e al livello giusto); quelli dichiarati `inactive` (archetipo senza
 *     Archetipo Gratuito, sopra il livello) NON lo sono cosi' come salvati e lo diventano con lo stato che li accende;
 *  4. i numeri chiave della specifica (`check`), presi dai report e dalla lista QA, non dall'output del costruttore.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter } from '../types/character';
import type { Character } from '../types/character';
import { ancestries, backgrounds, getHeritagesForAncestry } from '../data';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { getHandsFreeCounts } from './handsFree';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveFeats } from './featSlotUsage';
import { parseGrantedItems } from './featChoiceParsing';
import { resolveGrantedFeat } from './originGrants';
import { buildQaFixture, qaFeat, qaFeatIs, qaSpellId } from './__fixtures__/qaFixtureBuilder';
import { QA_SPECS } from './__fixtures__/qaFixtures';

/** PF per livello di classe e PF di stirpe dalle tabelle del manuale (indipendenti dal ricalcolo) */
const HP_CLASS: Record<string, number> = {
    Fighter: 10, Barbarian: 12, Monk: 10, Rogue: 8, Champion: 10, Ranger: 10, Swashbuckler: 10, Exemplar: 10, Guardian: 12, Wizard: 6, Sorcerer: 6, Witch: 6, Psychic: 6,
    Bard: 8, Cleric: 8, Druid: 8, Alchemist: 8, Inventor: 8, Investigator: 8, Commander: 8, Thaumaturge: 8, Oracle: 8, Gunslinger: 8, Animist: 8, Kineticist: 8, Runesmith: 8, Summoner: 10,
};
const HP_ANCESTRY: Record<string, number> = { Kitsune: 8, Leshy: 8, Automaton: 8, Sprite: 6, Human: 8, Dwarf: 10, Elf: 6, Goblin: 6, Ratfolk: 6, Kobold: 6, Hobgoblin: 8, Minotaur: 10, Tengu: 6, Lizardfolk: 8, Nagaji: 10, Dragonet: 8, Orc: 10, Halfling: 6, Goloma: 8, Kholo: 8, Android: 8 };

const DIR = join(process.cwd(), 'scripts', 'qa', 'fixtures');
const WRITE = process.env.QA_FIXTURES_WRITE === '1';
const serialize = (c: Character) => JSON.stringify(c, null, 2) + '\n';
const stripDates = (c: Character) => JSON.parse(JSON.stringify({ ...c, createdAt: undefined, updatedAt: undefined }));
const effectiveNames = (c: Character) => new Set(getEffectiveFeats(c).map(f => getFeatById(f.featId)?.name ?? f.featId));

/**
 * Cosa la specifica dichiara e il personaggio salvato NON ha. Si confrontano i NOMI (non il livello): stirpe, retaggio, background, ogni talento di `feats`
 * (non tolto da `removeFeats`), ogni oggetto di `items` e ogni incantesimo di `spells`. Le specifiche con `base` ereditano stirpe/background dalla base.
 */
function declaredContentMissing(spec: (typeof QA_SPECS)[number], c: Character): string[] {
    const out: string[] = [];
    if (!spec.base) {
        const ancestry = ancestries.find(a => a.name === (spec.ancestry ?? 'Human'));
        if (!ancestry || c.ancestryId !== ancestry.id) out.push(`stirpe ${spec.ancestry ?? 'Human'}`);
        if (spec.heritage) {
            const h = ancestry ? getHeritagesForAncestry(ancestry.id).find(x => x.name === spec.heritage) : undefined;
            if (!h || c.heritageId !== h.id) out.push(`retaggio ${spec.heritage}`);
        }
        const bg = backgrounds.find(b => b.name === (spec.background ?? 'Acolyte'));
        if (!bg || c.backgroundId !== bg.id) out.push(`background ${spec.background ?? 'Acolyte'}`);
    }
    for (const f of spec.feats ?? []) if (!c.feats.some(e => qaFeatIs(e, f.feat))) out.push(`talento ${f.feat}`);
    for (const i of spec.items ?? []) if (!(c.equipment ?? []).some(e => e.name === i.name)) out.push(`oggetto ${i.name}`);
    const spellIds = new Set<string>();
    for (const s of c.spellcasting?.knownSpells ?? []) spellIds.add(typeof s === 'string' ? s : (s as { spellId?: string }).spellId ?? '');
    for (const list of Object.values(c.spellcasting?.preparedSlots ?? {})) for (const s of (list as Array<{ spellId?: string } | null>) ?? []) if (s?.spellId) spellIds.add(s.spellId);
    for (const n of [...(spec.spells?.known ?? []), ...Object.values(spec.spells?.prepared ?? {}).flat()]) if (!spellIds.has(qaSpellId(n))) out.push(`incantesimo ${n}`);
    return out;
}

/** Lista CHIUSA delle fixture che oggi non hanno tutto il contenuto dichiarato: file → voci assenti. Non si allunga: si corregge la fixture e si toglie la voce. */
const KNOWN_INCOMPLETE: Record<string, string[]> = {};

describe('fixture QA (Q*.json)', () => {
    it('il controllo del contenuto dichiarato vede davvero ciò che manca (stirpe, talento, oggetto, incantesimo)', () => {
        const spec = QA_SPECS.find(s => !s.base && (s.feats?.length ?? 0) > 0 && (s.items?.length ?? 0) > 0)!;
        const c = JSON.parse(readFileSync(join(DIR, `${spec.file}.json`), 'utf8')) as Character;
        expect(declaredContentMissing(spec, migrateCharacter(c))).toEqual([]);
        const broken = { ...c, ancestryId: 'zzz', feats: c.feats.slice(1), equipment: [] } as Character;
        const miss = declaredContentMissing(spec, broken);
        expect(miss.some(m => m.startsWith('stirpe'))).toBe(true);
        expect(miss.some(m => m.startsWith('talento'))).toBe(true);
        expect(miss.some(m => m.startsWith('oggetto'))).toBe(true);
        const withSpells = QA_SPECS.find(s => (s.spells?.known?.length ?? 0) > 0);
        expect(withSpells, 'almeno una specifica dichiara incantesimi noti').toBeDefined();
        if (withSpells) {
            const sc = JSON.parse(readFileSync(join(DIR, `${withSpells.file}.json`), 'utf8')) as Character;
            expect(declaredContentMissing(withSpells, migrateCharacter({ ...sc, spellcasting: { ...sc.spellcasting, knownSpells: [], preparedSlots: {} } } as Character)).some(m => m.startsWith('incantesimo'))).toBe(true);
        }
    });

    it('ogni specifica ha un file e un id unici', () => {
        expect(new Set(QA_SPECS.map(s => s.file)).size).toBe(QA_SPECS.length);
        expect(new Set(QA_SPECS.map(s => s.no)).size).toBe(QA_SPECS.length);
    });

    for (const spec of QA_SPECS) {
        describe(spec.file, () => {
            let built: Character;
            try { built = buildQaFixture(spec); } catch (e) {
                it('si costruisce', () => { throw e; });
                return;
            }
            const path = join(DIR, `${spec.file}.json`);
            if (WRITE) writeFileSync(path, serialize(built));

            it('il file salvato e\' quello rigenerato dalla specifica', () => {
                expect(existsSync(path), `manca ${spec.file}.json: QA_FIXTURES_WRITE=1`).toBe(true);
                expect(readFileSync(path, 'utf8')).toBe(serialize(built));
                expect(built.id).toMatch(/^qa\d{6}-0000-4000-8000-0{9}\d{3}$/);
            });

            it('e\' gia\' assestato (migrate + ricalcolo = stesso) e ripetibile', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8'));
                const loaded = migrateCharacter(stored);
                expect(stripDates(loaded), 'il caricamento (migrateCharacter) non deve cambiare il file').toEqual(stripDates(stored));
                const once = recalculateCharacter(loaded);
                const twice = recalculateCharacter(once);
                expect(stripDates(once)).toEqual(stripDates(stored));
                expect(stripDates(twice)).toEqual(stripDates(once));
            });

            it.skipIf(!!spec.base)('aumenti di caratteristica legali e caratteristiche = aumenti applicati a mano con la regola (+2 fino a 18, +1 oltre)', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8')) as Character;
                const ancestry = ancestries.find(a => a.id === stored.ancestryId)!;
                const background = backgrounds.find(b => b.id === stored.backgroundId)!;
                const fixed = (ancestry.abilityBoosts ?? []).filter(b => b !== 'free');
                const flaws = ancestry.abilityFlaws ?? [];
                const freeSlots = (ancestry.abilityBoosts ?? []).length - fixed.length;
                const picks = stored.abilityBoosts.ancestry;
                const bg = stored.abilityBoosts.background;
                const bgOptions = (background.abilityBoosts ?? []).filter(b => b !== 'free');
                // legalita' (Player Core): aumenti liberi di stirpe tutti diversi, non sugli aumenti fissi ne' sul difetto; background: il primo tra le sue opzioni, il secondo libero e diverso; 4 aumenti liberi diversi
                expect(picks, 'aumenti liberi della stirpe: tutti spesi').toHaveLength(freeSlots);
                expect(new Set(picks).size).toBe(picks.length);
                for (const a of picks) { expect(fixed).not.toContain(a); expect(flaws).not.toContain(a); }
                if (bgOptions.length > 0) expect(bgOptions).toContain(bg[0]);
                expect(bg).toHaveLength(2);
                expect(bg[1]).not.toBe(bg[0]);
                expect(new Set(stored.abilityBoosts.free).size).toBe(4);
                for (const lvl of [5, 10, 15, 20]) if (stored.level >= lvl) expect(new Set(stored.abilityBoosts.levelUp[lvl]).size).toBe(4);
                // calcolo a mano
                const score: Record<string, number> = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
                const raise = (a: string) => { score[a] += score[a] >= 18 ? 1 : 2; };
                for (const f of flaws) score[f] -= 2;
                [...fixed, ...picks, ...bg, stored.abilityBoosts.class, ...stored.abilityBoosts.free].forEach(raise);
                for (const lvl of [5, 10, 15, 20]) if (stored.level >= lvl) stored.abilityBoosts.levelUp[lvl].forEach(raise);
                expect(stored.abilityScores).toEqual(score);
            });

            it.skipIf(!!spec.base || !HP_ANCESTRY[spec.ancestry ?? 'Human'] || !HP_CLASS[spec.cls])('PF massimi = PF di stirpe + (PF di classe + mod. Cos) × livello (tabelle del manuale)', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8'));
                const con = Math.floor((stored.abilityScores.con - 10) / 2);
                // Toughness (anche concesso: la Dedizione Werecreature lo da') vale +1 PF per livello
                const toughness = getEffectiveFeats(migrateCharacter(stored)).filter(f => qaFeatIs(f, 'Toughness')).length;
                // Classe Doppia (GMG p. 192): «Use only the higher Hit Points per level from the two classes»
                const second = stored.variantRules?.dualClass && stored.secondaryClassId ? HP_CLASS[getClassNameById(stored.secondaryClassId) ?? ''] ?? 0 : 0;
                const classHp = Math.max(HP_CLASS[spec.cls], second);
                expect(stored.hitPoints.max).toBe(HP_ANCESTRY[spec.ancestry ?? 'Human'] + (classHp + con) * spec.level + toughness * spec.level);
            });

            it('nessun talento ripetuto oltre la specifica e nessuno slot scelto due volte (stesso tipo e livello)', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8')) as Character;
                const declared = new Map<string, number>();
                for (const f of spec.feats ?? []) declared.set(qaFeat(f.feat).id, (declared.get(qaFeat(f.feat).id) ?? 0) + 1);
                // la base (Taren, Test 1) ha i suoi talenti, anche ripetibili: la specifica non deve aggiungerne uno che c'e' gia'
                const baseIds = new Set<string>();
                if (spec.base) {
                    const parsed = JSON.parse(readFileSync(join(DIR, spec.base), 'utf8'));
                    for (const f of (Array.isArray(parsed) ? parsed[0] : parsed).feats as Character['feats']) baseIds.add(f.featId);
                    for (const id of declared.keys()) if (!(spec.removeFeats ?? []).includes(id)) expect(baseIds.has(id), `${id} e' gia' nella base`).toBe(false);
                }
                const seen = new Map<string, number>();
                for (const f of stored.feats.filter(x => !x.grantedBy && !baseIds.has(x.featId))) seen.set(f.featId, (seen.get(f.featId) ?? 0) + 1);
                for (const [featId, n] of seen) expect(n, `${featId} compare ${n} volte`).toBeLessThanOrEqual(declared.get(featId) ?? 1);
                // anche i figli concessi: al massimo quante GrantItem del genitore danno quel talento (di norma una; Hellbreaker e Jotunborn Lore ne danno due di Additional Lore)
                const grants = new Map<string, { n: number; featId: string; parent?: string }>();
                for (const f of stored.feats.filter(x => x.grantedBy && !baseIds.has(x.featId))) {
                    const key = `${f.featId}|${f.grantedBy}|${f.level}|${f.choiceParentId ?? ''}`;
                    grants.set(key, { n: (grants.get(key)?.n ?? 0) + 1, featId: f.featId, parent: f.grantedBy });
                }
                for (const [key, { n, featId, parent }] of grants) {
                    const loaded = parent ? getFeatById(parent) : undefined;
                    const allowed = loaded ? parseGrantedItems(loaded).filter(g => g.type === 'feat' && [resolveGrantedFeat(g.uuid)?.id, resolveGrantedFeat(g.uuid)?.rawId].includes(featId)).length : 0;
                    expect(n, `concessione ripetuta: ${key} (${n} volte)`).toBeLessThanOrEqual(Math.max(1, allowed));
                }
                const slots = new Map<string, string[]>();
                const own = (x: Character['feats'][number]) => !x.grantedBy && x.source !== 'bonus' && x.slotType && x.slotType !== 'impulse' && !baseIds.has(x.featId);
                for (const f of stored.feats.filter(own)) {
                    const key = `${f.slotType}@${f.level}`;
                    slots.set(key, [...(slots.get(key) ?? []), f.featId]);
                }
                for (const [key, ids] of slots) expect(ids.length, `slot ${key}: ${ids.join(', ')}`).toBeLessThanOrEqual(1);
            });

            it('nessuno slot ha due talenti scelti (stesso tipo e livello), anche fra quelli ereditati dalla base', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8')) as Character;
                const slots = new Map<string, string[]>();
                for (const f of stored.feats.filter(x => !x.grantedBy && x.source !== 'bonus' && x.slotType && x.slotType !== 'impulse')) {
                    const key = `${f.slotType}@${f.level}`;
                    slots.set(key, [...(slots.get(key) ?? []), f.featId]);
                }
                for (const [key, ids] of slots) expect(ids.length, `slot ${key}: ${ids.join(', ')}`).toBeLessThanOrEqual(1);
            });

            it('livello dello slot >= livello del talento (anche per gli inattivi) e al massimo 2 mani occupate', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8')) as Character;
                const baseIds = new Set<string>();
                if (spec.base) {
                    const parsed = JSON.parse(readFileSync(join(DIR, spec.base), 'utf8'));
                    for (const f of (Array.isArray(parsed) ? parsed[0] : parsed).feats as Character['feats']) baseIds.add(f.featId);
                }
                for (const f of stored.feats.filter(x => !x.grantedBy && x.source !== 'bonus' && !baseIds.has(x.featId))) {
                    const loaded = getFeatById(f.featId);
                    if (!loaded) continue; // vale ANCHE per gli `inactive`: un talento sopra il livello della scheda ha comunque il livello dello slot >= il suo
                    expect(f.level, `«${loaded.name}» e' di livello ${loaded.level} ma lo slot e' al ${f.level}`).toBeGreaterThanOrEqual(Number(loaded.level) || 1);
                }
                // mani occupate: armi impugnate (senza Umbone/Punte, che usano la mano dello scudo) + la mano dello scudo equipaggiato, al massimo 2.
                // getHandsFreeCounts(...).really e' limitato a 0..2 e non vede lo sforamento: la mano dello scudo si ricava da una copia senza armi impugnate (2 − mani libere)
                const weapons = getWeapons();
                const wieldedHands = stored.equipment.reduce((n, i) => {
                    if (!i.wielded) return n;
                    const traits = weapons.find(w => w.id === i.id)?.traits ?? [];
                    return n + (traits.includes('attached-to-shield') ? 0 : i.wielded.hands);
                }, 0);
                const noWeapons = { ...stored, equipment: stored.equipment.map(i => ({ ...i, wielded: undefined })) } as Character;
                const shieldHand = 2 - getHandsFreeCounts(noWeapons).really;
                expect(wieldedHands + shieldHand, `mani occupate: armi ${wieldedHands} + scudo ${shieldHand}`).toBeLessThanOrEqual(2);
            });

            it('non e\' ingombrata per peso (Maldestro 1, −3 m), salvo dichiarazione `encumbered`', () => {
                const stored = JSON.parse(readFileSync(path, 'utf8')) as Character;
                expect(!!stored.encumberedByBulk, `ingombro: ${(stored.equipment ?? []).map(i => `${i.name}:${i.bulk}`).join(', ')}`).toBe(!!spec.encumbered);
            });

            it('talenti chiave effettivi, e inattivi dove dichiarato', () => {
                const stored = migrateCharacter(JSON.parse(readFileSync(path, 'utf8')));
                const eff = effectiveNames(stored);
                for (const name of spec.effective ?? []) expect(eff.has(name), `«${name}» deve essere effettivo`).toBe(true);
                for (const name of spec.inactive ?? []) {
                    expect(eff.has(name), `«${name}» deve essere NON effettivo cosi' com'e' salvato`).toBe(false);
                    const entry = stored.feats.find(f => getFeatById(f.featId)?.name === name);
                    expect(entry, `«${name}» deve restare nella scheda (invariante del builder)`).toBeDefined();
                    const turnedOn = entry!.slotType === 'archetype'
                        ? { ...stored, variantRules: { ...stored.variantRules, freeArchetype: true } } as Character
                        : { ...stored, level: Math.max(stored.level, entry!.level) } as Character;
                    expect(effectiveNames(turnedOn).has(name), `«${name}» deve tornare effettivo con lo stato che lo accende`).toBe(true);
                }
            });

            it('contiene davvero ciò che la specifica dichiara (stirpe, retaggio, background, talenti, oggetti, incantesimi), non solo il livello', () => {
                const stored = migrateCharacter(JSON.parse(readFileSync(path, 'utf8'))) as Character;
                const missing = declaredContentMissing(spec, stored);
                const known = KNOWN_INCOMPLETE[spec.file] ?? [];
                expect(missing, `contenuto dichiarato assente (lista chiusa KNOWN_INCOMPLETE: ${known.join(' | ') || 'vuota'})`).toEqual(known);
            });

            if (spec.check) it('numeri chiave', () => spec.check!(migrateCharacter(JSON.parse(readFileSync(path, 'utf8')))));
        });
    }
});
