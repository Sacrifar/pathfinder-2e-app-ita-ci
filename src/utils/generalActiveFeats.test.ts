/**
 * Lotto 4c, gruppo generali (Bardo, Ladro, Guardiano, Ranger, talenti di abilita'): i rilevatori e i calcolatori leggono
 * i talenti ATTIVI (Archetipo Gratuito) e, dove danno un effetto, EFFETTIVI (livello della voce <= livello del PG).
 *  (a) talento in slot 'archetype' con Archetipo Gratuito spento -> nessun effetto; con freeArchetype:true -> effetto.
 *  (b) voce sopra il livello del PG -> nessun effetto; a livello pari -> effetto; la voce resta in `character.feats`.
 * Un lettore rimesso sul grezzo (`character.feats`) rende rossi questi test.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { hasAssuredKnowledge } from './assuredKnowledge';
import { hasBardicLoreFeat } from './bardicLore';
import { hasEclecticSkill } from './bardSkills';
import { hasCaptivatingIntensity } from './captivatorFeats';
import { hasEnigmasKnowledge, hasEnigmasKnowledgePrerequisite } from './enigmasKnowledge';
import { hasEsotericPolymath } from './esotericPolymath';
import { hasLingeringComposition } from './lingeringComposition';
import { hasStudiousCapacity } from './studiousCapacity';
import { hasTrueHypercognition } from './trueHypercognition';
import { hasUltimatePolymath } from './ultimatePolymath';
import { hasVersatilePerformance } from './versatilePerformance';
import { hasVersatileSignature } from './versatileSignature';
import { getAdditionalMuses, getMultifariousMuseCount, hasMaxMultifariousMuse, hasMultifariousMuse } from './multifariousMuse';
import { hasEnchantingShot } from './eldritchArcherFeats';
import { getGuardianArmorResistance, hasBodyguardFeat, hasGroupTauntFeat, hasShieldSalvationFeat } from './guardianTaunt';
import { getMaxPrey } from './rangerHuntPrey';
import { getAvailableDebilitations } from './rogueDebilitations';
import { hasArchetypeSneakAttack } from './rogueRacket';
import { getMagicalTricksterSpellModifiers } from './rogueSneakAttack';
import { hasDiscordantVoice } from './bardComposition';
import { hasBardSoulsight, hasPerfectEncore } from './bardFeatEffects';
import { getMaxPreparedTactics, getTacticsFolioSize } from './commanderTactics';
import { getPreparedGadgetSlots } from './craftingSlots';
import { hasEldritchShot } from './eldritchShotStrike';
import { hasFacelessTrickster } from './facelessTrickster';
import { getEnvenomDebilitations } from './vishkanyaVenom';
import { ensureEldritchTricksterDedication, ELDRITCH_TRICKSTER_GRANT } from './rogueEldritchTrickster';
import { recalculateCharacter } from './characterRecalculator';
import { isBardicLore } from './bardicLore';
import { getFeats } from '../data/pf2e-loader';

const ROGUE = 'LO9STvskJemPkiAI';

const feat = (featId: string, level: number, slotType: CharacterFeat['slotType'] = 'class', extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType, ...extra });

const hero = (level: number, feats: CharacterFeat[], opts: { freeArchetype?: boolean; classId?: string; extra?: Partial<Character> } = {}): Character => ({
    ...createEmptyCharacter(),
    classId: opts.classId ?? getClassIdByName('Bard')!,
    level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: opts.freeArchetype ?? false },
    feats,
    ...opts.extra,
}) as Character;

/**
 * Un rilevatore booleano: (a) slot archetype con Archetipo Gratuito spento/acceso, (b) sopra il livello / a livello pari.
 * `dedication`: la Dedizione che un talento d'archetipo richiede, in una casella di classe (sempre attiva: decide solo il posto del talento).
 */
function checkDetector(name: string, detector: (c: Character) => boolean, featId: string, featLevel: number, opts: { classId?: string; extra?: Partial<Character> } = {}, dedication: CharacterFeat[] = []) {
    describe(name, () => {
        it('(a) in slot archetype: falso con Archetipo Gratuito spento, vero con freeArchetype:true', () => {
            const feats = [...dedication, feat(featId, featLevel, 'archetype')];
            expect(detector(hero(featLevel, feats, { ...opts, freeArchetype: false }))).toBe(false);
            expect(detector(hero(featLevel, feats, { ...opts, freeArchetype: true }))).toBe(true);
        });
        it('(b) voce sopra il livello del PG: nessun effetto (la voce resta); a livello pari: effetto', () => {
            const c = hero(featLevel - 1, [...dedication, feat(featId, featLevel)], opts);
            expect(detector(c)).toBe(false);
            expect(c.feats.filter(f => f.featId === featId)).toHaveLength(1);
            expect(detector({ ...c, level: featLevel })).toBe(true);
        });
    });
}

describe('Bardo: talenti di abilita\' e di musa (getEffectiveFeats)', () => {
    checkDetector('hasAssuredKnowledge', hasAssuredKnowledge, 'assured-knowledge', 2);
    checkDetector('hasBardicLoreFeat', hasBardicLoreFeat, 'bardic-lore', 2);
    checkDetector('hasEclecticSkill', hasEclecticSkill, 'eclectic-skill', 2);
    checkDetector('hasCaptivatingIntensity', hasCaptivatingIntensity, 'captivating-intensity', 4, {}, [feat('captivator-dedication', 2)]);
    checkDetector('hasEnigmasKnowledge', hasEnigmasKnowledge, 'enigma\'s-knowledge', 2);
    checkDetector('hasEnigmasKnowledgePrerequisite (Assured Knowledge)', hasEnigmasKnowledgePrerequisite, 'assured-knowledge', 2);
    checkDetector('hasEsotericPolymath', hasEsotericPolymath, 'esoteric-polymath', 2);
    checkDetector('hasLingeringComposition', hasLingeringComposition, 'lingering-composition', 2);
    checkDetector('hasStudiousCapacity', hasStudiousCapacity, 'studious-capacity', 16);
    checkDetector('hasTrueHypercognition', hasTrueHypercognition, 'true-hypercognition', 18);
    checkDetector('hasUltimatePolymath', hasUltimatePolymath, 'ultimate-polymath', 18);
    checkDetector('hasVersatilePerformance', hasVersatilePerformance, 'versatile-performance', 4);
    checkDetector('hasVersatileSignature', hasVersatileSignature, 'versatile-signature', 8);
    checkDetector('hasMultifariousMuse', hasMultifariousMuse, 'multifarious-muse', 4);
    checkDetector('hasEnchantingShot (Eldritch Archer)', hasEnchantingShot, 'enchanting-shot', 8, {}, [feat('eldritch-archer-dedication', 6)]);
});

describe('Bardic Lore: la competenza nasce dal ricalcolo solo con il talento effettivo', () => {
    const bardicLoreSkill = (c: Character) => c.skills.find(s => isBardicLore(s.name));

    it('Bardic Lore di livello 2 su un PG di livello 1: nessuna competenza; a livello 2: compare; la voce resta sempre', () => {
        const feats = [feat('bardic-lore', 2)];
        const low = recalculateCharacter(hero(1, feats, { extra: { classSpecializationId: 'enigma' } }));
        expect(bardicLoreSkill(low)).toBeUndefined();
        expect(low.feats.some(f => f.featId === 'bardic-lore')).toBe(true);
        const atLevel = recalculateCharacter(hero(2, feats, { extra: { classSpecializationId: 'enigma' } }));
        expect(bardicLoreSkill(atLevel)?.proficiency).toBe('trained');
        // tornando sotto livello la competenza sparisce dal ricalcolo da zero, la voce no
        const back = recalculateCharacter({ ...atLevel, level: 1 });
        expect(bardicLoreSkill(back)).toBeUndefined();
        expect(back.feats.some(f => f.featId === 'bardic-lore')).toBe(true);
    });

    it('in slot archetype con Archetipo Gratuito spento: nessuna competenza; acceso: compare', () => {
        const feats = [feat('bardic-lore', 2, 'archetype')];
        expect(bardicLoreSkill(recalculateCharacter(hero(2, feats, { freeArchetype: false })))).toBeUndefined();
        expect(bardicLoreSkill(recalculateCharacter(hero(2, feats, { freeArchetype: true })))?.proficiency).toBe('trained');
    });
});

describe('Multifarious Muse: effetto sulle muse (effettivo) e contatore del builder (attivo)', () => {
    const mm = (level: number, choices: string[], slotType: CharacterFeat['slotType'] = 'class', freeArchetype = false) =>
        hero(level, [feat('multifarious-muse', 4, slotType, { choices })], { freeArchetype, extra: { classSpecializationId: 'enigma' } });

    it('le muse aggiuntive contano solo se il talento e\' effettivo', () => {
        expect(getAdditionalMuses(mm(4, ['maestro']))).toEqual(['maestro']);
        expect(getAdditionalMuses(mm(3, ['maestro']))).toEqual([]);
        expect(getAdditionalMuses(mm(4, ['maestro'], 'archetype', false))).toEqual([]);
        expect(getAdditionalMuses(mm(4, ['maestro'], 'archetype', true))).toEqual(['maestro']);
    });

    it('il contatore (limite di 3 prese) conta le voci attive anche sopra il livello, non quelle inattive', () => {
        const three = hero(2, [feat('multifarious-muse', 4), feat('multifarious-muse', 8), feat('multifarious-muse', 12)]);
        expect(getMultifariousMuseCount(three)).toBe(3);
        expect(hasMaxMultifariousMuse(three)).toBe(true);
        const inactive = hero(12, [feat('multifarious-muse', 4), feat('multifarious-muse', 8, 'archetype'), feat('multifarious-muse', 12)]);
        expect(getMultifariousMuseCount(inactive)).toBe(2);
        expect(getMultifariousMuseCount({ ...inactive, variantRules: { ...inactive.variantRules, freeArchetype: true } })).toBe(3);
    });
});

describe('Guardiano', () => {
    const guardian = { classId: getClassIdByName('Guardian') };
    checkDetector('hasBodyguardFeat', hasBodyguardFeat, 'bodyguard', 2, guardian);
    checkDetector('hasGroupTauntFeat', hasGroupTauntFeat, 'group-taunt', 4, guardian);
    checkDetector('hasShieldSalvationFeat', hasShieldSalvationFeat, 'shield-salvation', 14, guardian);

    it('Unyielding Force: la resistenza dell\'armatura sale solo con il talento effettivo', () => {
        const base = 1 + Math.floor(20 / 2);
        const boosted = 6 + Math.floor(20 / 2);
        const f = feat('unyielding-force', 20);
        expect(getGuardianArmorResistance(hero(19, [f], guardian))).toBe(1 + Math.floor(19 / 2));
        expect(getGuardianArmorResistance(hero(20, [f], guardian))).toBe(boosted);
        expect(getGuardianArmorResistance(hero(20, [feat('unyielding-force', 20, 'archetype')], { ...guardian, freeArchetype: false }))).toBe(base);
        expect(getGuardianArmorResistance(hero(20, [feat('unyielding-force', 20, 'archetype')], { ...guardian, freeArchetype: true }))).toBe(boosted);
    });
});

describe('Ranger: Hunt Prey', () => {
    const ranger = { classId: getClassIdByName('Ranger') };
    it('Double Prey / Triple Threat alzano il massimo di prede solo se effettivi', () => {
        expect(getMaxPrey(hero(8, [feat('double-prey', 8)], ranger))).toBe(2);
        expect(getMaxPrey(hero(7, [feat('double-prey', 8)], ranger))).toBe(1);
        expect(getMaxPrey(hero(8, [feat('double-prey', 8, 'archetype')], { ...ranger, freeArchetype: false }))).toBe(1);
        expect(getMaxPrey(hero(8, [feat('double-prey', 8, 'archetype')], { ...ranger, freeArchetype: true }))).toBe(2);
        expect(getMaxPrey(hero(15, [feat('triple-threat', 15)], ranger))).toBe(3);
        expect(getMaxPrey(hero(14, [feat('triple-threat', 15)], ranger))).toBe(1);
    });
});

describe('Ladro', () => {
    const rogue = (level: number, feats: CharacterFeat[], freeArchetype = false) =>
        hero(level, feats, { classId: ROGUE, freeArchetype, extra: { classSpecializationId: 'racket_scoundrel' } });

    it('Precise Debilitations compare tra le debilitazioni solo se il talento e\' effettivo', () => {
        const ids = (c: Character) => getAvailableDebilitations(c).map(d => d.id);
        expect(ids(rogue(10, [feat('precise-debilitations', 10)]))).toContain('precision-damage');
        expect(ids(rogue(9, [feat('precise-debilitations', 10)]))).not.toContain('precision-damage');
        expect(ids(rogue(10, [feat('precise-debilitations', 10, 'archetype')], false))).not.toContain('precision-damage');
        expect(ids(rogue(10, [feat('precise-debilitations', 10, 'archetype')], true))).toContain('precision-damage');
    });

    it('Sneak Attacker (archetipo): vero solo con il talento effettivo', () => {
        // la Dedizione sta in una casella di classe: decide solo il posto (o il livello) di Sneak Attacker
        const nonRogue = (level: number, feats: CharacterFeat[], freeArchetype: boolean) => hero(level, [feat('rogue-dedication', 2), ...feats], { classId: getClassIdByName('Fighter')!, freeArchetype });
        expect(hasArchetypeSneakAttack(nonRogue(6, [feat('sneak-attacker', 6, 'archetype')], false))).toBe(false);
        expect(hasArchetypeSneakAttack(nonRogue(6, [feat('sneak-attacker', 6, 'archetype')], true))).toBe(true);
        expect(hasArchetypeSneakAttack(nonRogue(6, [feat('sneak-attacker', 8, 'class')], false))).toBe(false);
        expect(hasArchetypeSneakAttack(nonRogue(8, [feat('sneak-attacker', 8, 'class')], false))).toBe(true);
    });

    it('Magical Trickster: il tick sul danno degli incantesimi c\'e\' solo con il talento effettivo', () => {
        const ticks = (c: Character) => getMagicalTricksterSpellModifiers(c).length;
        expect(ticks(rogue(4, [feat('magical-trickster', 4)]))).toBe(1);
        expect(ticks(rogue(3, [feat('magical-trickster', 4)]))).toBe(0);
        expect(ticks(rogue(4, [feat('magical-trickster', 4, 'archetype')], false))).toBe(0);
        expect(ticks(rogue(4, [feat('magical-trickster', 4, 'archetype')], true))).toBe(1);
    });

    it('Eldritch Trickster: la rigenerazione della Dedizione concessa resta sul grezzo (ensureGrantedFeats)', () => {
        const c = hero(4, [], { classId: ROGUE, extra: { classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard' } });
        const out = ensureEldritchTricksterDedication(c);
        expect(out.feats.some(f => f.featId.includes('wizard-dedication') || f.grantedBy)).toBe(true);
        // la voce concessa resta in `feats` e un secondo passaggio non la duplica
        expect(ensureEldritchTricksterDedication(out).feats).toHaveLength(out.feats.length);
    });

    it('Eldritch Trickster: una copia propria INATTIVA della Dedizione (slot archetype, Archetipo Gratuito spento) non copre la concessione ne\' la duplica', () => {
        const own = feat('wizard-dedication', 2, 'archetype');
        const c = hero(4, [own], { classId: ROGUE, freeArchetype: false, extra: { classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard' } });
        const granted = (c2: Character) => c2.feats.filter(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT);
        const out = ensureEldritchTricksterDedication(c);
        // la copia manuale inattiva resta nell'elenco (builder-mode: niente si cancella) e la concessione viene creata comunque
        expect(out.feats).toContain(own);
        expect(granted(out)).toHaveLength(1);
        expect(out.feats).toHaveLength(2);
        // secondo passaggio: idempotente, la voce concessa non si duplica
        const again = ensureEldritchTricksterDedication(out);
        expect(again).toBe(out);
        expect(granted(again)).toHaveLength(1);
        // controprova: con Archetipo Gratuito acceso la copia propria e' attiva e a livello 2 > 1: non copre ancora la concessione di livello 1
        const active = ensureEldritchTricksterDedication({ ...c, variantRules: { ...c.variantRules, freeArchetype: true } });
        expect(active.feats).toContain(own);
        expect(granted(active)).toHaveLength(1);
        // una copia propria inattiva di livello 1 (che se attiva coprirebbe la concessione) non la sopprime
        const own1 = feat('wizard-dedication', 1, 'archetype');
        const c1 = { ...c, feats: [own1] };
        expect(granted(ensureEldritchTricksterDedication(c1))).toHaveLength(1);
        expect(granted(ensureEldritchTricksterDedication({ ...c1, variantRules: { ...c1.variantRules, freeArchetype: true } }))).toHaveLength(0);
    });
});

describe('Sistemi con controllo di livello proprio (getActiveFeats: la voce di Archetipo Gratuito spento non conta, il livello resta quello del file)', () => {
    it('Discordant Voice (Bardo 18)', () => {
        expect(hasDiscordantVoice(hero(18, [feat('discordant-voice', 18, 'archetype')]))).toBe(false);
        expect(hasDiscordantVoice(hero(18, [feat('discordant-voice', 18, 'archetype')], { freeArchetype: true }))).toBe(true);
        expect(hasDiscordantVoice(hero(17, [feat('discordant-voice', 18)]))).toBe(false);
        expect(hasDiscordantVoice(hero(18, [feat('discordant-voice', 18)]))).toBe(true);
    });

    it('Perfect Encore (20) e Soulsight del Bardo (8)', () => {
        expect(hasPerfectEncore(hero(20, [feat('perfect-encore', 20, 'archetype')]))).toBe(false);
        expect(hasPerfectEncore(hero(20, [feat('perfect-encore', 20, 'archetype')], { freeArchetype: true }))).toBe(true);
        expect(hasBardSoulsight(hero(8, [feat('soulsight-bard', 8, 'archetype')]))).toBe(false);
        expect(hasBardSoulsight(hero(8, [feat('soulsight-bard', 8, 'archetype')], { freeArchetype: true }))).toBe(true);
        expect(hasBardSoulsight(hero(7, [feat('soulsight-bard', 8)]))).toBe(false);
    });

    it('Comandante: Tactical Expansion e Efficient Preparation contano solo se attivi', () => {
        const cmd = { classId: getClassIdByName('Commander') };
        expect(getTacticsFolioSize(hero(5, [feat('tactical-expansion', 4)], cmd))).toBe(7);
        expect(getTacticsFolioSize(hero(5, [feat('tactical-expansion', 4, 'archetype')], { ...cmd, freeArchetype: false }))).toBe(5);
        expect(getTacticsFolioSize(hero(5, [feat('tactical-expansion', 4, 'archetype')], { ...cmd, freeArchetype: true }))).toBe(7);
        expect(getMaxPreparedTactics(hero(5, [feat('efficient-preparation', 4, 'archetype')], { ...cmd, freeArchetype: false }))).toBe(3);
        expect(getMaxPreparedTactics(hero(5, [feat('efficient-preparation', 4, 'archetype')], { ...cmd, freeArchetype: true }))).toBe(4);
        // il livello proprio del file: una voce sopra il livello dato non conta
        expect(getTacticsFolioSize(hero(3, [feat('tactical-expansion', 4)], cmd))).toBe(5);
    });

    it('Inventore: Ubiquitous Gadgets in piu\' (seconda presa) solo se attiva e a livello', () => {
        const inv = { classId: getClassIdByName('Inventor') };
        const base = [feat('DQN7YC7s7T0pL6Aa', 1), feat('ny0nfGTDUE4p8TtO', 14)];
        const slots = (second: CharacterFeat, freeArchetype: boolean, level = 14) => getPreparedGadgetSlots(hero(level, [...base, second], { ...inv, freeArchetype }));
        const off = slots(feat('ny0nfGTDUE4p8TtO', 14, 'archetype'), false);
        expect(slots(feat('ny0nfGTDUE4p8TtO', 14, 'archetype'), true)).toBe(off + 2);
        expect(slots(feat('ny0nfGTDUE4p8TtO', 14, 'class'), false)).toBe(off + 2);
        expect(slots(feat('ny0nfGTDUE4p8TtO', 16, 'class'), false, 14)).toBe(off);
    });

    it('Eldritch Archer Dedication (Eldritch Shot) in slot archetype: serve Archetipo Gratuito', () => {
        const dedication = (freeArchetype: boolean) => hero(6, [feat('eldritch-archer-dedication', 2, 'archetype')], { classId: getClassIdByName('Fighter')!, freeArchetype });
        expect(hasEldritchShot(dedication(false))).toBe(false);
        expect(hasEldritchShot(dedication(true))).toBe(true);
        expect(hasEldritchShot(hero(6, [feat('eldritch-archer-dedication', 8, 'archetype')], { freeArchetype: true }))).toBe(false);
    });

    it('Faceless Trickster (Bardo)', () => {
        expect(hasFacelessTrickster(hero(8, [feat('faceless-trickster', 8, 'archetype')]))).toBe(false);
        expect(hasFacelessTrickster(hero(8, [feat('faceless-trickster', 8, 'archetype')], { freeArchetype: true }))).toBe(true);
        expect(hasFacelessTrickster(hero(7, [feat('faceless-trickster', 8)]))).toBe(false);
    });

    it('Debilitating Venom (Vishkanya): la scelta salvata conta solo se la voce e\' attiva e a livello', () => {
        const dv = getFeats().find(f => f.name === 'Debilitating Venom')!;
        const entry = (slotType: CharacterFeat['slotType'], level: number): CharacterFeat => ({
            featId: dv.rawId || dv.id, level, source: 'ancestry', slotType, choices: ['stumbling'],
        });
        const ids = (c: Character) => getEnvenomDebilitations(c).map(d => d.id);
        expect(ids(hero(5, [entry('ancestry', 5)]))).toEqual(['stumbling']);
        expect(ids(hero(5, [entry('archetype', 5)]))).toEqual([]);
        expect(ids(hero(5, [entry('archetype', 5)], { freeArchetype: true }))).toEqual(['stumbling']);
        expect(ids(hero(4, [entry('ancestry', 5)]))).toEqual([]);
    });
});
