// Lotto 3F-a (N07): il compagno di classe ha una fonte sola (i campi *Companion), un motore solo, e le schede con il doppione si uniscono
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrateCharacter, type AnimalCompanionData, type Character, type Pet } from '../types/character';
import { createAnimalCompanion } from '../data/pets';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import { COMPANION_FEAT_IDS, chooseCompanionType, chooseIncredibleAdvancement, resolveCompanion, updateClassCompanion } from './animalCompanion';
import { classCompanionPets, markCompanionsSeparate } from './classCompanionPets';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';
import { hasCompanionSource } from './sheetTabs';

const fixture = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const RANGER = () => fixture('Q18-ranger-gittata-L8') as Character;

const featEntry = (featId: string) => ({ featId, level: getFeats().find(f => f.rawId === featId)!.level, source: 'class' as const });
const ranger = (level: number): Character => ({
    ...createEmptyCharacter(), level,
    feats: Object.values(COMPANION_FEAT_IDS.ranger).map(featEntry),
} as Character);
const withWolf = (level: number): Character => { const c = ranger(level); return { ...c, ...chooseCompanionType(c, 'ranger', 'wolf') }; };

const tabPet = (type: string, patch: Partial<AnimalCompanionData> = {}, name = 'Zanna'): Pet => {
    const pet = createAnimalCompanion(name, type, 8);
    return { ...pet, data: { ...(pet.data as AnimalCompanionData), ...patch } };
};

describe('carta di classe: stessi numeri della finestra', () => {
    it.each([4, 10, 16, 20])('livello %i: la carta della scheda Compagni è il compagno del modale', level => {
        let c = withWolf(level);
        if (level >= 10) c = { ...c, ...chooseIncredibleAdvancement(c, 'ranger', 'savage') };
        if (level >= 16) c = { ...c, ...updateClassCompanion(c, 'ranger', { specializations: ['wrecker'] }) };
        const [card] = classCompanionPets(c);
        if (!isAnimalCompanionPet(card)) throw new Error('niente carta');
        const shown = calculateCompanionStats(card, c)!;
        const modal = resolveCompanion(c, 'ranger')!;
        expect(modal.combat).toEqual({ ...shown, maxHP: shown.hitPoints.max });
        expect(c.pets ?? []).toEqual([]);
    });

    it('senza la scelta di Incredibile resta maturo; senza specializzazione scelta restano gli aumenti generici', () => {
        expect(resolveCompanion(withWolf(10), 'ranger')!.stage).toBe('mature');
        let c = withWolf(16);
        c = { ...c, ...chooseIncredibleAdvancement(c, 'ranger', 'savage') };
        const generic = resolveCompanion(c, 'ranger')!;
        expect(generic.specialized).toBe(true);
        expect(generic.combat.perception.rank).toBe('master');
    });

    it('la specializzazione scelta cambia i numeri; scendendo di livello resta salvata', () => {
        let c = withWolf(16);
        c = { ...c, ...chooseIncredibleAdvancement(c, 'ranger', 'savage') };
        const before = resolveCompanion(c, 'ranger')!.combat.skills!.find(s => s.id === 'athletics')!.modifier;
        c = { ...c, ...updateClassCompanion(c, 'ranger', { specializations: ['wrecker'] }) };
        expect(resolveCompanion(c, 'ranger')!.combat.skills!.find(s => s.id === 'athletics')!.modifier).toBeGreaterThan(before);
        const low = { ...c, level: 8 };
        expect(low.rangerCompanion!.specializations).toEqual(['wrecker']);
        expect(resolveCompanion(low, 'ranger')!.specialized).toBe(false);
    });

    // Cambio di numeri (punto 5): lo stadio conta anche gli altri talenti da compagno; prima il modale restava «giovane»
    it('un talento da compagno di un’altra fonte fa avanzare anche il compagno di classe', () => {
        // La Dedizione del Signore delle Bestie, richiesta dal talento, c'è in tutti e due i casi: la differenza è il solo talento
        const dedication = { featId: 'beastmaster-dedication', level: 2, source: 'class' as const };
        const base = { ...createEmptyCharacter(), level: 8, feats: [featEntry(COMPANION_FEAT_IDS.ranger.companion), dedication] } as Character;
        const young = { ...base, ...chooseCompanionType(base, 'ranger', 'wolf') };
        const beast = getFeats().find(f => f.id === 'mature-beastmaster-companion')!;
        const advanced = { ...young, feats: [...young.feats, { featId: beast.rawId!, level: beast.level, source: 'class' as const }] };
        const numbers = (c: Character) => {
            const { stage, combat } = resolveCompanion(c, 'ranger')!;
            return [stage, combat.maxHP, combat.armorClass, combat.attacks[0].damage];
        };
        // PF del lupo (6 + (6 + Cos) per livello): giovane Cos +2, maturo +3
        expect([numbers(young), numbers(advanced)]).toEqual([['young', 70, 23, '1d8+2'], ['mature', 78, 24, '2d8+3']]);
    });

    it('la scheda Compagni compare anche per un talento che il nome non fa riconoscere (Destriero fedele)', () => {
        const c = { ...createEmptyCharacter(), championCompanion: { companionTypeId: 'horse', hitPoints: { current: 1, max: 1 } } } as Character;
        expect(hasCompanionSource(c, () => undefined)).toBe(true);
    });
});

describe('migrazione dei doppioni (schede di prova)', () => {
    it('il talento salvato come slug (le schede aperte li riscrivono così) unisce lo stesso', () => {
        const saved = RANGER();
        const wanted = COMPANION_FEAT_IDS.ranger.companion;
        const slug = getFeats().find(f => f.rawId === wanted)!.id;
        const feats = saved.feats.map(f => (f.featId === wanted || f.featId === slug ? { ...f, featId: slug } : f));
        expect(feats.some(f => f.featId === slug)).toBe(true);
        expect(migrateCharacter({ ...saved, feats, pets: [tabPet('wolf')] }).pets).toEqual([]);
    });

    it('talento in uno slot d’archetipo con Archetipo Gratuito spento: la voce della scheda resta', () => {
        const saved = RANGER();
        const wanted = COMPANION_FEAT_IDS.ranger.companion;
        const slug = getFeats().find(f => f.rawId === wanted)!.id;
        const feats = saved.feats.map(f => (f.featId === wanted || f.featId === slug ? { ...f, slotType: 'archetype' as const } : f));
        for (const variantRules of [{ ...saved.variantRules, freeArchetype: false }, {}]) {
            expect(migrateCharacter({ ...saved, feats, variantRules: variantRules as Character['variantRules'], pets: [tabPet('wolf')] }).pets).toHaveLength(1);
        }
    });

    // Cambio di numeri sulle schede con il doppione: la carta unita segue le regole della carta di classe
    it('voce mai toccata con Incredibile e Specializzato: la carta unita resta agile, come la mostrava la scheda', () => {
        const base = { ...ranger(16), pets: [tabPet('wolf')] } as Character;
        const before = calculateCompanionStats(base.pets![0] as Parameters<typeof calculateCompanionStats>[0], base)!;
        const merged = migrateCharacter({ ...base, rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } } });
        const after = resolveCompanion(merged, 'ranger')!;
        expect(before.stage).toBe('nimble');
        expect(merged.rangerCompanion!.incredibleChoice).toBe('nimble');
        expect(after.stage).toBe('nimble');
    });

    it.each(['incredible-companion-ranger', 'incredible-beastmaster-companion', 'incredible-mount', 'imposing-destrier', 'battle-hardened-companion', 'incredible-dragon-companion', 'incredible-companion-druid'])(
        'il talento «%s» al livello giusto dà la scelta mostrata (agile); la scelta del campo resta; sotto il livello niente', slug => {
            const incredible = getFeats().find(f => f.id === slug)!;
            const build = (level: number, incredibleChoice?: 'savage') => migrateCharacter({
                ...createEmptyCharacter(), level, pets: [tabPet('wolf')],
                feats: [featEntry(COMPANION_FEAT_IDS.ranger.companion), { featId: slug, level: incredible.level, source: 'class' as const }],
                rangerCompanion: { companionTypeId: 'wolf', incredibleChoice, hitPoints: { current: 1, max: 1 } },
            } as Character);
            expect(build(incredible.level).rangerCompanion!.incredibleChoice).toBe('nimble');
            expect(build(incredible.level, 'savage').rangerCompanion!.incredibleChoice).toBe('savage');
            expect(build(incredible.level - 1).rangerCompanion!.incredibleChoice).toBeUndefined();
        });

    it.each(['beastmaster-dedication', 'mammoth-lord-dedication', 'undead-master-dedication'])('con «%s» si possono avere più compagni: la voce resta, anche togliendo poi il talento', slug => {
        const dedication = getFeats().find(f => f.id === slug)!;
        for (const featId of [slug, dedication.rawId!]) {
            const saved = RANGER();
            const kept = migrateCharacter({ ...saved, feats: [...saved.feats, { featId, level: 2, source: 'class' as const }], pets: [tabPet('wolf')] });
            expect(kept.pets).toHaveLength(1);
            expect(kept.rangerCompanion!.separateFromPets).toBe(true);
            expect(migrateCharacter({ ...kept, feats: saved.feats }).pets).toHaveLength(1);
        }
    });

    it('voce con la scelta selvaggia e nessuna specializzazione: la carta unita guadagna gli aumenti generici', () => {
        const base = { ...ranger(16), pets: [tabPet('wolf', { stage: 'savage' })] } as Character;
        const before = calculateCompanionStats(base.pets![0] as Parameters<typeof calculateCompanionStats>[0], base)!;
        const merged = migrateCharacter({ ...base, rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } } });
        const after = resolveCompanion(merged, 'ranger')!;
        expect([before.perception.rank, after.combat.perception.rank]).toEqual(['expert', 'master']);
        expect(after.combat.armorClass).toBeGreaterThanOrEqual(before.armorClass);
    });

    it('solo compagno di classe: la scheda non cambia', () => {
        const saved = RANGER();
        const migrated = migrateCharacter(RANGER());
        expect(migrated.rangerCompanion).toEqual(saved.rangerCompanion);
        expect(migrated.pets ?? []).toEqual([]);
    });

    it('solo voce nella scheda Compagni: resta com’è, nessun campo di classe', () => {
        const migrated = migrateCharacter(fixture('C-ranger-compagno-custom'));
        expect(migrated.pets!.map(p => p.name)).toEqual(['Fido']);
        expect(migrated.rangerCompanion).toBeUndefined();
    });

    it('stesso tipo in entrambi: una carta sola con nome, taglia, specializzazioni e PF della voce; una seconda lettura non cambia nulla', () => {
        const saved = { ...RANGER(), pets: [tabPet('wolf', { specializations: ['bully'], stage: 'nimble', hitPoints: { current: 7, max: 100 } })] };
        const once = migrateCharacter(structuredClone(saved));
        expect(once.pets).toEqual([]);
        expect(once.rangerCompanion).toMatchObject({ companionTypeId: 'wolf', name: 'Zanna', specializations: ['bully'], incredibleChoice: 'nimble', hitPoints: { current: 7, max: 100 }, separateFromPets: true });
        expect(migrateCharacter(structuredClone(once))).toEqual(once);
        // Una voce aggiunta dopo, dello stesso tipo, è un secondo compagno voluto: non si fonde
        const later = migrateCharacter({ ...structuredClone(once), pets: [tabPet('wolf', {}, 'Secondo')] });
        expect(later.pets!.map(p => p.name)).toEqual(['Secondo']);
    });

    it('tipo diverso: due carte, niente si perde', () => {
        const migrated = migrateCharacter({ ...RANGER(), pets: [tabPet('bear')] });
        expect(migrated.pets!.map(p => p.name)).toEqual(['Zanna']);
        expect(classCompanionPets(migrated)).toHaveLength(1);
        expect(migrated.rangerCompanion!.name).toBeUndefined();
    });

    it.each([
        ['megafauna', { megafauna: true }],
        ['addestrato', { trainedAnimal: true }],
    ])('la voce %s non si fonde', (_label, patch) => {
        const migrated = migrateCharacter({ ...RANGER(), pets: [tabPet('wolf', patch)] });
        expect(migrated.pets).toHaveLength(1);
    });

    it('di più voci uguali si unisce solo la prima', () => {
        const migrated = migrateCharacter({ ...RANGER(), pets: [tabPet('wolf', {}, 'Uno'), tabPet('wolf', {}, 'Due')] });
        expect(migrated.pets!.map(p => p.name)).toEqual(['Due']);
        expect(migrated.rangerCompanion!.name).toBe('Uno');
    });

    it('chi sceglie il compagno di classe con una voce già in scheda, o aggiunge una voce dopo, tiene due carte', () => {
        const c = { ...ranger(8), pets: [tabPet('wolf')] } as Character;
        expect(chooseCompanionType(c, 'ranger', 'wolf').rangerCompanion!.separateFromPets).toBe(true);
        expect(markCompanionsSeparate(withWolf(8)).rangerCompanion!.separateFromPets).toBe(true);
        expect(withWolf(8).rangerCompanion!.separateFromPets).toBeUndefined();
    });
});
