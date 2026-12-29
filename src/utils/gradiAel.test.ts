import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellBaseProficiency, getSpellSources } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { getInnateEntryStats, getInnateSpellProficiency } from './innateSpellStats';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getCauldronTemporaryItemCount } from './witchSimpleFeats';

/**
 * Regole `ActiveEffectLike` dei TALENTI che alzano `system.proficiencies.spellcasting.rank` (la statistica base unica del modello A, spellSources.ts
 * getSpellBaseProficiency), come i `subfeatures`:
 *  - Reclaimant Plea (12°): `min(3, copie)`: 1ª addestrato, 2ª (14°) esperto, 3ª (18°) maestro («you also become an expert ... master of spell attack modifiers and DCs»);
 *  - Vigilant Benediction (12°): `min(2, copie)`: 1ª addestrato, 2ª esperto, la 3ª non alza di piu';
 *  - Listener's Boon (4°): addestrato (subfeatures), esperto dall'11° (`self:level >= 11`);
 *  - Fey Ascension (9°): esperto con Anteater o Gremlin di Fey Influence (predicato `fey-influence:<creatura>`);
 *  - Cauldron (Strega): NON alza nulla, legge il grado (batch di 1 / 2 maestro / 3 leggendario).
 * Osservabili: la base (`getSpellBaseProficiency`) e la CD di `getSpellcastingStats` su un Guerriero senza altre fonti (il grado 12° dell'innato maschererebbe tutto).
 */
const byName = new Map(getFeats().map(f => [f.name, f]));
const rawOf = (n: string) => byName.get(n)!.rawId!;
const slugOf = (n: string) => byName.get(n)!.id;

type Spec = [name: string, level: number, extra?: Record<string, unknown>];
const sheet = (level: number, specs: Spec[], over: Partial<Character> = {}, byId = true): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        feats: specs.map(([n, l, extra]) => ({ featId: byId ? rawOf(n) : slugOf(n), level: l, source: 'class' as const, slotType: 'class' as const, choices: [], ...extra })),
        ...over,
    } as unknown as Character);
const dc = (c: Character) => getSpellcastingStats(c).spellDC;
/** CD di un Guerriero senza incantesimi: 10 + Car/Int... +0 + livello + competenza (0 se non addestrato) */
const expectedDC = (level: number, rank: 'untrained' | 'trained' | 'expert' | 'master') => 10 + (rank === 'untrained' ? 0 : level + { trained: 2, expert: 4, master: 6 }[rank]);

const KR = ['Knight Reclaimant Dedication', 2] as Spec;
const plea = (n: number): Spec[] => [KR, ...[12, 14, 18].slice(0, n).map(l => ['Reclaimant Plea', l] as Spec)];
const KV = ['Knight Vigilant Dedication', 2] as Spec;
const benediction = (n: number): Spec[] => [KV, ...[12, 14, 18].slice(0, n).map(l => ['Vigilant Benediction', l] as Spec)];

describe('Reclaimant Plea: min(3, copie)', () => {
    it.each([[1, 12, 'trained'], [2, 14, 'expert'], [3, 18, 'master']] as const)('%i copie (ultima al livello %i): base %s e CD di conseguenza', (n, level, rank) => {
        const c = sheet(level, plea(n));
        expect(getSpellBaseProficiency(c)).toBe(rank);
        expect(dc(c)).toBe(expectedDC(level, rank));
    });

    it('senza il talento (solo la Dedizione): nessun grado; sotto il 12° nessuno', () => {
        expect(getSpellBaseProficiency(sheet(14, [KR]))).toBe('untrained');
        expect(getSpellBaseProficiency(sheet(11, plea(3)))).toBe('untrained');
    });

    it('invariante del builder: con le 3 copie salvate il grado segue il livello (12° addestrato, 14° esperto, 18° maestro), i talenti restano', () => {
        const c = sheet(18, plea(3));
        const at = (level: number) => recalculateCharacter({ ...c, level } as Character);
        expect([12, 13, 14, 17, 18].map(l => getSpellBaseProficiency(at(l)))).toEqual(['trained', 'trained', 'expert', 'expert', 'master']);
        expect(at(12).feats).toHaveLength(c.feats.length);
        expect(getSpellBaseProficiency(recalculateCharacter({ ...at(12), level: 18 } as Character))).toBe('master'); // risalendo torna
    });

    it('archetipo spento (talento in uno slot archetipo senza Free Archetype): nessun grado; con Free Archetype si', () => {
        const spec = plea(2).map(([n, l]) => [n, l, { slotType: 'archetype' }] as Spec);
        expect(getSpellBaseProficiency(sheet(14, spec))).toBe('untrained');
        expect(getSpellBaseProficiency(sheet(14, spec, { variantRules: { freeArchetype: true } } as unknown as Partial<Character>))).toBe('expert');
    });

    it('slug come _id: stesso grado; il blocco salvato non e\' mai scritto con la base', () => {
        const viaSlug = sheet(14, plea(2), {}, false);
        expect(getSpellBaseProficiency(viaSlug)).toBe('expert');
        expect(viaSlug.spellcasting?.proficiency ?? 'untrained').not.toBe('expert');
        expect(viaSlug.spellcasting?.proficiency ?? 'untrained').toBe(sheet(14, [KR]).spellcasting?.proficiency ?? 'untrained');
    });

    it('alza anche gli innati e le righe innate (stessa base): con 3 copie al 18° l\'innato è maestro (il pavimento dell\'innato è esperto)', () => {
        const base = sheet(18, plea(3));
        const innate = { spellId: 'x', tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [innate] } } as unknown as Character;
        expect(getInnateSpellProficiency(c)).toBe('master');
        expect(getInnateEntryStats(c, { tradition: 'divine' }).proficiency).toBe('master');
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'divine' }).proficiency).toBe('master');
        expect(getSpellSources(c).find(s => s.kind === 'innate')?.proficiency).toBe('master');
        // 14° con 2 copie: l'innato resta esperto (floor del 12° = base): nessun cambiamento
        expect(getInnateSpellProficiency({ ...c, level: 14 } as Character)).toBe('expert');
    });
});

describe('Vigilant Benediction: min(2, copie)', () => {
    it.each([[1, 12, 'trained'], [2, 14, 'expert'], [3, 18, 'expert']] as const)('%i copie (ultima al livello %i): base %s (la 3ª copia non alza oltre esperto)', (n, level, rank) => {
        const c = sheet(level, benediction(n));
        expect(getSpellBaseProficiency(c)).toBe(rank);
        expect(dc(c)).toBe(expectedDC(level, rank));
    });

    it('livello che scende e archetipo spento', () => {
        const c = sheet(18, benediction(3));
        expect(getSpellBaseProficiency(recalculateCharacter({ ...c, level: 13 } as Character))).toBe('trained');
        const off = benediction(2).map(([n, l]) => [n, l, { slotType: 'archetype' }] as Spec);
        expect(getSpellBaseProficiency(sheet(14, off))).toBe('untrained');
    });

    it('slug come _id', () => {
        expect(getSpellBaseProficiency(sheet(14, benediction(2), {}, false))).toBe('expert');
    });
});

describe('Listener\'s Boon: addestrato, esperto dall\'11°', () => {
    const boon = (level: number): Character => sheet(level, [['Campfire Chronicler Dedication', 2], ['Listener\'s Boon', 4]]);
    it('10°: addestrato; 11°: esperto (self:level >= 11); CD di conseguenza', () => {
        expect(getSpellBaseProficiency(boon(10))).toBe('trained');
        expect(getSpellBaseProficiency(boon(11))).toBe('expert');
        expect(dc(boon(11))).toBe(expectedDC(11, 'expert'));
    });

    it('alza anche gli innati (innato addestrato sotto il 12°): all\'11° l\'innato e la riga innata sono esperti con il talento, addestrati senza', () => {
        const innate = { spellId: 'x', tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const withInnate = (c: Character) => ({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: [innate] } }) as unknown as Character;
        const c = withInnate(boon(11));
        expect(getInnateSpellProficiency(c)).toBe('expert');
        expect(getInnateEntryStats(c, { tradition: 'divine' }).proficiency).toBe('expert');
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'divine' }).proficiency).toBe('expert');
        expect(getInnateSpellProficiency(withInnate(boon(10)))).toBe('trained');
    });

    it('invariante del builder (20 → 10 → 20), archetipo spento, slug come _id', () => {
        const c = boon(20);
        expect(getSpellBaseProficiency(recalculateCharacter({ ...c, level: 10 } as Character))).toBe('trained');
        expect(getSpellBaseProficiency(recalculateCharacter({ ...c, level: 3 } as Character))).toBe('untrained'); // sotto il 4° nulla
        const off = sheet(11, [['Campfire Chronicler Dedication', 2], ["Listener's Boon", 4, { slotType: 'archetype' }]]);
        expect(getSpellBaseProficiency(off)).toBe('untrained');
        expect(getSpellBaseProficiency(sheet(11, [['Campfire Chronicler Dedication', 2], ["Listener's Boon", 4]], {}, false))).toBe('expert');
    });
});

describe('Fey Ascension: esperto con Anteater o Gremlin di Fey Influence', () => {
    const fey = (creature: string, spell: string, level = 9): Character => sheet(level, [
        ['Fey Influence', 5, { choices: [JSON.stringify({ creature, spell })] }],
        ['Fey Ascension', 9],
    ]);
    it.each([['anteater', 'grim-tendrils', 'expert'], ['gremlin', 'bane', 'expert'], ['unicorn', 'heal', 'trained'], ['dryad', 'summon-plant-or-fungus', 'trained']] as const)(
        'Fey Influence %s + Fey Ascension: base %s (Fey Influence da solo e\' addestrato)', (creature, spell, rank) => {
            const c = fey(creature, spell);
            expect(getSpellBaseProficiency(c)).toBe(rank);
            expect(dc(c)).toBe(expectedDC(9, rank));
        });

    it('sotto il 9° (Fey Ascension non agisce) addestrato; senza la scelta fatta nessun grado di Fey Ascension; slug come _id', () => {
        expect(getSpellBaseProficiency(fey('anteater', 'grim-tendrils', 7))).toBe('trained');
        const noPick = sheet(9, [['Fey Influence', 5], ['Fey Ascension', 9]]);
        expect(getSpellBaseProficiency(noPick)).toBe('trained');
        const viaSlug = sheet(9, [['Fey Influence', 5, { choices: [JSON.stringify({ creature: 'anteater', spell: 'grim-tendrils' })] }], ['Fey Ascension', 9]], {}, false);
        expect(getSpellBaseProficiency(viaSlug)).toBe('expert');
    });

    it('il predicato resta locale: la scelta Anteater non accende altre regole di Fey Ascension (Medicina dell\'unicorno)', () => {
        const c = fey('anteater', 'grim-tendrils');
        expect(c.skills.find(s => s.name.toLowerCase() === 'medicine')?.proficiency ?? 'untrained').toBe('untrained');
    });
});

describe('Cauldron (Strega): non alza il grado, lo legge', () => {
    it('Cauldron da solo non cambia la base', () => {
        expect(getSpellBaseProficiency(sheet(15, [['Cauldron', 1]]))).toBe('untrained');
    });

    // `CraftingAbility` del Cauldron: maxSlots = ternary(rank == 4, 3, ternary(rank == 3, 2, 1)) sul grado della CD degli incantesimi: «If you have master proficiency in
    // spell DC, you can create a batch of two temporary oils or potions ... legendary ... three» (Player Core 1, riga 14453 e seguenti)
    const witch = (level: number, feats: Spec[] = [['Cauldron', 1]]): Character => {
        const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Witch')!, level } as Character);
        return recalculateCharacter({ ...base, feats: feats.map(([n, l]) => ({ featId: rawOf(n), level: l, source: 'class', slotType: 'class', choices: [] })) } as unknown as Character);
    };
    it.each([[1, 1], [14, 1], [15, 2], [18, 2], [19, 3], [20, 3]] as const)('Strega %i°: lotto di %i oggetti temporanei (esperto al 7°, maestro al 15°, leggendario al 19°)', (level, count) => {
        expect(getCauldronTemporaryItemCount(witch(level))).toBe(count);
    });
    it('senza il talento nessun oggetto; a 11° una Strega con Cauldron, Campfire Chronicler Dedication e Listener\'s Boon (esperto) ha un solo oggetto: il batch cambia solo con il maestro', () => {
        expect(getCauldronTemporaryItemCount(witch(19, []))).toBe(0);
        const withBoon = witch(11, [['Cauldron', 1], ['Campfire Chronicler Dedication', 2], ["Listener's Boon", 4]]);
        expect(getSpellBaseProficiency(withBoon)).toBe('expert'); // il talento c'e' e alza la statistica (la Strega e' gia' esperta al 7°)
        expect(getCauldronTemporaryItemCount(withBoon)).toBe(1);
    });
});

describe('Solo talenti: le regole di classe con lo stesso path non cambiano', () => {
    it('Monaco 10° senza qi con Blessed One resta addestrato (B417: Monk Expertise non arriva senza la fonte)', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 10, feats: [{ featId: rawOf('Blessed One Dedication'), level: 2, source: 'class', slotType: 'class', choices: [] }] } as unknown as Character);
        expect(getSpellSources(c).every(s => s.proficiency === 'trained')).toBe(true);
        expect(getSpellBaseProficiency(c)).toBe('trained');
    });

    // Il caso sopra passa anche senza alcun filtro (Blessed One non ha regole di grado). Questo supera il controllo iniziale del lettore: un talento con una regola
    // di grado ESISTE (Listener's Boon, esperto all'11°), quindi le regole vengono lette; le regole di classe (Monk Expertise, esperto al 9° con i qi spells) non
    // devono arrivare: senza il talento tutto resta addestrato, con il talento solo il suo grado. (Il lettore non guarda mai le regole di classe: il filtro e' difensivo.)
    it('Monaco 11° senza qi con Blessed One e Listener\'s Boon: esperto solo per il Boon (11°), mai per Monk Expertise; senza il Boon addestrato', () => {
        const monk = (withBoon: boolean) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 11,
            feats: [rawOf('Blessed One Dedication'), ...(withBoon ? [rawOf('Campfire Chronicler Dedication'), rawOf("Listener's Boon")] : [])]
                .map(featId => ({ featId, level: 2, source: 'class', slotType: 'class', choices: [] })) } as unknown as Character);
        const without = monk(false);
        expect(getSpellBaseProficiency(without)).toBe('trained');
        expect(getSpellSources(without).every(s => s.proficiency === 'trained')).toBe(true);
        const withBoon = monk(true);
        expect(getSpellBaseProficiency(withBoon)).toBe('expert'); // il Boon all'11°
        expect(getSpellSources(withBoon).find(s => s.id.startsWith('devotion:blessed-one'))?.proficiency).toBe('expert');
        expect(getSpellBaseProficiency({ ...withBoon, level: 10 } as Character)).toBe('trained'); // sotto l'11° il Boon e' addestrato, e Monk Expertise (9°) non arriva
    });
});
