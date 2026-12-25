import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getInitiativeSkills } from './initiativeSkill';
import { getSelectedBlessings } from './championBlessingSystem';
import { GHOST_FEAT_IDS, getGhostSummary } from './ghostArchetype';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import {
    DEVOTION_SPELL_SOURCES, getArchetypeSpellKeyAbility, getArchetypeSpellTradition, getDevotionSpellsForCharacter, isDevotionSpellSource,
} from '../data/devotionSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { hasMutantPhysique } from './alchemistSimpleFeats';
import { hasMonsterHunter, hasTwinTakedown } from './rangerSimpleFeats';
import { getMagusFeatCount, hasConjurersCountermeasure } from './magusSimpleFeats';

/**
 * Residui di featSlugUnknown: ogni rilevatore riconosce il talento salvato per slug e per _id Foundry LETTO DAI DATI (mai a mano), e un id
 * che nei dati non esiste (id inventato) non e' piu' riconosciuto. Modello: slugPiccoli.featId.test.ts.
 */
const withFeat = (featId: string, level = 20, over: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level, feats: [{ featId, level: 1, source: 'class' }], ...over }) as unknown as Character;
const noFeat = (level = 20): Character => ({ ...createEmptyCharacter(), level, feats: [] }) as unknown as Character;
const rawIdOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`talento «${slug}» assente dai dati`);
    return raw;
};

describe('Alchemist: Mutant Physique', () => {
    it('slug e _id del loader sono riconosciuti, senza il talento no', () => {
        expect(hasMutantPhysique(withFeat('mutant-physique'))).toBe(true);
        expect(hasMutantPhysique(withFeat(rawIdOf('mutant-physique')))).toBe(true);
        expect(hasMutantPhysique(noFeat())).toBe(false);
    });
    it('un _id inventato («jmzkhNUXWbCDcXeA», non esiste nei dati) non viene più riconosciuto', () => {
        expect(getFeatById('jmzkhNUXWbCDcXeA')).toBeUndefined();
        expect(hasMutantPhysique(withFeat('jmzkhNUXWbCDcXeA'))).toBe(false);
    });
});

describe('Ranger: Monster Hunter e Twin Takedown (prima con _id inventati: non scattavano mai)', () => {
    it('Monster Hunter: slug e _id dai dati, non senza talento, non gli _id inventati', () => {
        expect(hasMonsterHunter(withFeat('monster-hunter'))).toBe(true);
        expect(hasMonsterHunter(withFeat(rawIdOf('monster-hunter')))).toBe(true);
        expect(hasMonsterHunter(noFeat())).toBe(false);
        expect(hasMonsterHunter(withFeat('67qjW2R4hN7dI7b3'))).toBe(false);
    });
    it('Twin Takedown: slug e _id dai dati, non senza talento, non gli _id inventati', () => {
        expect(hasTwinTakedown(withFeat('twin-takedown'))).toBe(true);
        expect(hasTwinTakedown(withFeat(rawIdOf('twin-takedown')))).toBe(true);
        expect(hasTwinTakedown(noFeat())).toBe(false);
        expect(hasTwinTakedown(withFeat('3fZ5K9hJxG8pL2m1'))).toBe(false);
    });
});

describe('Beastmaster\'s Trance (devotionSpellSources): la voce era scritta con uno slug inventato («beastmaster-trance»)', () => {
    const TRANCE = 'beastmaster\'s-trance';
    const trance = (featId: string): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), level: 6,
            feats: [{ featId: 'beastmaster-dedication', level: 2, source: 'archetype' }, { featId, level: 6, source: 'archetype' }],
        } as unknown as Character);

    it('il talento e l\'incantesimo di focalizzazione esistono nei dati; lo slug inventato no', () => {
        expect(getFeatById('beastmaster-trance')).toBeUndefined();
        expect(getFeatById(TRANCE)?.id).toBe(TRANCE);
        expect(DEVOTION_SPELL_SOURCES[TRANCE].featId).toBe(TRANCE);
        expect(getSpellById(DEVOTION_SPELL_SOURCES[TRANCE].devotionSpell!.spellId)?.name).toBe('Beastmaster Trance');
    });
    it('slug e _id dai dati danno l\'incantesimo di focalizzazione (primale, Carisma, +1 punto focus)', () => {
        const spellId = DEVOTION_SPELL_SOURCES[TRANCE].devotionSpell!.spellId;
        for (const featId of [TRANCE, rawIdOf(TRANCE)]) {
            const c = withFeat(featId, 6, { feats: [{ featId, level: 6, source: 'class' }, { featId: 'beastmaster-dedication', level: 2, source: 'class' }] });
            expect(getDevotionSpellsForCharacter(c), featId).toEqual([spellId]);
            expect(isDevotionSpellSource(getFeatById(featId)!.id), featId).toBe(true);
        }
        // il punto focus lo conta UNA sola fonte: archetypeSpellFeats.ts ({ feat: "Beastmaster's Trance", pool: 'add' }); la voce devotion serve
        // alla tradizione (primale) e alla caratteristica (Carisma), quindi non deve dare un secondo punto
        expect(DEVOTION_SPELL_SOURCES[TRANCE]).toMatchObject({ grantsFocusPoint: false, devotionSpell: { tradition: 'primal', keyAbility: 'cha' } });
    });
    it('pipeline vera: con il talento a livello 6 la scheda ha l\'incantesimo di focalizzazione, primale/Carisma, ESATTAMENTE 1 punto focus, per slug e per _id; sotto il livello 6 no', () => {
        const spellId = DEVOTION_SPELL_SOURCES[TRANCE].devotionSpell!.spellId;
        for (const featId of [TRANCE, rawIdOf(TRANCE)]) {
            const c = trance(featId);
            expect(c.spellcasting?.focusSpells ?? [], featId).toContain(spellId);
            expect(calculateMaxFocusPoints(c), featId).toBe(1);
            expect(c.spellcasting?.focusPool?.max, featId).toBe(1);
            // la fonte (primale, Carisma) che la voce devotion dichiara e che i lettori di devotionSpellSources restituiscono
            expect(getArchetypeSpellTradition(c), featId).toBe('primal');
            expect(getArchetypeSpellKeyAbility(c), featId).toBe('cha');
        }
        const low = recalculateCharacter({ ...trance(TRANCE), level: 5 });
        expect(low.spellcasting?.focusSpells ?? []).not.toContain(spellId);
        expect(calculateMaxFocusPoints(low)).toBe(0);
    });
    it('un altro talento focus si somma: Beastmaster\'s Trance + Counter Perform = 2 punti (non 3)', () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), level: 6,
            feats: [
                { featId: 'beastmaster-dedication', level: 2, source: 'archetype' }, { featId: TRANCE, level: 6, source: 'archetype' },
                { featId: 'counter-perform', level: 6, source: 'archetype' },
            ],
        } as unknown as Character);
        expect(calculateMaxFocusPoints(c)).toBe(2);
        expect(c.spellcasting?.focusPool?.max).toBe(2);
    });
});

describe('initiativeSkill: privilegi di classe che non sono talenti (Surprise Attack del Ladro, Warfare Expertise del Comandante)', () => {
    const base = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 6, ...over }) as Character;
    const options = (c: Character) => getInitiativeSkills(c).map(o => o.id);
    const entry = (featId: string, level = 3) => ({ featId, level, source: 'class' }) as Character['feats'][number];
    const classFeature = (slug: string) => {
        const file = JSON.parse(fs.readFileSync(`src/data/pf2e/class-features/${slug}.json`, 'utf8')) as { _id: string; system: { traits: { value: string[] }; level?: { value: number } } };
        return file;
    };

    it('i due id «finti» sono gli _id dei PRIVILEGI di classe (non talenti): il loader dei talenti non li conosce', () => {
        const surprise = classFeature('surprise-attack');
        const warfare = classFeature('warfare-expertise');
        expect([surprise._id, surprise.system.traits.value]).toEqual(['w6rMqmGzhUahdnA7', ['rogue']]);
        expect([warfare._id, warfare.system.traits.value, warfare.system.level?.value]).toEqual(['WXATTZWhe3QpyrYR', ['commander'], 3]);
        expect(getFeatById(surprise._id)).toBeUndefined();
        expect(getFeatById(warfare._id)).toBeUndefined();
        expect(getFeatById('warfare-expertise')).toBeUndefined();
    });
    it('Surprise Attack: il Ladro lo ha dal privilegio (classe), il talento dell\'Assassino per slug o _id dai dati; una voce con l\'_id del privilegio non e\' un talento', () => {
        expect(options(base({ classId: getClassIdByName('Rogue')! }))).toContain('deception');
        const assassinFeat = getFeatById('surprise-attack')!;
        expect(assassinFeat.rawId).toBe('io6eJGrw701WbmYe');
        for (const id of [assassinFeat.id, assassinFeat.rawId!]) expect(options(base({ level: 4, feats: [entry('assassin-dedication', 2), entry(id, 4)] })), id).toContain('deception');
        expect(options(base({ feats: [entry('w6rMqmGzhUahdnA7', 1)] }))).not.toContain('deception');
    });
    it('Rogue Dedication: «You gain … the rogue\'s Surprise Attack class feature» → Inganno per l\'iniziativa, per slug e _id dai dati, solo se la Dedizione è attiva (Archetipo Gratuito)', () => {
        const dedication = getFeatById('rogue-dedication')!;
        expect(dedication.rawId).toBe('bCWieNDC1CD35tin');
        const fighter = (feats: Character['feats'], freeArchetype: boolean, level = 2): Character =>
            base({ classId: getClassIdByName('Fighter')!, level, feats, variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype } });
        for (const id of [dedication.id, dedication.rawId!]) {
            // slot di archetipo con Archetipo Gratuito acceso: attivo
            expect(options(fighter([{ featId: id, level: 2, source: 'class', slotType: 'archetype' } as Character['feats'][number]], true)), id).toContain('deception');
            // slot di classe (Dedizione scelta al posto di un talento di classe): sempre attivo
            expect(options(fighter([{ featId: id, level: 2, source: 'class', slotType: 'class' } as Character['feats'][number]], false)), id).toContain('deception');
            // slot di archetipo con Archetipo Gratuito spento: la Dedizione non conta
            expect(options(fighter([{ featId: id, level: 2, source: 'class', slotType: 'archetype' } as Character['feats'][number]], false)), id).not.toContain('deception');
            // sopra il livello della scheda: non conta
            expect(options(fighter([{ featId: id, level: 2, source: 'class', slotType: 'class' } as Character['feats'][number]], false, 1)), id).not.toContain('deception');
        }
        expect(options(fighter([], true))).not.toContain('deception');
    });
    it('Warfare Expertise: Sapienza (Guerra) per l\'iniziativa solo dal privilegio del Comandante (livello 3), non da una voce che finge di essere un talento', () => {
        const warfareLore = { name: 'Warfare Lore', ability: 'int', proficiency: 'expert' } as Character['skills'][number];
        const commander = base({ classId: getClassIdByName('Commander')!, level: 3, skills: [warfareLore] });
        expect(options(commander)).toContain('warfare-lore');
        expect(options({ ...commander, level: 2 })).not.toContain('warfare-lore');
        for (const id of ['warfare-expertise', 'WXATTZWhe3QpyrYR']) {
            expect(options(base({ level: 6, skills: [warfareLore], feats: [entry(id, 3)] })), id).not.toContain('warfare-lore');
        }
    });
});

describe('Champion: Blessing of the Devoted è un privilegio di classe (3°), non un talento in `feats`', () => {
    const champion = (over: Partial<Character>): Character =>
        ({ ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 8, ...over }) as Character;
    it('il privilegio esiste solo in class-features: il loader dei talenti non lo conosce', () => {
        const file = JSON.parse(fs.readFileSync('src/data/pf2e/class-features/blessing-of-the-devoted.json', 'utf8')) as { system: { level?: { value: number }; traits: { value: string[] } } };
        expect([file.system.level?.value, file.system.traits.value]).toEqual([3, ['champion']]);
        expect(getFeatById('blessing-of-the-devoted')).toBeUndefined();
    });
    it('le benedizioni si leggono da championData.blessingSelections (scelta del modale) e dalla scelta di Second Blessing (talento, slug e _id); una voce «blessing-of-the-devoted» in feats non conta', () => {
        const fromModal = champion({ championData: { blessingSelections: ['blessed-shield'] } as Character['championData'] });
        expect(getSelectedBlessings(fromModal)).toEqual(['blessed-shield']);
        const fake = champion({ feats: [{ featId: 'blessing-of-the-devoted', level: 3, source: 'class', choices: ['blessed-armament'] }] as Character['feats'] });
        expect(getSelectedBlessings(fake)).toEqual([]);
        for (const featId of ['second-blessing', rawIdOf('second-blessing')]) {
            const second = champion({ feats: [{ featId, level: 8, source: 'class', choices: ['blessed-swiftness'] }] as Character['feats'] });
            expect(getSelectedBlessings(second), featId).toEqual(['blessed-swiftness']);
        }
    });
});

describe('Ghost: i talenti inventati (Ghostly Influence, Ectoplasmic Barrage e altri slug di GHOST_FEAT_IDS) non ci sono più', () => {
    it('ogni slug di GHOST_FEAT_IDS esiste nei dati', () => {
        for (const [name, slug] of Object.entries(GHOST_FEAT_IDS)) expect(getFeatById(slug), `${name} = ${slug}`).toBeDefined();
    });
    it('il riepilogo del Fantasma ha solo Dedication e Pass Through (nessun campo per i due talenti inventati)', () => {
        const dedication = getFeatById('ghost-dedication')!;
        const passThrough = getFeatById('pass-through')!;
        const c = { ...createEmptyCharacter(), level: 8, feats: [{ featId: dedication.rawId!, level: 2, source: 'archetype' }, { featId: passThrough.id, level: 4, source: 'archetype' }] } as unknown as Character;
        const summary = getGhostSummary(c);
        expect(Object.keys(summary).sort()).toEqual(['boundSite', 'hasDedication', 'hasPassThrough', 'unfinishedBusiness']);
        expect(summary).toMatchObject({ hasDedication: true, hasPassThrough: true });
        expect(getGhostSummary({ ...c, feats: [] } as unknown as Character)).toMatchObject({ hasDedication: false, hasPassThrough: false });
    });
    it('le chiavi di interfaccia dei due talenti inventati non esistono più, in inglese e in italiano', () => {
        for (const key of ['ghost.ghostlyInfluence', 'ghost.ghostlyInfluenceDesc', 'ghost.ectoplasmicBarrage', 'ghost.ectoplasmicBarrageDesc']) {
            expect(key in enDict, `en ${key}`).toBe(false);
            expect(key in itDict, `it ${key}`).toBe(false);
        }
        expect(enDict['ghost.passThrough']).toBeTruthy();
        expect(itDict['ghost.passThrough']).toBeTruthy();
    });
});

describe('Magus: Conjurer\'s Countermeasure (slug storico «cascade-countermeasure» tenuto per le schede vecchie)', () => {
    it('slug vero e _id dai dati sono riconosciuti, e anche lo slug storico salvato prima del cambio di nome', () => {
        expect(getFeatById('cascade-countermeasure')).toBeUndefined();
        for (const featId of ['conjurer\'s-countermeasure', rawIdOf('conjurer\'s-countermeasure'), 'cascade-countermeasure']) {
            expect(hasConjurersCountermeasure(withFeat(featId)), featId).toBe(true);
            expect(getMagusFeatCount(withFeat(featId)), featId).toBe(1);
        }
        expect(hasConjurersCountermeasure(noFeat())).toBe(false);
        expect(getMagusFeatCount(noFeat())).toBe(0);
    });
});
