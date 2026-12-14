/**
 * Rilevatori `has<Talento>` delle classi (SF2 talenti attivi, lotto B): un talento d'archetipo messo a mano in slot
 * 'archetype' (come farebbe una Dedizione multiclasse) con Archetipo Gratuito spento e' INATTIVO: il rilevatore dice no.
 * Con la variante accesa, o fuori dallo slot archetipo, il talento vale. La voce non viene mai cancellata (invariante builder).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById } from '../data/pf2e-loader';
import { hasReachSpell } from './sorcererSimpleFeats';
import { hasDivineHealth, getChampionFeats, getChampionFeatCountByLevel } from './championSimpleFeats';
import { hasDeceptiveTactics } from './commanderSimpleFeats';
import { hasMinorMagic, hasMagicalTrickster } from './rogueSimpleFeats';
import { getExemplarFeats } from './exemplarSimpleFeats';
import { hasEternalGuide, hasSpiritFamiliar } from './animistSimpleFeats';
import { hasRuneSinger } from './runesmithSimpleFeats';

beforeAll(async () => { await loadContentTranslations(); });

const entry = (featId: string, slotType: CharacterFeat['slotType'], level = 1): CharacterFeat =>
    ({ featId, level, source: slotType === 'archetype' ? 'archetype' : 'class', slotType }) as CharacterFeat;

function pc(feats: CharacterFeat[], freeArchetype: boolean, className?: string, level = 20): Character {
    return {
        ...createEmptyCharacter(),
        level,
        ...(className ? { classId: getClassIdByName(className)! } : {}),
        feats,
        variantRules: freeArchetype ? { freeArchetype: true } : undefined,
    } as Character;
}

describe('rilevatori di classe: talento d\'archetipo in slot archetype inattivo con Archetipo Gratuito spento', () => {
    it('i talenti scelti esistono davvero nei dati', () => {
        for (const slug of ['reach-spell', 'divine-health', 'deceptive-tactics', 'minor-magic', 'hurl-at-the-horizon', 'eternal-guide', 'rune-singer']) {
            expect(getFeatById(slug), slug).toBeTruthy();
        }
    });

    const cases: Array<{ name: string; slug: string; detect: (c: Character) => boolean; className?: string }> = [
        { name: 'Stregone: Reach Spell', slug: 'reach-spell', detect: hasReachSpell },
        { name: 'Campione: Divine Health', slug: 'divine-health', detect: hasDivineHealth },
        { name: 'Comandante: Deceptive Tactics', slug: 'deceptive-tactics', detect: hasDeceptiveTactics },
        { name: 'Ladro: Minor Magic', slug: 'minor-magic', detect: hasMinorMagic },
        { name: 'Ladro: Magical Trickster', slug: 'magical-trickster', detect: hasMagicalTrickster },
        { name: 'Animista: Eternal Guide', slug: 'eternal-guide', detect: hasEternalGuide },
        { name: 'Animista: Spirit Familiar (slug migrato)', slug: 'spirit-familiar-animist', detect: hasSpiritFamiliar },
        { name: 'Runesmith: Rune Singer', slug: 'rune-singer', detect: hasRuneSinger },
    ];

    for (const { name, slug, detect, className } of cases) {
        it(name, () => {
            const archetypeSlot = [entry(slug, 'archetype')];
            expect(detect(pc(archetypeSlot, false, className))).toBe(false);
            expect(detect(pc(archetypeSlot, true, className))).toBe(true);
            // Fuori dallo slot archetipo (slot di classe) il talento vale anche con la variante spenta
            expect(detect(pc([entry(slug, 'class')], false, className))).toBe(true);
            // La voce resta nel personaggio (invariante builder)
            expect(pc(archetypeSlot, false, className).feats).toHaveLength(1);
        });
    }

    it('Campione: elenco e conteggio per livello ignorano il talento inattivo', () => {
        const feats = [entry('divine-health', 'archetype', 2)];
        const off = pc(feats.map(f => ({ ...f, source: 'class' as const })), false, 'Champion');
        const on = pc(feats.map(f => ({ ...f, source: 'class' as const })), true, 'Champion');
        expect(getChampionFeats(off)).toEqual([]);
        expect(getChampionFeatCountByLevel(off)).toEqual({});
        expect(getChampionFeats(on)).toEqual(['divine-health']);
        expect(getChampionFeatCountByLevel(on)).toEqual({ 2: 1 });
    });

    it('Esemplare: Hurl at the Horizon in slot archetype non compare con la variante spenta', () => {
        const feats = [entry('hurl-at-the-horizon', 'archetype', 2)];
        expect(getExemplarFeats(pc(feats, false, 'Exemplar'), 'en')).toEqual([]);
        expect(getExemplarFeats(pc(feats, true, 'Exemplar'), 'en')).toEqual(['Hurl at the Horizon']);
    });
});
