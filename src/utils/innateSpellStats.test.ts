import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { recalculateSpellcastingProficiency } from './recalcDefenses';
import { getInnateDamageRank, getInnateEntryStats, getInnateSpellProficiency, getInnateSpellStats, innateStatsMatchHeader } from './innateSpellStats';

describe('getInnateSpellStats', () => {
    const base = { ...createEmptyCharacter(), level: 5, abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 12 } };

    it('uses Charisma by default', () => {
        const st = getInnateSpellStats(base);
        expect(st.keyAbility).toBe('cha');
        expect(st.keyMod).toBe(1);
        expect(st.spellDC).toBe(10 + 1 + 5 + 2);
    });

    it('uses the attribute the source names (Esoterica: Intelligence)', () => {
        const st = getInnateSpellStats(base, 'occult', 'int');
        expect(st.keyAbility).toBe('int');
        expect(st.spellAttack).toBe(4 + 5 + 2);
    });
});

describe('innato di retaggio (Lancia Divina, Lucertoloide Makari) su un incantatore di classe: striscia e finestra dadi', () => {
    // Livello 5, Car 14 (+2), Sag 18 (+4), Int 18 (+4); la classe lancia con competenza "esperto" (5 + 4 = 9)
    const caster = (tradition: 'arcane' | 'divine', keyAbility: 'int' | 'wis', level = 5) => ({
        ...createEmptyCharacter(),
        level,
        classId: 'class-1',
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 18, cha: 14 },
        spellcasting: {
            tradition, keyAbility, proficiency: 'expert', spellcastingType: 'prepared',
            spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
    } as unknown as Character);
    const divineLance = {};

    // Player Core, incantesimi innati: addestrato in attacco e CD (esperto dal 12°), Carisma; la competenza degli
    // incantesimi è una sola per il personaggio (la più alta), qualunque sia la tradizione
    it('Mago (arcano, Int, esperto) livello 7 con Lancia Divina innata (Car): Car + esperto, la tradizione non conta', () => {
        const c = caster('arcane', 'int', 7);
        const st = getInnateEntryStats(c, divineLance);
        expect(st.keyAbility).toBe('cha');
        expect(st.proficiency).toBe('expert');
        expect(st.spellAttack).toBe(2 + (7 + 4));
        expect(st.spellDC).toBe(10 + 2 + (7 + 4));
        // un'eventuale tradizione passata ai vecchi chiamanti non cambia la competenza
        expect(getInnateSpellProficiency(c, 'divine')).toBe('expert');
        expect(getInnateSpellProficiency(c, 'primal')).toBe('expert');
        // striscia (getInnateEntryStats) e tiro (getInnateSpellStats): numeri attesi a mano (Car 14 = +2, livello 7, esperto = +4), non uno specchio dell'altro
        const expected = { keyAbility: 'cha', proficiency: 'expert', keyMod: 2, spellAttack: 13, spellDC: 23 };
        expect(st).toEqual(expected);
        expect(getInnateSpellStats(c, 'divine')).toEqual(expected);
    });

    it('Chierico (divino, Sag, esperto) livello 5: Car + esperto, +11 / CD 21 (caso del brief invariato)', () => {
        const c = caster('divine', 'wis');
        const st = getInnateEntryStats(c, divineLance);
        expect(st.keyAbility).toBe('cha');
        expect(st.proficiency).toBe('expert');
        expect(st.spellAttack).toBe(2 + (5 + 4));
        expect(st.spellDC).toBe(10 + 2 + (5 + 4));
    });

    it('classe maestro: vale la competenza di classe anche per un innato di un\'altra tradizione', () => {
        const c = caster('arcane', 'int', 9);
        c.spellcasting!.proficiency = 'master';
        expect(getInnateSpellProficiency(c, 'primal')).toBe('master');
    });

    it('non incantatore: livello 5 addestrato, livello 12 esperto', () => {
        const nonCaster = (level: number) => ({
            ...createEmptyCharacter(), level,
            abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 14 },
        } as unknown as Character);
        expect(getInnateEntryStats(nonCaster(5), divineLance).proficiency).toBe('trained');
        expect(getInnateEntryStats(nonCaster(5), divineLance).spellAttack).toBe(2 + (5 + 2));
        expect(getInnateEntryStats(nonCaster(12), divineLance).proficiency).toBe('expert');
        expect(getInnateEntryStats(nonCaster(12), divineLance).spellDC).toBe(10 + 2 + (12 + 4));
    });

    it('una voce con caratteristica propria (Esoterica: Int) la usa nel tiro', () => {
        const c = caster('divine', 'wis');
        expect(getInnateEntryStats(c, { keyAbility: 'int' }).keyAbility).toBe('int');
    });
});

// Modello «una statistica, la più alta» (decisione del coordinatore 2026-11-19). Righe vere (non una frase «la più alta» del manuale, che non esiste):
// Player Core 1 righe 22951-22954 («When you gain an innate spell, you become trained in the spell attack modifier and spell DC statistics. At 12th
// level, these proficiencies increase to expert.») e 31019-31024 («this proficiency rank may vary from one spell to another if you have spells from
// multiple sources»); Foundry `item/spellcasting-entry/document.ts:47-51` e `167-171` (`proficiency.value = Math.max(this.rank, baseStat.rank)` sulla
// statistica unica `base-spellcasting`), `actor/creature/document.ts:433-440` e migrazione 884 (tolti i gradi per tradizione).
describe('competenza degli innati: dediche multiclasse e apparizioni (una statistica: il grado più alto tra le voci di incantesimi, qualunque tradizione)', () => {
    const entry = (proficiency: 'trained' | 'expert' | 'master', slug = 'wizard') => ({
        archetype: slug, archetypeSlug: slug, tradition: 'arcane' as const, spellcastingType: 'prepared' as const,
        keyAbility: 'int' as const, proficiency, spellSlots: {}, knownSpells: [], cantrips: 0,
    });
    // Guerriero (nessuna classe incantatrice, nessuno slot di classe) livello 5, Car 14 (+2)
    const fighter = (spellcasting: Record<string, unknown>) => ({
        ...createEmptyCharacter(), level: 5, classId: 'class-1',
        abilityScores: { str: 16, dex: 10, con: 10, int: 10, wis: 10, cha: 14 },
        spellcasting: { tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellcastingType: 'spontaneous', spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 }, ...spellcasting },
    } as unknown as Character);

    it('Dedica del Mago esperta (archetypeEntry) senza classe incantatrice: innato esperto', () => {
        const c = fighter({ archetypeEntry: entry('expert') });
        expect(getInnateSpellProficiency(c)).toBe('expert');
        expect(getInnateEntryStats(c, {})).toMatchObject({ proficiency: 'expert', spellAttack: 2 + (5 + 4), spellDC: 10 + 2 + (5 + 4) });
    });

    it('seconda dedica incantatrice (archetypeEntries[]) con competenza maggiore: vale la più alta', () => {
        const c = fighter({ archetypeEntry: entry('trained'), archetypeEntries: [entry('master', 'cleric')] });
        expect(getInnateSpellProficiency(c)).toBe('master');
        expect(getInnateEntryStats(c, {}).spellAttack).toBe(2 + (5 + 6));
        // solo archetypeEntries, senza archetypeEntry
        expect(getInnateSpellProficiency(fighter({ archetypeEntries: [entry('expert', 'cleric')] }))).toBe('expert');
    });

    it('Animista (apparitionEntry) esperto: innato esperto', () => {
        const c = fighter({ apparitionEntry: entry('expert', 'animist') });
        expect(getInnateSpellProficiency(c)).toBe('expert');
    });

    it('entry di archetipo solo addestrate: resta addestrato (nessun aumento a vuoto)', () => {
        const c = fighter({ archetypeEntry: entry('trained'), archetypeEntries: [entry('trained', 'cleric')], apparitionEntry: entry('trained', 'animist') });
        expect(getInnateSpellProficiency(c)).toBe('trained');
    });
});

describe('innato di retaggio su un personaggio con soli incantesimi di focalizzazione (Monaco, Campione)', () => {
    // Monaco livello 5: Sag 18 (+4), Car 12 (+1); l'intestazione degli incantesimi porta Sag (focus), niente slot
    const monk = {
        ...createEmptyCharacter(), level: 5, classId: 'class-1',
        abilityScores: { str: 10, dex: 14, con: 10, int: 10, wis: 18, cha: 12 },
        spellcasting: { tradition: 'divine', keyAbility: 'wis', proficiency: 'trained', spellcastingType: 'spontaneous', spellSlots: {}, knownSpells: [], focusPool: { current: 1, max: 1 } },
    } as unknown as Character;

    it('attacco e CD dell\'innato usano Car (+1), non la Sag dell\'intestazione', () => {
        const st = getInnateEntryStats(monk, {});
        expect(st.keyAbility).toBe('cha');
        expect(st.keyMod).toBe(1);
        expect(st.spellAttack).toBe(1 + (5 + 2));
        expect(st.spellDC).toBe(10 + 1 + (5 + 2));
    });

    it('l\'intestazione (Sag) non coincide con gli innati: il pannello mostra la striscia degli innati', () => {
        expect(innateStatsMatchHeader(monk)).toBe(false);
    });

    // Personaggio vero: classe focus-only, ricalcolato (sc.proficiency segue la progressione di classe)
    const focusClass = (name: string, level: number, focusSpells: string[]): Character => {
        const id = getClassIdByName(name)!;
        // B417: il Monaco ha il grado di classe solo con un incantesimo qi vero (talento Qi Spells), non con un focus qualunque
        const qiFeat = { featId: getFeats().find(f => f.name === 'Qi Spells')!.id, level: 1, source: 'class', slotType: 'class', choiceMap: { qiSpell: 'Inner Upheaval' } };
        const feats = name === 'Monk' && focusSpells.length > 0 ? [qiFeat] : [];
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: id, level, feats } as unknown as Character);
        // il ricalcolo riparte dagli aumenti di caratteristica: i punteggi del caso (Sag 18, Car 14) si impostano dopo
        // focusSpells set by hand after the recalculation: the Monk rank (only "if you have qi spells", B376) is derived again
        return recalculateSpellcastingProficiency({
            ...c, abilityScores: { str: 10, dex: 14, con: 10, int: 10, wis: 18, cha: 14 },
            spellcasting: { ...c.spellcasting!, focusSpells },
        } as Character);
    };

    // Campione Expertise 9°/17°: competenza di attacco e CD degli incantesimi esperto/maestro; gli innati usano la stessa statistica (PC p.298)
    it('Campione: innato esperto al 9°, maestro al 17°; l\'intestazione (Car) coincide, niente striscia diversa', () => {
        const l8 = focusClass('Champion', 8, []);
        expect(getInnateSpellProficiency(l8)).toBe('trained');
        const l9 = focusClass('Champion', 9, []);
        expect(l9.spellcasting?.proficiency).toBe('expert');
        expect(getInnateSpellProficiency(l9)).toBe('expert');
        expect(getInnateEntryStats(l9, {})).toMatchObject({ keyAbility: 'cha', spellAttack: 2 + (9 + 4), spellDC: 10 + 2 + (9 + 4) });
        expect(innateStatsMatchHeader(l9)).toBe(true);
        const l17 = focusClass('Champion', 17, []);
        expect(getInnateSpellProficiency(l17)).toBe('master');
        expect(getInnateEntryStats(l17, {}).spellAttack).toBe(2 + (17 + 6));
        expect(innateStatsMatchHeader(l17)).toBe(true);
    });

    // Monaco Expertise 9°: solo "se hai incantesimi qi"
    it('Monaco livello 9 con incantesimi qi: innato esperto (Car, striscia propria); senza qi resta addestrato', () => {
        const withQi = focusClass('Monk', 9, ['qi-spell']);
        expect(getInnateSpellProficiency(withQi)).toBe('expert');
        expect(getInnateEntryStats(withQi, {})).toMatchObject({ keyAbility: 'cha', spellAttack: 2 + (9 + 4) });
        expect(innateStatsMatchHeader(withQi)).toBe(false);
        expect(withQi.spellcasting?.proficiency).toBe('expert');
        const noQi = focusClass('Monk', 9, []);
        expect(noQi.spellcasting?.proficiency).toBe('untrained'); // B376: no qi spell, no rank in the placeholder entry
        expect(getInnateSpellProficiency(noQi)).toBe('trained');
        expect(getInnateEntryStats(noQi, {}).spellAttack).toBe(2 + (9 + 2));
    });

    // Riga e tiro dei danni di un innato usano lo stesso grado: un trucchetto da oggetto personalizzato (grado fissato a 3) non tira più alto della riga
    // Requisito (Player Core p. 299): il rango di un innato è quello che dà la fonte, anche per un incantesimo di focalizzazione (Dragon Prince);
    // senza, i focus seguono il livello. I trucchetti lo seguono sempre.
    it('getInnateDamageRank: i trucchetti senza grado esplicito, gli altri col grado della fonte (i focus senza grado salgono col livello)', () => {
        expect(getInnateDamageRank({ rank: 0, traits: ['cantrip'] }, 3)).toBeUndefined();
        expect(getInnateDamageRank({ rank: 1, traits: ['focus'] }, 3)).toBe(3);
        expect(getInnateDamageRank({ rank: 1, traits: ['focus'] }, undefined)).toBeUndefined();
        expect(getInnateDamageRank({ rank: 1, traits: [] }, 3)).toBe(3);
        expect(getInnateDamageRank({ rank: 1, traits: [] }, undefined)).toBeUndefined();
    });

    it('chi non ha incantesimi propri (intestazione Car, addestrato) ha l\'intestazione già uguale agli innati', () => {
        const nonCaster = { ...monk, spellcasting: { ...monk.spellcasting!, keyAbility: 'cha' } } as unknown as Character;
        expect(innateStatsMatchHeader(nonCaster)).toBe(true);
    });
});

// SR21 punto 1 («il grado dell'innato dipende dalla tradizione: Perfect Ki alza solo l'occulto, quindi servono strisce per tradizione») e' SUPERATA dal modello
// «una statistica base unica» (coordinatore 2026-11-19): Perfect Ki Expert ha `subfeatures.proficiencies.spellcasting.rank` 2 e alza la base di tutte le fonti
// (Foundry item/feat/document.ts:171-174, spellcasting-entry/document.ts:167-171, migrazione 884; Player Core 1 22951-22954 e 31019-31024: nessuna tradizione).
describe('SR21 (superata): innati con Perfect Ki Expert, una statistica base', () => {
    const feat = (name: string) => getFeats().find(f => f.name === name)!;
    const cf = (name: string, level: number, choiceMap?: Record<string, string>, source: 'class' | 'ancestry' | 'archetype' = 'class') => ({
        featId: feat(name).id, level, source, slotType: source, ...(choiceMap ? { choiceMap } : {}),
    });
    const fighter10 = () => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10,
        heritageId: '3F5ffk7cmnrBhPcT', // Felino Liminale: Detect Magic occulto
        backgroundId: 'zodiac-bound', backgroundChoice: 'underworld-dragon', // Ignition divino
        feats: [
            cf('Blessed One Dedication', 2, undefined, 'archetype'),
            cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' }, 'archetype'),
            // Archetipo Gratuito spento: la Dedizione non vale (attiva, porterebbe i suoi incantesimi qi e l'intestazione su Saggezza, che qui
            // non si misurano). I due talenti stanno in caselle Custom, che non la richiedono
            { ...cf('Perfect Ki Adept', 6), customSlot: true }, { ...cf('Perfect Ki Expert', 10), customSlot: true },
        ],
    } as unknown as Character);

    it('il PG ha un innato occulto e uno divino; l\'intestazione è addestrata Car', () => {
        const c = fighter10();
        const innate = c.spellcasting?.innateSpells ?? [];
        expect(innate.map(s => s.tradition).sort()).toEqual(['divine', 'occult']);
        expect(c.spellcasting?.proficiency).toBe('trained');
        expect(c.spellcasting?.keyAbility).toBe('cha');
    });

    it('occulto e divino esperti (una statistica): +18 e CD 28 con Car +2 (numeri dal livello) per tutti e due', () => {
        const c = fighter10();
        const cha = Math.floor(((c.abilityScores?.cha ?? 10) - 10) / 2);
        const occult = getInnateEntryStats(c, { tradition: 'occult' });
        const divine = getInnateEntryStats(c, { tradition: 'divine' });
        expect(occult.proficiency).toBe('expert');
        expect(occult.spellAttack).toBe(cha + 10 + 4);
        expect(occult.spellDC).toBe(10 + cha + 10 + 4);
        expect(divine.proficiency).toBe('expert'); // prima: addestrato («solo occulto»)
        expect(divine.spellAttack).toBe(cha + 10 + 4);
    });

    it('innateStatsMatchHeader: l\'intestazione mostra il grado della base (esperto), uguale a tutte le voci innate: coincide, niente strisce per tradizione', () => {
        const c = fighter10();
        const entries = c.spellcasting!.innateSpells!;
        expect(innateStatsMatchHeader(c)).toBe(true);
        expect(innateStatsMatchHeader(c, entries)).toBe(true); // prima: false (occulto esperto, divino addestrato)
    });

    it('un solo innato occulto, o un solo divino, con Perfect Ki esperto: l\'intestazione (esperta) coincide con entrambi', () => {
        const c = fighter10();
        const occultOnly = c.spellcasting!.innateSpells!.filter(s => s.tradition === 'occult');
        expect(innateStatsMatchHeader(c, occultOnly)).toBe(true); // prima: false (serviva la striscia)
        const divineOnly = c.spellcasting!.innateSpells!.filter(s => s.tradition === 'divine');
        expect(innateStatsMatchHeader(c, divineOnly)).toBe(true);
    });

    // SR21 punto 3: il QA diceva che Awakened Jewel seminato con choices/choiceMap non produce innati; il ricalcolo li produce
    // (sia con l'_id sia con lo slug del talento), quindi la scelta salvata dall'UI (choiceMap.spell) è letta.
    it('Awakened Jewel con choiceMap.spell o choices[0] (rawId e slug) produce l\'innato occulto in innateSpells', () => {
        const jewel = feat('Awakened Jewel');
        const detectMagic = 'gpzpAAAJ1Lza2JVl';
        for (const featId of [jewel.rawId || jewel.id, 'awakened-jewel']) {
            for (const pick of [{ choiceMap: { spell: detectMagic } }, { choices: [detectMagic] }]) {
                const c = recalculateCharacter({
                    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
                    feats: [{ featId, level: 1, source: 'ancestry', slotType: 'ancestry', ...pick }],
                } as unknown as Character);
                expect(c.spellcasting?.innateSpells).toMatchObject([{ spellId: detectMagic, tradition: 'occult', sourceType: 'feat' }]);
            }
        }
    });

    it('le voci con un\'altra caratteristica (Int) non contano per l\'intestazione Car', () => {
        const c = fighter10();
        expect(innateStatsMatchHeader(c, [{ tradition: 'occult', keyAbility: 'int' }])).toBe(true);
    });
});
