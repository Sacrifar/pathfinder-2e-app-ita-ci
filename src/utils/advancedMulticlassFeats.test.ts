import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { applyFeatSelection } from './featSelection';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';

beforeAll(async () => { await loadContentTranslations(); });
const byName = (name: string) => getFeats().find(f => f.name === name)!;
const cls = (name: string) => classes.find(c => c.name === name)!.id;
const character = (className: string, level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: cls(className), level } as Character);

describe('Advanced <X> multiclass feats: they offer the class feat they grant', () => {
    it('every "You gain one <class> feat ... half your character level" feat exposes a choice and a GrantItem', () => {
        const pattern = /^You gain (?:one|an|a) ([a-z]+) feat\..*half (?:of )?your character level/;
        const advanced = getFeats().filter(f => pattern.test(f.description) && f.rules && f.name !== 'Advanced Death Dealing');
        // The class archetypes: Kata, Fury, Maneuver, Arcana, Defender... (Necromancer grants an archetype feat: out of scope)
        expect(advanced.length).toBeGreaterThanOrEqual(25);
        for (const f of advanced) {
            const choices = parseFeatChoices(f);
            expect(choices, f.name).toHaveLength(1);
            expect(choices[0].type, f.name).toBe('feat');
            expect(choices[0].filter?.maxLevelHalfCharacterLevel, f.name).toBe(true);
            expect(parseGrantedItems(f), f.name).toEqual([expect.objectContaining({ type: 'feat' })]);
        }
    });

    it.each([
        ['Advanced Kata', 'Monk', 'monk'],
        ['Advanced Fury', 'Barbarian', 'barbarian'],
        ['Advanced Maneuver', 'Fighter', 'fighter'],
        ['Advanced Arcana', 'Wizard', 'wizard'],
    ])('%s at L16: only %s class feats up to level 8', (name, className, trait) => {
        const [choice] = parseFeatChoices(byName(name));
        const options = getChoiceOptions(choice, character('Fighter', 16)).map(id => getFeats().find(f => f.id === id)!);
        expect(options.length, name).toBeGreaterThan(0);
        expect(options.every(f => f.category === 'class' && f.traits.includes(trait) && f.level <= 8), className).toBe(true);
        // no 9th-level or higher feat at L16, but the 8th-level ones are there
        expect(options.some(f => f.level === 8)).toBe(true);
    });

    it('Advanced Kata taken at L6, L10 and L16 grants one monk feat per take (repeatable, builder-mode kept)', () => {
        const kata = byName('Advanced Kata');
        const monkFeat = (level: number) => getFeats().filter(f => f.category === 'class' && f.traits.includes('monk') && f.level === level && !parseFeatChoices(f).length)[0];
        const picks = [monkFeat(1), monkFeat(2), monkFeat(4)];
        const levels = [6, 10, 16];
        let ch = character('Fighter', 16);
        levels.forEach((level, i) => {
            const next = applyFeatSelection(ch, {
                feat: kata, source: 'class', slotType: 'class', level,
                choices: { advancedKata: picks[i].id }, grantedItems: parseGrantedItems(kata),
            }, 0);
            expect(next, `take ${i}`).not.toBeNull();
            ch = next!;
        });
        const grants = ch.feats.filter(f => f.source === 'bonus' && f.grantedBy === kata.id);
        expect(grants.map(f => f.featId).sort()).toEqual(picks.map(p => p.id).sort());
        expect(grants.map(f => f.level).sort((a, b) => a - b)).toEqual(levels);

        // Lowering the level never deletes feats or choices
        const lowered = recalculateCharacter({ ...ch, level: 5 });
        expect(lowered.feats.filter(f => f.source === 'bonus' && f.grantedBy === kata.id)).toHaveLength(3);
        expect(lowered.feats.filter(f => f.featId === (kata.rawId || kata.id))).toHaveLength(3);
    });

    it("Animist's Power never offers animist feats with the wandering trait", () => {
        const [choice] = parseFeatChoices(byName("Animist's Power"));
        expect(choice.filter?.excludeTraits).toEqual(['wandering']);
        const options = getChoiceOptions(choice, character('Fighter', 20)).map(id => getFeats().find(f => f.id === id)!);
        expect(options.length).toBeGreaterThan(0);
        expect(options.every(f => f.traits.includes('animist') && !f.traits.includes('wandering') && f.level <= 10)).toBe(true);
        // the 6th-level wandering feats exist in the data and are the ones filtered out
        const wandering6 = getFeats().filter(f => f.category === 'class' && f.traits.includes('animist') && f.traits.includes('wandering') && f.level === 6);
        expect(wandering6.length).toBeGreaterThan(0);
        for (const f of wandering6) expect(options.map(o => o.id)).not.toContain(f.id);
    });

    it("Animist's Power offers 13 non-wandering animist feats of level <= 4 (slot level 8)", () => {
        const [choice] = parseFeatChoices(byName("Animist's Power"));
        const options = getChoiceOptions(choice, character('Fighter', 8));
        expect(options).toHaveLength(13);
    });

    it('Advanced Death Dealing offers necromancer archetype feats up to half the level, never the Dedication', () => {
        const feat = byName('Advanced Death Dealing');
        const [choice] = parseFeatChoices(feat);
        expect(choice.type).toBe('feat');
        expect(parseGrantedItems(feat)).toEqual([expect.objectContaining({ type: 'feat' })]);
        const names = (level: number) => getChoiceOptions(choice, character('Fighter', level)).map(id => getFeats().find(f => f.id === id)!.name);
        const at12 = names(12);
        expect(at12).toEqual(expect.arrayContaining(['Basic Death Dealing', 'Necrotic Bomber', 'Thrall Charger', 'Inevitable Thralls']));
        expect(at12).not.toContain('Necromancer Dedication');
        expect(at12).not.toContain('Expert Necromancer Spellcasting'); // level 12 > 6
        expect(names(8)).not.toContain('Inevitable Thralls'); // level 6 > 4
        expect(names(12)).toContain('Inevitable Thralls');
        expect(names(20)).not.toContain('Expert Necromancer Spellcasting'); // half of 20 is 10 < 12
    });

    it('the choice prompt is localized: Italian "da monaco", English unchanged, archetype for the Necromancer', () => {
        const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
            language,
            t: key => (language === 'it' ? italian : en)[key] || key,
            getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
        });
        const slotPrompt = (featName: string, language: 'en' | 'it') => {
            const feat = byName(featName);
            const ch: Character = {
                ...character('Fighter', 16),
                feats: [{ featId: feat.rawId || feat.id, level: 16, source: 'class' as const, slotType: 'class' as const, choices: [] }],
            } as Character;
            return getFeatPlanChoices(ch, labels(language)).map(s => s.prompt);
        };
        expect(slotPrompt('Advanced Kata', 'en')).toEqual(['Monk feat (up to half your character level)']);
        expect(slotPrompt('Advanced Kata', 'it')[0]).toMatch(/^Scegli un talento da monaco\b/);
        expect(slotPrompt('Advanced Kata', 'it')[0]).not.toMatch(/half your character level/);
        expect(slotPrompt("Advanced Muse's Whispers", 'it')[0]).toMatch(/^Scegli un talento da bardo\b/);
        expect(slotPrompt('Advanced Death Dealing', 'en')).toEqual(['Necromancer feat (up to half your character level)']);
        expect(slotPrompt('Advanced Death Dealing', 'it')[0]).toMatch(/^Scegli un talento dell'archetipo Necromante\b/);
    });

    it('Advanced Death Dealing grants the chosen necromancer feat as a bonus feat', () => {
        const feat = byName('Advanced Death Dealing');
        const pick = byName('Necrotic Bomber');
        // slot 'archetype': esiste con Archetipo Gratuito acceso (l'asserzione e' sulle voci grezze, uguale con la variante spenta: l'helper rende la fixture coerente)
        const next = applyFeatSelection(withArchetypeFeats(character('Fighter', 12), []), {
            feat, source: 'class', slotType: 'archetype', level: 12,
            choices: { advancedDeathDealing: pick.id }, grantedItems: parseGrantedItems(feat),
        }, 0)!;
        expect(next.feats.some(f => f.source === 'bonus' && f.grantedBy === feat.id && getFeatById(f.featId)?.id === pick.id)).toBe(true);
    });

    it('the half-level cap follows the level of the slot that took the feat, not the current level', () => {
        const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
        const kata = byName('Advanced Kata');
        const maxLevelAt = (slotLevel: number, characterLevel = 16) => {
            const ch: Character = {
                ...character('Fighter', characterLevel),
                feats: [{ featId: kata.rawId || kata.id, level: slotLevel, source: 'class' as const, slotType: 'class' as const, choices: [] }],
            } as Character;
            const [slot] = getFeatPlanChoices(ch, labels);
            return Math.max(...slot.options.map(o => getFeatById(o.value)!.level));
        };
        // caps 6, 7, 8 (monk class feats only exist on even levels, so the highest offered at cap 7 is 6)
        expect([12, 14, 16].map(level => maxLevelAt(level))).toEqual([6, 6, 8]);
        // lowering the character level does not move the cap of a slot already taken
        expect(maxLevelAt(16, 12)).toBe(8);
    });

    it('a saved pick above the cap of its slot is kept (builder mode)', () => {
        const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
        const kata = byName('Advanced Kata');
        const high = getFeats().find(f => f.category === 'class' && f.traits.includes('monk') && f.level === 8 && !parseFeatChoices(f).length)!;
        const ch: Character = {
            ...character('Fighter', 16),
            feats: [{ featId: kata.rawId || kata.id, level: 12, source: 'class' as const, slotType: 'class' as const, choices: [high.id] }],
        } as Character;
        const [slot] = getFeatPlanChoices(ch, labels);
        expect(slot.options.map(o => o.value)).toContain(high.id);
    });

    it('Advanced Kata taken in a Free Archetype slot also grants the monk feat', () => {
        const kata = byName('Advanced Kata');
        const pick = getFeats().find(f => f.category === 'class' && f.traits.includes('monk') && f.level === 2 && !parseFeatChoices(f).length)!;
        const next = applyFeatSelection(withArchetypeFeats(character('Fighter', 16), []), {
            feat: kata, source: 'class', slotType: 'archetype', level: 16,
            choices: { advancedKata: pick.id }, grantedItems: parseGrantedItems(kata),
        }, 0)!;
        expect(next.feats.some(f => f.source === 'bonus' && f.grantedBy === kata.id && getFeatById(f.featId)?.id === pick.id)).toBe(true);
    });
});
