import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { recalculateSpellcastingProficiency } from './recalcDefenses';
import { getInnateEntryStats } from './innateSpellStats';
import { getSpellcastingStats } from './spellStats';
import { checkPrerequisites } from './prereqValidator';
import { getFocusSpellSource, getSpellSources, getTraditionProficiency } from './spellSources';
import { getArchetypeFeatFocusGrants } from './archetypeSpellFeats';

// SR8: registro delle fonti di incantesimi. Regola: Player Core p.403 (caratteristica e grado possono variare da una fonte
// all'altra) e p.298 (i punti focus da più fonti non cambiano la tradizione; si usa la caratteristica della fonte).

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const cf = (name: string, level: number, choiceMap?: Record<string, string>, source: 'class' | 'ancestry' | 'archetype' = 'class') => ({
    featId: feat(name).id, level, source, slotType: source, ...(choiceMap ? { choiceMap } : {}),
});
const mk = (className: string, level: number, feats: unknown[] = [], extra: Partial<Character> = {}): Character => ({
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classes.find(c => c.name === className)!.id, level, feats, ...extra,
}) as unknown as Character;
/** Incantatore di classe con il blocco di lancio di un vero personaggio (tradizione, caratteristica, slot): `mk` da solo non lo costruisce. */
const caster = (className: string, level: number, tradition: 'arcane' | 'divine' | 'occult' | 'primal', keyAbility: 'int' | 'wis' | 'cha', feats: unknown[]): Character => mk(className, level, feats, {
    spellcasting: { tradition, keyAbility, proficiency: 'trained', spellcastingType: tradition === 'arcane' && keyAbility === 'int' ? 'prepared' : 'spontaneous', spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 } },
} as unknown as Partial<Character>);
const byId = (c: Character, prefix: string) => getSpellSources(c).find(s => s.id.startsWith(prefix));

const LAY_ON_HANDS = 'zNN9212H2FGfM7VS';

describe('SR8 lotto 1: parità con i numeri di oggi (nessun numero cambia)', () => {
    const abilityScores = { str: 10, dex: 10, con: 10, int: 18, wis: 18, cha: 14 };
    const entry = (proficiency: 'trained' | 'expert' | 'master', slug = 'wizard') => ({
        archetype: slug, archetypeSlug: slug, tradition: 'arcane' as const, spellcastingType: 'prepared' as const,
        keyAbility: 'int' as const, proficiency, spellSlots: {}, knownSpells: [], cantrips: 0,
    });

    it('incantatore di classe: la fonte di classe ha i numeri dell\'intestazione', () => {
        const c = {
            ...createEmptyCharacter(), level: 7, classId: 'class-1', abilityScores,
            spellcasting: { tradition: 'arcane', keyAbility: 'int', proficiency: 'expert', spellcastingType: 'prepared', spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 } },
        } as unknown as Character;
        const src = getSpellSources(c).find(s => s.kind === 'class')!;
        expect(src).toMatchObject({ tradition: 'arcane', keyAbility: 'int', proficiency: 'expert' });
        expect(getSpellcastingStats(c, { kind: 'source', source: src })).toEqual(getSpellcastingStats(c, { kind: 'class' }));
    });

    it('voce di dedica (archetypeEntry / archetypeEntries / apparizione): i numeri della voce', () => {
        const c = {
            ...createEmptyCharacter(), level: 5, classId: 'class-1', abilityScores,
            spellcasting: { tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellcastingType: 'spontaneous', spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 },
                archetypeEntry: entry('trained'), archetypeEntries: [entry('master', 'cleric')], apparitionEntry: entry('expert', 'animist') },
        } as unknown as Character;
        const sources = getSpellSources(c);
        expect(sources.map(s => s.id)).toEqual(['archetype:wizard', 'archetype:cleric', 'apparition']);
        for (const e of [c.spellcasting!.archetypeEntry!, c.spellcasting!.archetypeEntries![0], c.spellcasting!.apparitionEntry!]) {
            const src = sources.find(s => s.id === (e.archetypeSlug === 'animist' ? 'apparition' : `archetype:${e.archetypeSlug}`))!;
            expect(getSpellcastingStats(c, { kind: 'source', source: src })).toEqual(getSpellcastingStats(c, { kind: 'archetype', entry: e }));
        }
    });

    it('innati: la fonte innata ha i numeri di getInnateEntryStats (Guerriero 5 e 12)', () => {
        for (const level of [5, 12]) {
            const c = recalculateCharacter(mk('Fighter', level, [cf('Efreeti Magic', 1, undefined, 'ancestry')]));
            const src = byId(c, 'innate')!;
            expect(src).toMatchObject({ tradition: 'arcane', keyAbility: 'cha', proficiency: level >= 12 ? 'expert' : 'trained' });
            expect(getSpellcastingStats(c, { kind: 'source', source: src })).toEqual(getSpellcastingStats(c, { kind: 'innate' }));
            expect(getSpellcastingStats(c, { kind: 'source', source: src }).spellAttack).toBe(getInnateEntryStats(c, {}).spellAttack);
        }
    });

    it('classi con soli focus: Campione (Car, esperto al 9°), Monaco con qi (Sag) e Monaco senza qi (nessuna fonte di classe)', () => {
        const champion = recalculateCharacter(mk('Champion', 9));
        const champSrc = byId(champion, 'class')!;
        expect(champSrc).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(getSpellcastingStats(champion, { kind: 'source', source: champSrc })).toEqual(getSpellcastingStats(champion, { kind: 'class' }));

        const qi = recalculateCharacter(mk('Monk', 9, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        const qiSrc = byId(qi, 'class')!;
        expect(qiSrc).toMatchObject({ tradition: 'divine', keyAbility: 'wis', proficiency: 'expert' });
        expect(getSpellcastingStats(qi, { kind: 'source', source: qiSrc })).toEqual(getSpellcastingStats(qi, { kind: 'class' }));

        const noQi = recalculateCharacter(mk('Monk', 9));
        expect(byId(noQi, 'class')).toBeUndefined();
        // SR8b (revisione opus, punto 3): il Ranger ha la fonte di classe solo con un incantesimo del guardiano, come il Monaco con il qi.
        // (Prima questo test confermava il contrario: Ranger 1 senza warden spells con fonte primale/Sag/addestrato.)
        const ranger = recalculateCharacter(mk('Ranger', 1));
        expect(byId(ranger, 'class')).toBeUndefined();
        expect(getTraditionProficiency(ranger, 'primal')).toBe('untrained');
        const warden = recalculateCharacter(mk('Ranger', 1, [cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' })]));
        expect(byId(warden, 'class')).toMatchObject({ tradition: 'primal', keyAbility: 'wis', proficiency: 'trained' });
        expect(getTraditionProficiency(warden, 'primal')).toBe('trained');
    });

    it('un personaggio senza incantesimi non ha fonti', () => {
        expect(getSpellSources(recalculateCharacter(mk('Fighter', 5)))).toEqual([]);
        expect(getTraditionProficiency(recalculateCharacter(mk('Fighter', 5)), 'divine')).toBe('untrained');
    });
});

describe('SR8 lotto 1: fonte di un incantesimo di focalizzazione', () => {
    it('Lay on Hands (Blessed One, Guerriero): divino, Carisma, addestrato', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [cf('Blessed One Dedication', 2, undefined, 'archetype')]));
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ id: 'devotion:blessed-one-dedication', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained' });
    });

    it('Archetipo Gratuito spento: Blessed One Dedication a mano nello slot archetipo è inattiva, Lay on Hands non è elencato; acceso sì', () => {
        const feats = () => [cf('Blessed One Dedication', 2, undefined, 'archetype')];
        const off = recalculateCharacter(mk('Fighter', 12, feats(), { variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: false } }));
        expect(getSpellSources(off).some(s => s.id === 'devotion:blessed-one-dedication')).toBe(false);
        expect(getFocusSpellSource(off, LAY_ON_HANDS)).toBeUndefined();
        const on = recalculateCharacter(mk('Fighter', 12, feats()));
        expect(getSpellSources(on).some(s => s.id === 'devotion:blessed-one-dedication')).toBe(true);
        expect(getFocusSpellSource(on, LAY_ON_HANDS)).toBeDefined();
        // la voce non è cancellata: riaccendendo la variante torna
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        expect(getFocusSpellSource(back, LAY_ON_HANDS)).toBeDefined();
    });

    it('Archetipo Gratuito spento: un talento focus (Holy Bloom) a mano nello slot archetipo non dà fonte né grant', () => {
        const feats = () => [cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' }, 'archetype')];
        const off = recalculateCharacter(mk('Fighter', 4, feats(), { variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: false } }));
        expect(byId(off, 'focus-feat:Holy Bloom')).toBeUndefined();
        expect(getArchetypeFeatFocusGrants(off)).toEqual([]);
        const on = recalculateCharacter(mk('Fighter', 4, feats()));
        expect(byId(on, 'focus-feat:Holy Bloom')).toBeDefined();
    });

    it('Holy Bloom: divino, Saggezza, addestrato', () => {
        const c = recalculateCharacter(mk('Fighter', 4, [cf('Rose Warden Dedication', 2), cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]));
        const spells = byId(c, 'focus-feat:Holy Bloom')!.focusSpellIds!;
        expect(spells.length).toBe(1);
        expect(getFocusSpellSource(c, spells[0])).toMatchObject({ tradition: 'divine', keyAbility: 'wis', proficiency: 'trained' });
    });

    it('qi del Monaco: la fonte è la classe (divino, Sag); un focus senza fonte propria segue la classe', () => {
        const c = recalculateCharacter(mk('Monk', 9, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        const qiId = spellId('Inner Upheaval');
        expect(getFocusSpellSource(c, qiId)).toMatchObject({ kind: 'class', tradition: 'divine', keyAbility: 'wis', proficiency: 'expert' });
    });
});

describe('SR8 lotto 2: B419, Guerriero 12 + Blessed One + Efreeti Magic', () => {
    const feats = () => [cf('Blessed One Dedication', 2, undefined, 'archetype'), cf('Efreeti Magic', 1, undefined, 'ancestry')];

    it('Lay on Hands resta divino/Car, l\'innato è arcano/Car/esperto; il grado è UNO (statistica base, innato esperto dal 12°): anche Lay on Hands è esperto', () => {
        const c = recalculateCharacter(mk('Fighter', 12, feats()));
        // modello «una statistica base unica» (coordinatore 2026-11-19, Foundry actor/creature/document.ts:435-437 e spellcasting-entry/document.ts:167-171):
        // tradizione e caratteristica sono della fonte, il grado e' la base (prima: addestrato, «competenza propria di ogni fonte»)
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(byId(c, 'innate')).toMatchObject({ tradition: 'arcane', keyAbility: 'cha', proficiency: 'expert' });
        expect(getTraditionProficiency(c, 'divine')).toBe('expert');
        expect(getTraditionProficiency(c, 'arcane')).toBe('expert');
    });

    it('il blocco unico non viene più sovrascritto dalla tradizione/competenza dell\'innato', () => {
        const c = recalculateCharacter(mk('Fighter', 12, feats()));
        expect(c.spellcasting?.proficiency).toBe('trained'); // prima: expert (grado dell'innato al 12°)
        const blessedOnly = recalculateCharacter(mk('Fighter', 12, [feats()[0]]));
        expect(c.spellcasting?.tradition).toBe(blessedOnly.spellcasting?.tradition);
        expect(c.spellcasting?.keyAbility).toBe(blessedOnly.spellcasting?.keyAbility);
        expect(c.spellcasting?.proficiency).toBe(blessedOnly.spellcasting?.proficiency);
    });

    it('ricalcolo ripetuto stabile e innato-only invariato (blocco = innato, Car, addestrato / esperto al 12°)', () => {
        const c = recalculateCharacter(mk('Fighter', 12, feats()));
        const again = recalculateCharacter(c);
        expect(again.spellcasting).toEqual(c.spellcasting);
        for (const level of [5, 12]) {
            const only = recalculateCharacter(mk('Fighter', level, [feats()[1]]));
            expect(only.spellcasting).toMatchObject({ tradition: 'arcane', keyAbility: 'cha', proficiency: level >= 12 ? 'expert' : 'trained' });
            expect(recalculateCharacter(only).spellcasting).toEqual(only.spellcasting);
        }
    });

    it('una scheda salvata con il blocco sporco dal bug (arcano / esperto) lo riporta al neutro al primo ricalcolo', () => {
        const fresh = recalculateCharacter(mk('Fighter', 12, feats()));
        const dirty = { ...fresh, spellcasting: { ...fresh.spellcasting!, tradition: 'arcane' as const, proficiency: 'expert' as const } };
        expect(recalculateCharacter(dirty).spellcasting?.proficiency).toBe('trained');
    });

    // SR8b (revisione opus, punto 4): la scheda sporca con tradizione NON neutra (occulta / Sag / esperto, es. un innato occulto
    // scritto nel blocco dal vecchio codice) torna al neutro: tradizione, caratteristica e grado, non solo il grado.
    it('scheda sporca con tradizione occulta, Sag, esperto: ripristinata a arcano/Car/addestrato', () => {
        const fresh = recalculateCharacter(mk('Fighter', 12, feats()));
        const dirty = { ...fresh, spellcasting: { ...fresh.spellcasting!, tradition: 'occult' as const, keyAbility: 'wis' as const, proficiency: 'expert' as const } };
        const healed = recalculateCharacter(dirty);
        expect(healed.spellcasting).toMatchObject({ tradition: fresh.spellcasting!.tradition, keyAbility: fresh.spellcasting!.keyAbility, proficiency: 'trained' });
        expect(healed.spellcasting?.tradition).not.toBe('occult');
        expect(healed.spellcasting?.keyAbility).toBe('cha');
        // il blocco torna neutro (addestrato); il focus prende la base (innato esperto al 12°, statistica unica, 2026-11-19)
        expect(getFocusSpellSource(healed, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
    });

    // SR8b (punto 4): l'innato DIVINO mancava. Scheda costruita a mano (nessun ricalcolo: il registro legge innateSpells e i talenti
    // così come sono), perché nessun talento di ascendenza con spell fissa divina è comodo da seminare nei test.
    it('innato divino + Blessed One: la fonte innata è divina/Car al grado degli innati (esperto al 12°) e il focus prende la stessa base (esperto; sotto il 12° addestrato)', () => {
        const base = mk('Fighter', 12, [cf('Blessed One Dedication', 2, undefined, 'archetype')]);
        const innate = { spellId: spellId('Bless'), tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const c = {
            ...base,
            spellcasting: { tradition: 'arcane', keyAbility: 'cha', proficiency: 'trained', spellcastingType: 'spontaneous', spellSlots: {}, knownSpells: [], focusPool: { current: 1, max: 1 }, innateSpells: [innate] },
        } as unknown as Character;
        expect(byId(c, 'innate')).toMatchObject({ id: 'innate:divine:cha', tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' }); // base: innato esperto al 12° (2026-11-19)
        expect(getTraditionProficiency(c, 'divine')).toBe('expert');
        expect(getFocusSpellSource({ ...c, level: 5 } as Character, LAY_ON_HANDS)?.proficiency).toBe('trained');
        expect(getTraditionProficiency({ ...c, level: 5 } as Character, 'divine')).toBe('trained');
    });
});

describe('SR8 lotto 2: B092, Perfect Ki alza solo l\'occulto', () => {
    const ded = cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' });
    const pk = (level: number) => [cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10), cf('Perfect Ki Exemplar', 14), cf('Perfect Ki Grandmaster', 18)].filter(f => f.level <= level);

    // SUPERATO dal modello «una statistica base unica» (coordinatore 2026-11-19): la decisione B092 / SR8b / SR21 «Perfect Ki alza solo l'occulto» (dal testo
    // «occult spell attack rolls and DCs») non c'e' piu': il `subfeatures.proficiencies.spellcasting.rank` 2 / 2 / 3 di Perfect Ki alza la statistica base come ogni
    // altro talento (Foundry item/feat/document.ts:171-174, spellcasting-entry/document.ts:167-171, migrazione 884). Tradizione e caratteristica restano della fonte.
    it('Guerriero 10 con Holy Bloom (divino, Sag) + Perfect Ki Expert: Holy Bloom divino/Sag e Perfect Ki occulto/Sag, ENTRAMBI esperti (una statistica)', () => {
        const c = recalculateCharacter(mk('Fighter', 10, [cf('Rose Warden Dedication', 2), cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' }), ded, ...pk(10)]));
        expect(byId(c, 'focus-feat:Holy Bloom')).toMatchObject({ tradition: 'divine', keyAbility: 'wis', proficiency: 'expert' });
        // SR8b punto 7: i qi spell della Student of Perfection sono occulti con Saggezza (Qi Spells "come un monaco")
        expect(byId(c, 'focus-feat:Perfect Ki Expert')).toMatchObject({ tradition: 'occult', keyAbility: 'wis', proficiency: 'expert' });
        expect(getTraditionProficiency(c, 'divine')).toBe('expert');
        expect(getTraditionProficiency(c, 'occult')).toBe('expert');
    });

    it('Perfect Ki Grandmaster: maestro in tutte le fonti (una statistica), la tradizione di ognuna resta la sua', () => {
        const c = recalculateCharacter(mk('Fighter', 18, [cf('Rose Warden Dedication', 2), cf('Holy Bloom', 4, { holyBloomDomain: 'freedom' }), ded, ...pk(18)]));
        expect(getTraditionProficiency(c, 'occult')).toBe('master');
        expect(getTraditionProficiency(c, 'divine')).toBe('master');
    });

    it('Monaco 10 con qi + Perfect Ki: qi divino (grado di classe, Sag), Perfect Ki occulto esperto (Sag)', () => {
        const c = recalculateCharacter(mk('Monk', 10, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' }), ded, ...pk(10)]));
        expect(byId(c, 'class')).toMatchObject({ tradition: 'divine', keyAbility: 'wis', proficiency: 'expert' }); // Monaco: esperto al 9°
        expect(byId(c, 'focus-feat:Perfect Ki Expert')).toMatchObject({ tradition: 'occult', keyAbility: 'wis', proficiency: 'expert' });
        // Monaco 8: il qi è ancora addestrato, ma il Perfect Ki di livello 6 non dà grado (solo dal Perfect Ki Expert)
        const l8 = recalculateCharacter(mk('Monk', 8, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' }), ded, ...pk(8)]));
        expect(byId(l8, 'class')).toMatchObject({ proficiency: 'trained' });
        expect(byId(l8, 'focus-feat:Perfect Ki Adept')).toMatchObject({ tradition: 'occult', proficiency: 'trained' });
    });

    it('un innato occulto (Awakened Jewel) riceve il grado di Perfect Ki; uno divino no', () => {
        const jewel = feat('Awakened Jewel');
        const entry = { featId: jewel.rawId || jewel.id, level: 1, source: 'ancestry' as const, choices: [spellId('Detect Magic')], choiceMap: { spell: spellId('Detect Magic') } };
        const c = recalculateCharacter(mk('Fighter', 10, [entry, ded, ...pk(10)]));
        const innate = getSpellSources(c).find(s => s.kind === 'innate')!;
        expect(innate).toMatchObject({ tradition: 'occult', proficiency: 'expert' });
    });
});

describe('SR8b punto 1: il blocco neutro non prende i valori di Monaco/Ranger senza la loro fonte (B419)', () => {
    const blessed = () => cf('Blessed One Dedication', 2, undefined, 'archetype');
    const efreeti = () => cf('Efreeti Magic', 1, undefined, 'ancestry');
    const fighter = recalculateCharacter(mk('Fighter', 5, [blessed(), efreeti()]));

    it('Monaco 5 senza Qi Spells + Blessed One + Efreeti Magic: Lay on Hands divino/Car/addestrato, blocco come il Guerriero (non divino/Sag)', () => {
        const c = recalculateCharacter(mk('Monk', 5, [blessed(), efreeti()]));
        expect(byId(c, 'class')).toBeUndefined();
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'trained' });
        expect(c.spellcasting?.keyAbility).toBe('cha');
        expect(c.spellcasting).toMatchObject({ tradition: fighter.spellcasting!.tradition, keyAbility: fighter.spellcasting!.keyAbility, proficiency: 'trained' });
        expect(recalculateCharacter(c).spellcasting).toEqual(c.spellcasting); // stabile
    });

    it('Ranger 5 senza incantesimi del guardiano + Blessed One + Efreeti Magic: stessa cosa (non primale/Sag)', () => {
        const c = recalculateCharacter(mk('Ranger', 5, [blessed(), efreeti()]));
        expect(byId(c, 'class')).toBeUndefined();
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'trained' });
        expect(c.spellcasting).toMatchObject({ tradition: fighter.spellcasting!.tradition, keyAbility: 'cha', proficiency: 'trained' });
        expect(recalculateCharacter(c).spellcasting).toEqual(c.spellcasting);
    });

    it('con la fonte vera (Monaco con qi, Ranger con Initiate Warden) il blocco di classe resta quello di classe', () => {
        const qi = recalculateCharacter(mk('Monk', 5, [blessed(), efreeti(), cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        expect(byId(qi, 'class')).toMatchObject({ kind: 'class' });
        const warden = recalculateCharacter(mk('Ranger', 5, [cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' })]));
        expect(warden.spellcasting).toMatchObject({ tradition: 'primal', keyAbility: 'wis' });
    });
});

describe('SR8b punto 2: le voci del registro che seguono la classe prendono tradizione e grado della classe', () => {
    it('Bardo 9 con Hymn of Healing: occulto / Car / esperto (grado di classe, non addestrato fisso)', () => {
        const c = recalculateCharacter(caster('Bard', 9, 'occult', 'cha', [cf('Hymn of Healing', 1)]));
        const cls = byId(c, 'class')!;
        expect(cls).toMatchObject({ tradition: 'occult', keyAbility: 'cha', proficiency: 'expert' });
        expect(byId(c, 'devotion:hymn-of-healing')).toMatchObject({ tradition: 'occult', keyAbility: 'cha', proficiency: 'expert' });
        expect(getFocusSpellSource(c, spellId('Hymn of Healing'))).toMatchObject({ id: 'devotion:hymn-of-healing', proficiency: 'expert' });
        // il grado segue il livello: addestrato al 1°, esperto al 9°, maestro al 15° (Bardo)
        expect(getFocusSpellSource(recalculateCharacter(caster('Bard', 1, 'occult', 'cha', [cf('Hymn of Healing', 1)])), spellId('Hymn of Healing'))?.proficiency).toBe('trained');
    });

    it('Mago 12 con Time Mage Dedication: arcano / Int / esperto', () => {
        const c = recalculateCharacter(caster('Wizard', 12, 'arcane', 'int', [cf('Time Mage Dedication', 2, undefined, 'archetype')]));
        expect(getFocusSpellSource(c, '3wmX7htzOXiHLdAn')).toMatchObject({ id: 'devotion:time-mage-dedication', tradition: 'arcane', keyAbility: 'int', proficiency: 'expert' });
    });

    it('le voci con numeri propri restano fisse: Blessed One su un Chierico 12 è ancora divino/Car; il grado è quello del Chierico nella tradizione (esperto)', () => {
        const c = recalculateCharacter(caster('Cleric', 12, 'divine', 'wis', [cf('Blessed One Dedication', 2, undefined, 'archetype')]));
        // tradizione e caratteristica restano quelle della voce; il grado (decisione del coordinatore 2026-11-19, sf2-tradizione-devozione): la competenza
        // nella CD e nell'attacco divini e' una sola, quindi Lay on Hands prende il grado del Chierico (prima: addestrato, grado proprio della fonte)
        expect(byId(c, 'devotion:blessed-one-dedication')).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
    });

    it('senza fonte di classe né di dedica la voce ripiega sui valori del registro (addestrato)', () => {
        const at = (level: number) => getFocusSpellSource(recalculateCharacter(mk('Fighter', level, [cf('Time Mage Dedication', 2, undefined, 'archetype')])), '3wmX7htzOXiHLdAn');
        expect(at(11)).toMatchObject({ tradition: 'arcane', keyAbility: 'int', proficiency: 'trained' });
        // il talento dà anche Time Sense come trucchetto innato: dal 12° il grado degli innati (esperto) è la statistica base
        expect(at(12)).toMatchObject({ tradition: 'arcane', keyAbility: 'int', proficiency: 'expert' });
    });
});

describe('SR8b punto 4: talenti costruiti per _id Foundry (rawId), non per slug', () => {
    const byRaw = (name: string, level: number, choiceMap?: Record<string, string>, source: 'class' | 'ancestry' | 'archetype' = 'class') => {
        const f = feat(name);
        expect(f.rawId).toBeTruthy();
        expect(f.rawId).not.toBe(f.id);
        return { featId: f.rawId!, level, source, slotType: source, ...(choiceMap ? { choiceMap } : {}) };
    };

    it('Blessed One Dedication per _id: stessa fonte di devozione di quella per slug', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [byRaw('Blessed One Dedication', 2, undefined, 'archetype')]));
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ id: 'devotion:blessed-one-dedication', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained' });
    });

    it('Hymn of Healing per _id su un Bardo: segue ancora la classe', () => {
        const c = recalculateCharacter(caster('Bard', 9, 'occult', 'cha', [byRaw('Hymn of Healing', 1)]));
        expect(byId(c, 'devotion:hymn-of-healing')).toMatchObject({ tradition: 'occult', keyAbility: 'cha', proficiency: 'expert' });
    });

    it('Holy Bloom per _id: fonte focus-feat divina/Sag/addestrata', () => {
        const c = recalculateCharacter(mk('Fighter', 4, [byRaw('Rose Warden Dedication', 2), byRaw('Holy Bloom', 4, { holyBloomDomain: 'freedom' })]));
        expect(byId(c, 'focus-feat:Holy Bloom')).toMatchObject({ tradition: 'divine', keyAbility: 'wis', proficiency: 'trained' });
    });
});

describe('SR8b punto 6: i talenti focus con tradizione ma senza attributo propri seguono la classe', () => {
    it('Ranger 9 con Initiate Warden: primale / Sag / esperto (non Car addestrato)', () => {
        const c = recalculateCharacter(mk('Ranger', 9, [cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' })]));
        const spell = byId(c, 'focus-feat:Initiate Warden')!.focusSpellIds![0];
        expect(getFocusSpellSource(c, spell)).toMatchObject({ id: 'focus-feat:Initiate Warden', tradition: 'primal', keyAbility: 'wis', proficiency: 'expert' });
        expect(byId(c, 'class')).toMatchObject({ proficiency: 'expert' });
    });

    it('Ranger 9 con Heal Companion + Initiate Warden: ogni incantesimo del guardiano ha i numeri di classe', () => {
        const c = recalculateCharacter(mk('Ranger', 9, [cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' }), cf('Heal Companion', 1)]));
        expect(getFocusSpellSource(c, spellId('Heal Companion'))).toMatchObject({ kind: 'class', tradition: 'primal', keyAbility: 'wis', proficiency: 'expert' });
    });

    it('i talenti con tradizione propria restano fissi: Shadow Magic del Mago resta occulto / Car; il grado e\' quello del Mago (una statistica)', () => {
        const c = recalculateCharacter(caster('Wizard', 12, 'arcane', 'int', [cf('Shadowdancer Dedication', 8), cf('Shadow Magic', 10, { shadowMagicSpell: 'Shadow Jump' })]));
        // tradizione e caratteristica sono della fonte; il grado (modello «una statistica, la piu' alta», coordinatore 2026-11-19; PC1 22951-22954 e
        // 31019-31024, Foundry spellcasting-entry/document.ts:167-171): quello del Mago (esperto al 12°). Prima: addestrato, grado proprio della fonte.
        expect(byId(c, 'focus-feat:Shadow Magic')).toMatchObject({ tradition: 'occult', keyAbility: 'cha', proficiency: 'expert' });
    });
});

describe('SR8b punto 7: Student of Perfection, qi spell occulti con Saggezza', () => {
    const ded = () => cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' }, 'archetype');

    it('un Guerriero con la dedica e il talento Qi Spells: il qi spell ha una fonte occulta / Sag / addestrata', () => {
        const c = recalculateCharacter(mk('Fighter', 4, [ded(), cf('Qi Spells', 2, { qiSpell: 'Inner Upheaval' }, 'archetype')]));
        expect(getFocusSpellSource(c, spellId('Inner Upheaval'))).toMatchObject({ tradition: 'occult', keyAbility: 'wis', proficiency: 'trained' });
    });

    it('il Monaco con qi spells ha ancora la fonte di classe (divina), non quella della dedica', () => {
        const c = recalculateCharacter(mk('Monk', 9, [ded(), cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        expect(getFocusSpellSource(c, spellId('Inner Upheaval'))).toMatchObject({ kind: 'class', tradition: 'divine', keyAbility: 'wis' });
    });
});

describe('SR8b punto 5a: innato occulto + Perfect Ki con un\'altra fonte (Blessed One); la regola «solo occulto» e\' superata dal modello «una statistica base unica»', () => {
    it('Guerriero 10 + Blessed One + Awakened Jewel + Student of Perfection con Perfect Ki Expert: l\'innato occulto è esperto (e anche gli altri)', () => {
        const jewel = feat('Awakened Jewel');
        const entry = { featId: jewel.rawId || jewel.id, level: 1, source: 'ancestry' as const, choices: [spellId('Detect Magic')], choiceMap: { spell: spellId('Detect Magic') } };
        const ded = cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' }, 'archetype');
        const c = recalculateCharacter(mk('Fighter', 10, [cf('Blessed One Dedication', 2, undefined, 'archetype'), entry, ded, cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10)]));
        const innate = byId(c, 'innate')!;
        expect(innate).toMatchObject({ tradition: 'occult', proficiency: 'expert' });
        // chi legge la striscia / il tiro con la tradizione dell'innato vede lo stesso grado (SpellsPanel: lotto 3 passa `tradition`)
        expect(getInnateEntryStats(c, { tradition: 'occult' }).proficiency).toBe('expert');
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'occult' }).proficiency).toBe('expert');
        expect(getSpellcastingStats(c, { kind: 'source', source: innate }).proficiency).toBe('expert');
        // modello «una statistica base unica» (2026-11-19): Perfect Ki (rank 2) alza la base, quindi anche un innato di un'altra tradizione (prima: addestrato, «solo occulto»)
        expect(getInnateEntryStats(c, { tradition: 'divine' }).proficiency).toBe('expert');
    });
});

describe('SR8b punto 5b: i prerequisiti leggono le fonti, non solo il blocco unico', () => {
    const check = (prereq: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, c).met;
    const blessed = () => cf('Blessed One Dedication', 2, undefined, 'archetype');

    it('Guerriero 12 + Blessed One + Efreeti Magic: «expert in spell DCs» è soddisfatto (innato esperto al 12°), al 5° no', () => {
        const efreeti = cf('Efreeti Magic', 1, undefined, 'ancestry');
        expect(check('expert in spell DCs', recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti])))).toBe(true);
        expect(check('expert in spell DCs', recalculateCharacter(mk('Fighter', 5, [blessed(), efreeti])))).toBe(false);
        // solo Blessed One (addestrato): non basta
        expect(check('expert in spell DCs', recalculateCharacter(mk('Fighter', 12, [blessed()])))).toBe(false);
    });

    it('Guerriero + Blessed One: «ability to cast divine spells» sì, «arcane» no (il blocco neutro non conta come arcano)', () => {
        const c = recalculateCharacter(mk('Fighter', 5, [blessed()]));
        expect(check('ability to cast divine spells', c)).toBe(true);
        expect(check('ability to cast arcane spells', c)).toBe(false);
        expect(check('ability to cast occult spells', c)).toBe(false);
    });

    it('Guerriero + Blessed One + innato occulto (Awakened Jewel): «ability to cast occult spells» e «divine» entrambi soddisfatti', () => {
        const jewel = feat('Awakened Jewel');
        const entry = { featId: jewel.rawId || jewel.id, level: 1, source: 'ancestry' as const, choices: [spellId('Detect Magic')], choiceMap: { spell: spellId('Detect Magic') } };
        const c = recalculateCharacter(mk('Fighter', 5, [blessed(), entry]));
        expect(check('ability to cast occult spells', c)).toBe(true);
        expect(check('ability to cast divine spells', c)).toBe(true);
        expect(check('ability to cast primal spells', c)).toBe(false);
    });

    it('Guerriero + Blessed One + innato divino (scheda a mano): «ability to cast divine spells» soddisfatto', () => {
        const base = mk('Fighter', 12, []);
        const innate = { spellId: spellId('Bless'), tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const c = { ...base, spellcasting: { tradition: 'arcane', keyAbility: 'cha', proficiency: 'trained', spellcastingType: 'spontaneous', spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 }, innateSpells: [innate] } } as unknown as Character;
        expect(check('ability to cast divine spells', c)).toBe(true);
        expect(check('ability to cast arcane spells', c)).toBe(false);
    });

    it('non regressione: un Mago ha ancora arcano e i suoi gradi (esperto al 7°)', () => {
        const c = recalculateCharacter(caster('Wizard', 7, 'arcane', 'int', []));
        expect(check('ability to cast arcane spells', c)).toBe(true);
        expect(check('ability to cast divine spells', c)).toBe(false);
        expect(check('expert in spell DCs', c)).toBe(true);
    });
});

describe('SR8: parità del blocco (focusOnlyCastingRank): la riscrittura del blocco nei casi già coperti non cambia', () => {
    it('Monaco senza qi con un innato: il blocco resta addestrato, stabile al ricalcolo', () => {
        const c = recalculateCharacter(mk('Monk', 9, [cf('Efreeti Magic', 1, undefined, 'ancestry')]));
        expect(c.spellcasting?.proficiency).toBe('trained');
        expect(recalculateSpellcastingProficiency(recalculateCharacter(c)).spellcasting?.proficiency).toBe('trained');
    });
});
