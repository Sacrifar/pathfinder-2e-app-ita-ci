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
import { isFeatAvailableForCharacter } from './featAvailability';
import { removeFeat } from './featActions';
import { getChoiceOptions } from './featChoiceOptions';
import { getSlotFeats } from './featOffers';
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

    it('Pacchetto personale con requisito diretto, catena, tratto o solo prefisso', () => {
        const previous = getCustomPack();
        const custom = (name: string, required?: string, trait?: string): CustomFeat => ({
            id: 'custom:' + name.toLowerCase().replace(/ /g, '-'), name, level: 8, actionType: 'passive',
            timesTakable: 1, traits: trait ? ['archetype', trait] : ['archetype'], effects: [], description: '',
            requirements: required ? [{ type: 'feat', featName: required }] : [],
        });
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
