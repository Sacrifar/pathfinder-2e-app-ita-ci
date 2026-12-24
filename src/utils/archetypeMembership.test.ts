import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { createEmptyCharacter, type CharacterFeat } from '../types/character';
import type { CustomFeat } from '../types/customPack';
import {
    ARCHETYPE_ENTRY_FEATS, findIrregularDedications, isFeatOfArchetype,
    recalculateDedicationTracking, removeDedicationAndArchetypeFeats, updateDedicationTrackingOnAdd,
} from './archetypeDedication';
import { recalculateCharacter } from './characterRecalculator';
import { getCustomPack, setCustomPack } from './customPack';
import { getRequiredDedications } from './dedicationRequirements';
import { isFeatAvailableForCharacter } from './featAvailability';
import { removeFeat } from './featActions';
import { getChoiceOptions } from './featChoiceOptions';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { checkSlotFeatPrerequisites, getSlotFeats } from './featOffers';
import { getEffectiveFeats } from './featSlotUsage';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const pick = (name: string, level: number, raw = false): CharacterFeat => ({
    featId: raw ? feat(name).rawId! : feat(name).id, source: 'class', slotType: 'class', level,
});
const fighter = (...feats: CharacterFeat[]) => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, feats,
});
const names = (feats: CharacterFeat[]) => feats.map(f => getFeatById(f.featId)!.name);
const remove = removeDedicationAndArchetypeFeats;

describe('appartenenza e piano delle Dedizioni', () => {
    it.each([
        ['Ghost', 'Ghost Hunter', 'Ghost Strike'],
        ['Magaambyan Attendant', 'Halcyon Speaker', 'Dualistic Synergy'],
        ['Familiar Master', 'Scion of Domora', "Guardian's Embrace"],
        ['Snarecrafter', 'Trapsmith', 'Recycled Cogwheels'],
        // Knights of Lastwall p. 79 e World Guide p. 47 indicano Lastwall Sentry, anche se la cartella è diversa.
        ['Ghoul', 'Lastwall Sentry', 'Grave Sight'],
        ['Undead Slayer', 'Lastwall Sentry', 'Necromantic Resistance'],
    ])('tolta %s resta il talento di %s (%s)', (other, owner, talent) => {
        for (const raw of [false, true]) {
            const a = pick(other + ' Dedication', 2, raw);
            const b = pick(owner + ' Dedication', Math.max(4, feat(owner + ' Dedication').level), !raw);
            const child = pick(talent, Math.max(8, feat(talent).level), raw);
            const sheet = fighter(a, b, child);
            expect.soft(remove(sheet, a.featId).character.feats).toContainEqual(child);
            expect.soft(remove(sheet, b.featId).character.feats).not.toContainEqual(child);
            expect.soft(isFeatAvailableForCharacter(recalculateDedicationTracking(fighter(a)), feat(talent), 20).reason)
                .toBe('missing-dedication');
        }
    });

    it('distingue la versione di Undead Slayer', () => {
        const d = pick('Undead Slayer Dedication', 2);
        const child = pick('Necromantic Resistance (Undead Slayer)', 4);
        expect(remove(fighter(d, child), d.featId).character.feats).toEqual([]);
    });

    it.each([['Psychic', 'Psychic Duelist'], ['Magaambyan Attendant', 'Halcyon Speaker']])(
        'con %s da completare il selettore non anticipa la Dedizione di %s', (first, next) => {
            const character = recalculateDedicationTracking(fighter(pick(first + ' Dedication', 2)));
            const d = feat(next + ' Dedication');
            const list = (level: number) => getSlotFeats(getFeats(), { character, level, archetypeOnly: true, category: 'class' });
            expect(list(d.level - 2).includes(d)).toBe(false);
            expect(list(d.level).includes(d)).toBe(true);
        });

    it('le scelte filtrate per Ghost escludono Ghost Strike', () => {
        const options = getChoiceOptions({ type: 'feat', prompt: '', flag: 'pick', filter: { archetype: 'ghost' } });
        expect(options).not.toContain('ghost-strike');
    });

    it('riapertura corregge il conteggio e l’avviso per la Dedizione successiva senza perdere prese', () => {
        const c = fighter(pick('Ghost Dedication', 2), pick('Ghost Hunter Dedication', 4, true),
            pick('Ghost Strike', 8, true), pick('Peer Beyond', 10), pick('Rogue Dedication', 12));
        const opened = prepareStoredCharacter({ ...c, archetypeDedications: {
            ghost: { dedicationLevel: 2, featsCount: 3 }, 'ghost hunter': { dedicationLevel: 4, featsCount: 1 },
        } });
        expect(names(opened.feats)).toEqual(expect.arrayContaining(names(c.feats)));
        expect.soft(opened.archetypeDedications?.ghost.featsCount).toBe(1);
        expect.soft(opened.archetypeDedications?.['ghost hunter'].featsCount).toBe(3);
        expect(findIrregularDedications(opened).find(w => w.archetypeName === 'rogue')?.constraints)
            .toMatchObject([{ archetypeName: 'ghost', remainingFeatsNeeded: 2 }]);
    });

    it.each([
        ['Celebrity', 'Dandy', 'Perfect Pitch'], ['Acrobat', 'Gladiator', 'Tempo Shift'],
        ['Rogue', 'Investigator', 'Skill Mastery'], ['Rogue', 'Swashbuckler', 'Evasiveness'],
        ['Wizard', 'Druid', "Storyteller's Mask"], ['Celebrity', 'Acrobat', 'More Real Than Real'],
    ])('%s e %s contano %s una volta e lo perdono solo all’ultima rimozione', (one, two, talent) => {
        for (const [first, second] of [[one, two], [two, one]]) {
            const a = pick(first + ' Dedication', 2, true);
            const b = pick(second + ' Dedication', 4);
            const child = pick(talent, feat(talent).level, true);
            const c = recalculateDedicationTracking(fighter(b, child, a));
            expect.soft(c.archetypeDedications![first.toLowerCase()].featsCount).toBe(2);
            expect.soft(c.archetypeDedications![second.toLowerCase()].featsCount).toBe(1);
            for (const [drop, keep] of [[a, b], [b, a]]) {
                const result = remove(c, drop.featId);
                expect.soft(result.removedFeatIds).not.toContain(child.featId);
                expect.soft(result.character.feats).toContainEqual(child);
                expect.soft(Object.values(result.character.archetypeDedications!)[0].featsCount).toBe(2);
                expect.soft(remove(result.character, keep.featId).character.feats).toEqual([]);
            }
        }
    });

    it('al 1° conserva Skill Mastery nel piano anche con Archetipo Gratuito spento, al 20° torna in gioco', () => {
        const rogue = pick('Rogue Dedication', 2);
        const investigator = { ...pick('Investigator Dedication', 4), slotType: 'archetype' as const };
        const child = pick('Skill Mastery', 8);
        const c = fighter(rogue, investigator, child);
        const low = recalculateCharacter({ ...c, level: 1, variantRules: { ...c.variantRules, freeArchetype: false } });
        const remaining = remove(low, rogue.featId).character;
        expect(names(remaining.feats)).toContain('Skill Mastery');
        const high = recalculateCharacter({ ...remaining, level: 20 });
        expect(high.archetypeDedications?.investigator).toBeUndefined();
        expect(names(getEffectiveFeats(high))).not.toContain('Skill Mastery');
        const on = recalculateCharacter({ ...high, variantRules: { ...high.variantRules, freeArchetype: true } });
        expect(names(getEffectiveFeats(on))).toContain('Skill Mastery');
        expect(on.archetypeDedications?.investigator.featsCount).toBe(2);
    });

    it('tolta Vigilante, It Was Me All Along! segue Alter Ego concessa da Social Purview', () => {
        for (const raw of [false, true]) {
            const vigilante = pick('Vigilante Dedication', 2, raw);
            const social = feat('Social Purview');
            const shared = pick('It Was Me All Along!', 14, raw);
            const solo = pick('Change of Face', 6, raw);
            const choose = (...others: CharacterFeat[]) => applyFeatSelection(fighter(vigilante, ...others, solo, shared), {
                feat: social, level: 4, source: 'class', slotType: 'class', choices: { feat: 'alter-ego-dedication' },
                grantedItems: parseGrantedItems(social),
            }, 0)!;
            const c = choose();
            expect(names(getEffectiveFeats(c))).toContain('Alter Ego Dedication');
            const low = prepareStoredCharacter(structuredClone({ ...c, level: 1 }));
            expect(names(low.feats)).toContain('It Was Me All Along!');
            expect(names(getEffectiveFeats(low))).not.toContain('It Was Me All Along!');
            for (const sheet of [c, low, recalculateCharacter({ ...low, level: 20 })]) {
                const result = remove(sheet, vigilante.featId);
                const high = recalculateCharacter({ ...result.character, level: 20 });
                expect.soft(names(high.feats)).not.toContain('It Was Me All Along!');
                expect.soft(result.removedFeatIds.map(id => getFeatById(id)?.name)).toEqual(expect.arrayContaining([
                    'Vigilante Dedication', 'Social Purview', 'Alter Ego Dedication', 'It Was Me All Along!',
                ]));
                expect(names(high.feats)).toContain('Change of Face');
                expect(names(getEffectiveFeats(high))).not.toContain('Change of Face');
            }
            const manual = choose(pick('Alter Ego Dedication', 2, !raw));
            const granted = { ...pick('Alter Ego Dedication', 6, !raw), source: 'bonus' as const, grantedBy: 'other' };
            for (const independent of [manual, { ...c, feats: [...c.feats, granted] }]) {
                const kept = remove(independent, vigilante.featId).character;
                expect(names(getEffectiveFeats(kept))).toContain('It Was Me All Along!');
                expect(kept.archetypeDedications?.['alter ego'].featsCount).toBe(3);
            }
        }
    });

    it('riesamina anche le Dedizioni concesse da una presa condivisa che esce al passaggio successivo', () => {
        // Synthetic grant links: Celebrity → Never Tire → Dandy, Perfect Pitch → Gladiator.
        const grant = (name: string, parent: string, level: number): CharacterFeat => ({
            featId: feat(name).rawId!, level, grantedBy: feat(parent).id, source: 'bonus',
        });
        const celebrity = pick('Celebrity Dedication', 2);
        const c = fighter(celebrity, pick('More Real Than Real', 18), grant('Gladiator Dedication', 'Perfect Pitch', 10),
            pick('Perfect Pitch', 10), grant('Dandy Dedication', 'Never Tire', 6), pick('Never Tire', 6));
        expect(names(remove(c, celebrity.featId).character.feats)).toEqual([]);
    });

    it('una Dedizione successiva alla presa non la protegge', () => {
        const a = pick('Rogue Dedication', 2);
        const b = pick('Investigator Dedication', 10);
        expect(remove(fighter(a, pick('Skill Mastery', 8), b), a.featId).character.feats).toEqual([b]);
    });

    it('il posto spento al 10° non può cancellare una presa dell’8° rimasta senza Dedizione', () => {
        const late = { ...pick('Investigator Dedication', 10), slotType: 'archetype' as const };
        const child = pick('Skill Mastery', 8);
        const c = fighter(late, child);
        const off = { ...c, variantRules: { ...c.variantRules, freeArchetype: false } };
        expect(remove(off, late.featId).character.feats).toEqual([child]);
    });

    it('anche in anteprima il livello prevale sull’ordine delle chiavi salvate', () => {
        const c = { ...fighter(pick('Rogue Dedication', 2), pick('Investigator Dedication', 4)), archetypeDedications: {
            investigator: { dedicationLevel: 4, featsCount: 1 }, rogue: { dedicationLevel: 2, featsCount: 1 },
        } };
        expect(updateDedicationTrackingOnAdd(c, feat('Skill Mastery'), 8).archetypeDedications?.rogue.featsCount).toBe(2);
    });

    it('Rimuovi dalla riga al 1°, riapertura e ritorno al 20° con l’altra Dedizione allo stesso livello del talento', () => {
        const rogue = pick('Rogue Dedication', 2, true);
        const child = pick('Skill Mastery', 8, true);
        const c = fighter(rogue, child, pick('Investigator Dedication', 8));
        const low = recalculateCharacter({ ...c, level: 1 });
        const next = removeFeat(low, { selectionType: null, selectionLevel: 2, selectionSlotIndex: 0, entryIndex: 0 }, rogue.featId)!;
        const opened = prepareStoredCharacter(structuredClone(next));
        expect(names(opened.feats)).toContain('Skill Mastery');
        expect(names(getEffectiveFeats(opened))).not.toContain('Skill Mastery');
        const high = recalculateCharacter({ ...opened, level: 20 });
        expect(names(getEffectiveFeats(high))).toContain('Skill Mastery');
        expect(high.archetypeDedications?.investigator.featsCount).toBe(2);
    });

    it('Echoing Fury appartiene al destino mitico senza avviso di Dedizione mancante', () => {
        expect(isFeatOfArchetype(feat('Echoing Fury'), 'timewracked')).toBe(true);
        expect(getUnmetDedicationFeats(fighter(pick('Echoing Fury', 16)))).toEqual([]);
    });

    const custom = (name: string, required?: string, trait?: string): CustomFeat => ({
        id: 'custom:' + name.toLowerCase().replace(/ /g, '-'), name, level: 8, actionType: 'passive',
        timesTakable: 1, traits: trait ? ['archetype', trait] : ['archetype'], effects: [], description: '',
        requirements: required ? [{ type: 'feat', featName: required }] : [],
    });

    it('Pacchetto personale con requisito diretto, catena, tratto o solo prefisso', () => {
        const previous = getCustomPack();
        try {
            setCustomPack({ ...previous, feats: [
                custom('Compatriot', 'Ghost Dedication'), custom('Follow', 'Compatriot'),
                custom('Partner', 'Ghost Strike'), custom('Friend', undefined, 'ghost'), custom('Ghost Story'),
                custom('Afterword', 'trained in Occultism; Ghost Dedication'), custom('Follow Trait', 'Friend'),
                custom('Cross Training', 'Dandy Dedication', 'ghost'),
            ] });
            for (const name of ['Compatriot', 'Follow', 'Friend', 'Afterword', 'Follow Trait']) {
                expect.soft(isFeatOfArchetype(feat(name), 'ghost'), name).toBe(true);
            }
            expect(isFeatOfArchetype(feat('Cross Training'), 'ghost')).toBe(false);
            expect(isFeatOfArchetype(feat('Partner'), 'ghost hunter')).toBe(true);
            expect.soft(isFeatOfArchetype(feat('Partner'), 'ghost')).toBe(false);
            expect(isFeatOfArchetype(feat('Ghost Story'), 'ghost')).toBe(false);
        } finally {
            setCustomPack(previous);
        }
    });

    it('Bash Twice e la sua catena seguono la Dedizione anche cambiando pacchetto a scheda aperta', () => {
        const previous = getCustomPack();
        const name = 'Sword and Shield Dedication';
        const entry = { ...custom(name, undefined, 'dedication'), level: 2 };
        const bash = { ...custom('Bash Twice', name), level: 4 };
        const follow = custom('After Bash', bash.name);
        const change = (d?: CustomFeat, b = bash) => setCustomPack({ ...previous, feats: [...(d ? [d] : []), b, follow] });
        try {
            change(entry);
            const d = pick(name, 2);
            const c = recalculateCharacter(fighter(d, pick(bash.name, 4), pick(follow.name, 8)));
            const effective = () => getEffectiveFeats(c).map(f => f.featId);
            const ready = recalculateCharacter(fighter(d));
            const offered = () => getSlotFeats(getFeats(), {
                character: ready, category: 'class', level: 4, archetypeOnly: true,
            }).some(f => f.id === bash.id);
            expect.soft(offered()).toBe(true);
            expect.soft(checkSlotFeatPrerequisites(feat(bash.name), ready, ready).met).toBe(true);
            const low = prepareStoredCharacter(structuredClone({ ...c, level: 1 }));
            expect(names(low.feats)).toEqual(expect.arrayContaining([name, bash.name, follow.name]));
            expect(names(getEffectiveFeats(low))).not.toContain(bash.name);
            for (const sheet of [c, recalculateCharacter({ ...low, level: 20 })]) {
                expect.soft(names(getEffectiveFeats(sheet))).toEqual(expect.arrayContaining([bash.name, follow.name]));
                expect.soft(sheet.archetypeDedications?.['sword and shield']?.featsCount).toBe(3);
                expect.soft(getUnmetDedicationFeats(sheet)).toEqual([]);
                const remaining = remove(sheet, d.featId).character.feats.map(f => f.featId);
                expect.soft(remaining).not.toContain(bash.id);
                expect.soft(remaining).not.toContain(follow.id);
            }
            const renamed = { ...entry, name: 'Bow or Blade Dedication' };
            for (const missing of [renamed, undefined]) {
                change(missing);
                expect.soft(effective()).not.toContain(bash.id);
                expect.soft(effective()).not.toContain(follow.id);
                expect.soft(getUnmetDedicationFeats(c).map(u => u.missing)).toEqual([[name], [name]]);
                change(entry);
                expect.soft(effective()).toEqual(expect.arrayContaining([bash.id, follow.id]));
            }
            change(renamed, { ...bash, requirements: [{ type: 'feat', featName: renamed.name }] });
            expect.soft(effective()).toEqual(expect.arrayContaining([bash.id, follow.id]));
            expect.soft(recalculateCharacter(c).archetypeDedications?.['bow or blade']?.featsCount).toBe(3);
        } finally {
            setCustomPack(previous);
        }
    });

    it('nomi composti, requisiti misti e alternative anche sulle copie del selettore', () => {
        const previous = getCustomPack();
        const ghost = 'Ghost Dedication';
        try {
            for (const sep of [' and ', ' or ', ', ', '; ']) {
                const name = 'Sword' + sep + 'Shield Dedication';
                const entry = { ...custom(name, undefined, 'dedication'), level: 2 };
                const child = custom('Shield Bash', name);
                const either = custom('Either Way', name + ' or ' + ghost);
                const mixed = custom('Stealth Bash', 'expert in Stealth and ' + name);
                setCustomPack({ ...previous, feats: [entry, child, either, mixed] });
                for (const def of [child, mixed, either]) {
                    const f = feat(def.name);
                    const required = def === either ? [name, ghost] : [name];
                    expect.soft(getRequiredDedications(f)).toEqual(required);
                    expect.soft(getRequiredDedications({ ...f })).toEqual(required);
                    expect.soft(isFeatOfArchetype(f, name.replace(/ Dedication$/, ''))).toBe(true);
                    expect.soft(isFeatOfArchetype(f, 'shield')).toBe(false);
                }
                const novice = fighter(pick(name, 2));
                const expert = { ...novice, skills: [{ name: 'Stealth', ability: 'dex' as const, proficiency: 'expert' as const }] };
                expect.soft(checkSlotFeatPrerequisites(feat(mixed.name), novice, novice).met).toBe(false);
                expect.soft(checkSlotFeatPrerequisites(feat(mixed.name), expert, expert).met).toBe(true);
                for (const raw of [false, true]) {
                    const d = pick(ghost, 2, raw);
                    const alt = pick(either.name, 8);
                    const c = recalculateCharacter(fighter(d, alt));
                    expect.soft(getEffectiveFeats(c).map(f => f.featId)).toContain(either.id);
                    expect.soft(checkSlotFeatPrerequisites(feat(either.name), fighter(d), fighter(d)).met).toBe(true);
                    expect.soft(remove(c, d.featId).character.feats).not.toContainEqual(alt);
                }
            }
        } finally {
            setCustomPack(previous);
        }
    });
    it('una Dedizione rimossa dal pacchetto non viene sostituita da un suo suffisso ufficiale', () => {
        const previous = getCustomPack();
        const entry = custom('Sword and Ghost Dedication', undefined, 'dedication');
        const child = custom('Spectral Sword', entry.name);
        try {
            setCustomPack({ ...previous, feats: [entry, child] });
            const c = fighter(pick('Ghost Dedication', 2), pick(entry.name, 4), pick(child.name, 8));
            expect(getEffectiveFeats(c).map(f => f.featId)).toContain(child.id);
            setCustomPack({ ...previous, feats: [child] });
            expect(getUnmetDedicationFeats(c).map(f => f.missing)).toEqual([[entry.name]]);
            expect(getEffectiveFeats(c).map(f => f.featId)).not.toContain(child.id);
        } finally {
            setCustomPack(previous);
        }
    });
});


// Independent catalog check: match whole clauses against the catalog's actual entry names.
// No production prerequisite parser, folder index or tracking data in the expected values.
it('catalogo completo: solo gli archetipi dichiarati, comprese le Dedizioni', () => {
    const all = getFeats();
    const eligible = all.filter(f => f.traits.includes('archetype') || f.traits.includes('dedication')
        || (f.traits.includes('mythic') && f.archetypeFolder));
    const entries = new Map(eligible.filter(f => f.name.endsWith(' Dedication') || ARCHETYPE_ENTRY_FEATS[f.name])
        .map(f => [f, ARCHETYPE_ENTRY_FEATS[f.name] ?? f.name.replace(/ Dedication$/, '').toLowerCase()]));
    const owners = [...entries.values()].sort();
    const byName = new Map(eligible.map(f => [f.name.toLowerCase(), f]));
    function expected(f: LoadedFeat, path: LoadedFeat[] = []): string[] {
        if (entries.has(f)) return [entries.get(f)!];
        if (path.includes(f)) return [];
        const direct = f.prerequisites.flatMap(req => {
            const parts = req.toLowerCase().split(/, |\bor\b/).map(s => s.trim()).filter(Boolean);
            const list = parts.length > 1 && parts.every(p => owners.includes(p.replace(/ dedication$/, '')));
            return parts.flatMap(p => {
                const name = p.replace(/^(the|an?) /, '').split(' dedication')[0];
                return owners.includes(name) && (list || p.includes(' dedication')) ? [name] : [];
            });
        });
        if (direct.length) return direct;
        const folder = [...entries].filter(([d]) => f.archetypeFolder && d.archetypeFolder === f.archetypeFolder);
        if (folder.length === 1) return [folder[0][1]];
        const chain = f.prerequisites.flatMap(p => {
            const parent = byName.get(p.toLowerCase());
            return parent ? expected(parent, [...path, f]) : [];
        });
        return chain.length ? chain : owners.filter(o => f.traits.includes(o));
    }
    const differences: string[] = [];
    const candidates = new Set(eligible);
    for (const f of all) {
        const wanted = [...new Set(candidates.has(f) ? expected(f) : [])].sort();
        const actual = owners.filter(name => isFeatOfArchetype(f, name, 0, false));
        if (wanted.join('|') !== actual.join('|')) differences.push(f.name + ': ' + actual.join(', ') + ' → ' + wanted.join(', '));
    }
    expect(differences).toEqual([]);
}, 60_000);
