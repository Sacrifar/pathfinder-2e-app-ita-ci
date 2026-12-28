import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getFocusSpellStats, getFocusStatsGroups } from './spellPanelStats';
import { getFocusSpellSource, getSpellSources } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

/**
 * Tradizione e caratteristica degli incantesimi di focalizzazione / di devozione per chi non lancia incantesimi.
 * Regola (Player Core 1, «Focus Points from Multiple Sources», riga 22867-22880 del .txt): avere punti focus da piu' fonti «doesn't change the tradition of
 * your spells; if you had both cleric domain spells and druid order spells, your domain spells would remain divine and the order spells primal».
 * Il blocco unico `character.spellcasting` e' solo il segnaposto neutro (arcano / Carisma): i numeri di ogni incantesimo di focalizzazione vengono dalla SUA fonte
 * (`getSpellSources` / `getFocusSpellStats`), nel pannello, nella stampa e nel tiro.
 * Scheda di prova: Saggezza 18, Carisma 10, cosi' una fonte con Saggezza si distingue dal blocco neutro (Carisma).
 */
const byName = new Map(getFeats().map(f => [f.name, f]));
const spellId = (name: string): string => getSpells().find(s => s.name === name)!.id;

/** Il talento con le Dedizioni che richiede (catena dei prerequisiti che sono talenti), in ordine di presa */
function chain(name: string, acc: string[] = []): string[] {
    const f = byName.get(name);
    if (!f || acc.includes(name)) return acc;
    for (const p of f.prerequisites ?? []) {
        const pn = typeof p === 'string' ? p : (p as { value?: string }).value ?? '';
        if (byName.has(pn)) chain(pn, acc);
    }
    acc.push(name);
    return acc;
}

const sheet = (feats: string[], over: Partial<Character> = {}): Character => {
    const names = [...new Set(feats.flatMap(n => chain(n)))];
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
        abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
        feats: names.map(n => ({ featId: byName.get(n)!.rawId || byName.get(n)!.id, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] })),
        ...over,
    } as unknown as Character);
};

/** tradizione, caratteristica e id della fonte che il pannello, la stampa e il tiro usano per un incantesimo di focalizzazione */
const numbers = (c: Character, spell: string) => {
    const st = getFocusSpellStats(c, spellId(spell));
    return { source: st.source?.id, tradition: st.source?.tradition, ability: st.keyAbility };
};
const group = (c: Character, spell: string) => getFocusStatsGroups(c, c.spellcasting?.focusSpells ?? []).find(g => g.spellIds.includes(spellId(spell)));

describe('Fonti di incantesimi di focalizzazione per chi non lancia incantesimi', () => {
    it('Guerriero con Blessed One: divina, Carisma (fonte propria, non il blocco neutro)', () => {
        const c = sheet(['Blessed One Dedication']);
        expect(c.spellcasting?.focusSpells).toContain(spellId('Lay on Hands'));
        expect(numbers(c, 'Lay on Hands')).toEqual({ source: 'devotion:blessed-one-dedication', tradition: 'divine', ability: 'cha' });
        expect(group(c, 'Lay on Hands')?.tradition).toBe('divine');
    });

    it("Guerriero con Beastmaster's Trance: primale, Carisma", () => {
        const c = sheet(["Beastmaster's Trance"]);
        expect(numbers(c, 'Beastmaster Trance')).toEqual({ source: "devotion:beastmaster's-trance", tradition: 'primal', ability: 'cha' });
        expect(group(c, 'Beastmaster Trance')?.tradition).toBe('primal');
    });

    it('con entrambi: due fonti, due gruppi, ognuno con la propria tradizione (il blocco non ne sceglie una per tutti)', () => {
        const c = sheet(['Blessed One Dedication', "Beastmaster's Trance"]);
        expect(numbers(c, 'Lay on Hands').tradition).toBe('divine');
        expect(numbers(c, 'Beastmaster Trance').tradition).toBe('primal');
        const groups = getFocusStatsGroups(c, c.spellcasting?.focusSpells ?? []);
        expect(groups.map(g => g.tradition).sort()).toEqual(['divine', 'primal']);
        expect(groups.every(g => g.key !== 'block')).toBe(true);
    });

    it('Saggezza: Cultivator (occulta) e Rivethun Emissary (divina) usano Saggezza, non il Carisma del blocco: CD e attacco lo dimostrano', () => {
        const c = sheet(['Cultivator Dedication']);
        const cult = getFocusSpellSource(c, c.spellcasting!.focusSpells![0])!;
        expect(cult.id).toBe('devotion:cultivator-dedication');
        expect([cult.tradition, cult.keyAbility]).toEqual(['occult', 'wis']);
        const st = getFocusSpellStats(c, c.spellcasting!.focusSpells![0]);
        expect(st.keyAbility).toBe('wis');
        expect(st.spellDC).toBe(10 + 4 + 12 + 2); // Saggezza +4, addestrato al 12°: 10 + 4 + 12 + 2 (il blocco neutro darebbe Carisma +0 = 24)
        const riv = sheet(['Rivethun Emissary Dedication']);
        const rs = getFocusSpellSource(riv, riv.spellcasting!.focusSpells![0])!;
        expect([rs.tradition, rs.keyAbility]).toEqual(['divine', 'wis']);
    });

    it('incantatore vero (Chierico): il blocco e gli incantesimi di classe restano divini / Saggezza; l\'incantesimo di Blessed One ha la sua fonte (Carisma)', () => {
        // il blocco di classe si crea con l'inizializzatore (come nella creazione della scheda), poi si prende il talento
        const cleric = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 } } as Character);
        const c = recalculateCharacter({ ...cleric, feats: [{ featId: byName.get('Blessed One Dedication')!.rawId!, level: 2, source: 'class', slotType: 'class', choices: [] }] } as unknown as Character);
        expect(c.spellcasting?.tradition).toBe('divine');
        expect(c.spellcasting?.keyAbility).toBe('wis');
        expect(getSpellcastingStats(c).keyAbility).toBe('wis');
        expect(numbers(c, 'Lay on Hands')).toEqual({ source: 'devotion:blessed-one-dedication', tradition: 'divine', ability: 'cha' });
        expect(getSpellSources(c).some(s => s.kind === 'class' && s.tradition === 'divine' && s.keyAbility === 'wis')).toBe(true);
    });

    it('ricalcolo idempotente con due fonti di tradizioni diverse; le fonti non cambiano ricalcolando', () => {
        const c = sheet(['Blessed One Dedication', "Beastmaster's Trance", 'Perfect Strike']);
        const again = recalculateCharacter(c);
        expect(again.spellcasting).toEqual(c.spellcasting);
        expect(getSpellSources(again)).toEqual(getSpellSources(c));
    });
});

/** Talenti di archetipo senza fonte propria: il testo fissa tradizione e caratteristica e l'incantesimo ricadeva sul blocco neutro (arcano / Carisma) */
const TEXT_FIXED: Array<[feat: string, spell: string, tradition: string, ability: string, source?: string]> = [
    ['Spirit of the Beast', 'Spirit of the Beast', 'primal', 'cha'],
    ["Sun's Fury", "Sun's Fury", 'divine', 'cha'],
    ['Invoke the Crimson Oath', 'Invoke the Crimson Oath', 'divine', 'cha'],
    ['Shall not Falter, Shall not Rout', 'Shall not Falter, Shall not Rout', 'divine', 'cha'],
    ['Blessed Sacrifice', "Protector's Sacrifice", 'divine', 'cha'],
    ['Immortal Lightness', 'Athletic Rush', 'occult', 'wis'],
];

describe('Talenti di archetipo con tradizione e caratteristica nel testo', () => {
    it.each(TEXT_FIXED)('%s: %s e\' %s con %s (non il blocco neutro)', (feat, spell, tradition, ability) => {
        const c = sheet([feat]);
        expect(c.spellcasting?.focusSpells, 'il talento deve dare l\'incantesimo').toContain(spellId(spell));
        const n = numbers(c, spell);
        expect(n.source, 'nessuna fonte: ricade sul blocco').toBeDefined();
        expect([n.tradition, n.ability]).toEqual([tradition, ability]);
        expect(group(c, spell)?.key).not.toBe('block');
    });

    it('Blessed One + Blessed Sacrifice e Cultivator + Immortal Lightness: i due incantesimi stanno nello stesso gruppo (stessi numeri), non in un gruppo «block» a parte', () => {
        const b = sheet(['Blessed Sacrifice']);
        expect(getFocusStatsGroups(b, b.spellcasting?.focusSpells ?? []).map(g => g.tradition)).toEqual(['divine']);
        const k = sheet(['Immortal Lightness']);
        expect(getFocusStatsGroups(k, k.spellcasting?.focusSpells ?? []).map(g => `${g.tradition}/${g.stats.keyAbility}`)).toEqual(['occult/wis']);
    });

    it("Sun's Fury, invariante del builder: sotto il livello del talento la fonte sparisce, il talento resta e risalendo torna; il blocco del solo Sun's Fury e' divino", () => {
        const up = sheet(["Sun's Fury"]);
        expect(numbers(up, "Sun's Fury").tradition).toBe('divine');
        expect(up.spellcasting?.tradition).toBe('divine'); // blocco di chi non ha altro: la tradizione del talento (come Perfect Strike)
        const down = recalculateCharacter({ ...up, level: 1 });
        expect(down.feats.length).toBe(up.feats.length);
        expect(getSpellSources(down).some(s => s.id.startsWith('focus-feat:'))).toBe(false);
        expect(down.spellcasting?.focusSpells ?? []).not.toContain(spellId("Sun's Fury"));
        const back = recalculateCharacter({ ...down, level: 12 });
        expect(numbers(back, "Sun's Fury").tradition).toBe('divine');
        // archetipo spento: il talento in uno slot archetipo senza Free Archetype non da' ne' fonte ne' incantesimo
        const off = sheet(["Sun's Fury"], {});
        const slotted = recalculateCharacter({ ...off, feats: off.feats.map(f => ({ ...f, slotType: 'archetype' as const })) } as Character);
        expect(getSpellSources(slotted).some(s => s.id.startsWith('focus-feat:'))).toBe(false);
        // controprova: la stessa voce nello slot archetipo con Archetipo Gratuito ACCESO torna attiva (la causa e' lo slot, non un talento senza effetto)
        const slottedOn = recalculateCharacter({ ...slotted, variantRules: { ...slotted.variantRules, freeArchetype: true } } as Character);
        expect(getSpellSources(slottedOn).some(s => s.id.startsWith('focus-feat:'))).toBe(true);
    });

    it('incantatore vero con una delle voci nuove (Druido 12° con Spirit of the Beast): caratteristica del testo (Carisma), grado di classe nella tradizione (esperto): CD 26; blocco e fonte di classe invariati', () => {
        const druid = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 } } as Character);
        const feats = chain('Spirit of the Beast').map(n => ({ featId: byName.get(n)!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] }));
        const c = recalculateCharacter({ ...druid, feats } as unknown as Character);
        expect(c.spellcasting?.tradition).toBe('primal');
        expect(c.spellcasting?.keyAbility).toBe('wis');
        const cls = getSpellSources(c).find(s => s.kind === 'class')!;
        expect([cls.tradition, cls.keyAbility]).toEqual(['primal', 'wis']);
        const n = getFocusSpellStats(c, spellId('Spirit of the Beast'));
        expect([n.source?.id, n.source?.tradition, n.keyAbility, n.proficiency]).toEqual(['focus-feat:Spirit of the Beast', 'primal', 'cha', 'expert']);
        expect(n.spellDC).toBe(10 + 0 + 12 + 4); // Carisma +0, livello 12, esperto +4 (prima del lotto: 30 con Saggezza; con il solo grado addestrato: 24)
    });
});

/**
 * Waking Dream (Sleepwalker, Dark Archive Remastered righe 16144-16150): «your spellcasting attribute for these spells is Wisdom»; la tradizione non e' scritta
 * (non indovinata): per chi non lancia incantesimi cambia solo la caratteristica del blocco, la tradizione resta quella neutra; su un incantatore il focus spell
 * resta sulla fonte di classe.
 */
describe('Waking Dream: solo la caratteristica (Saggezza)', () => {
    const SPELL = 'Waking Dream';

    it('Guerriero (Saggezza 18, Carisma 10): attacco e CD con Saggezza, tradizione non inventata (nessuna fonte propria, blocco neutro)', () => {
        const c = sheet([SPELL]);
        expect(c.spellcasting?.focusSpells).toContain(spellId(SPELL));
        const st = getFocusSpellStats(c, spellId(SPELL));
        expect(st.source).toBeUndefined();
        expect(st.keyAbility).toBe('wis');
        expect(st.spellDC).toBe(10 + 4 + 12 + 2); // Saggezza +4, addestrato al 12°
        expect(c.spellcasting?.tradition).toBe('arcane'); // il segnaposto neutro: nessuna tradizione scelta
        expect(group(c, SPELL)?.tradition).toBeUndefined(); // la striscia non mostra una tradizione che il testo non da'
    });

    it('incantatore (Mago): il focus spell resta sulla fonte di classe (Intelligenza), non Saggezza', () => {
        const wizard = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 18, wis: 14, cha: 10 } } as Character);
        const feats = chain(SPELL).map(n => ({ featId: byName.get(n)!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] }));
        const c = recalculateCharacter({ ...wizard, feats } as unknown as Character);
        const st = getFocusSpellStats(c, spellId(SPELL));
        expect(st.keyAbility).toBe('int');
        expect(c.spellcasting?.keyAbility).toBe('int');
    });

    it('invariante del builder: sotto il livello del talento il blocco torna neutro (Carisma) e risalendo torna Saggezza; ricalcolo idempotente', () => {
        const up = sheet([SPELL]);
        const down = recalculateCharacter({ ...up, level: 1 });
        expect(down.feats.length).toBe(up.feats.length);
        expect(down.spellcasting?.keyAbility).toBe('cha');
        const back = recalculateCharacter({ ...down, level: 12 });
        expect(getFocusSpellStats(back, spellId(SPELL)).keyAbility).toBe('wis');
        expect(recalculateCharacter(back).spellcasting).toEqual(back.spellcasting);
    });
});

describe('Red Mantis Assassin: Basic Red Mantis Magic', () => {
    it('divina e Carisma («Your key spellcasting ability for these spells is Charisma», Lost Omens: World Guide, Basic Red Mantis Magic)', () => {
        const c = sheet(['Mantis Form']); // la catena porta Red Mantis Assassin Dedication e Basic Red Mantis Magic
        const entry = getSpellSources(c).find(s => s.kind === 'archetype');
        expect(entry, 'la dedica ha la sua voce di incantesimi').toBeDefined();
        expect([entry!.tradition, entry!.keyAbility]).toEqual(['divine', 'cha']);
        expect(numbers(c, 'Mantis Form')).toMatchObject({ tradition: 'divine', ability: 'cha' });
    });
});

/**
 * Modello «una statistica, la piu' alta» (decisione del coordinatore 2026-11-19): la competenza in attacco e CD degli incantesimi e' UNA statistica del
 * personaggio, qualunque sia la tradizione (PC1 22951-22954 e 31019-31024; Foundry item/spellcasting-entry/document.ts:167-171, migrazione 884). Una fonte
 * di devozione / talento focus parte addestrata (o come dice il suo talento) e prende il grado piu' alto tra le voci di incantesimi PROPRIE (classe, dedica,
 * apparizione), senza filtro di tradizione; la tradizione resta per l'etichetta, la caratteristica e' quella della fonte; l'innato non e' una voce.
 */
describe('Grado piu\' alto (una statistica) nelle fonti di devozione e focus-feat', () => {
    const withFeats = (cls: string, names: string[]): Character => {
        const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 } } as Character);
        const feats = [...new Set(names.flatMap(n => chain(n)))].map(n => ({ featId: byName.get(n)!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] }));
        return recalculateCharacter({ ...base, feats } as unknown as Character);
    };

    it('Chierico 12° con Blessed One: Lay on Hands ha il grado del Chierico (esperto), con la caratteristica del talento (Carisma)', () => {
        const c = withFeats('Cleric', ['Blessed One Dedication']);
        const st = getFocusSpellStats(c, spellId('Lay on Hands'));
        expect([st.source?.tradition, st.keyAbility, st.proficiency]).toEqual(['divine', 'cha', 'expert']);
    });

    it('due voci della stessa tradizione con gradi diversi: vince la piu\' alta (Cleric Dedication + Expert Cleric Spellcasting = esperto, Oracle Dedication = addestrato, Blessed One)', () => {
        const feats = (names: string[], level: number) => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
            feats: [...new Set(names.flatMap(n => chain(n)))].map(n => ({ featId: byName.get(n)!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] })),
        } as unknown as Character);
        const divineEntries = (c: Character) => getSpellSources(c).filter(s => s.kind === 'archetype' && s.tradition === 'divine').map(s => s.proficiency);
        // la sola Cleric Dedication: addestrata; con Expert Cleric Spellcasting: esperta
        const trainedOnly = feats(['Cleric Dedication', 'Blessed One Dedication'], 14);
        expect(divineEntries(trainedOnly)).toEqual(['trained']);
        expect(getFocusSpellStats(trainedOnly, spellId('Lay on Hands')).proficiency).toBe('trained');
        const mixed = feats(['Expert Cleric Spellcasting', 'Oracle Dedication', 'Blessed One Dedication'], 14);
        // due voci divine con gradi propri diversi (esperta / addestrata): la base e' esperto, quindi dopo il correttivo «una statistica base» salgono entrambe
        expect(divineEntries(mixed)).toEqual(['expert', 'expert']);
        const st = getFocusSpellStats(mixed, spellId('Lay on Hands'));
        expect([st.source?.tradition, st.keyAbility, st.proficiency]).toEqual(['divine', 'cha', 'expert']); // vince la piu' alta
        // lo stesso a parti invertite (l'ordine delle voci non conta)
        const swapped = feats(['Oracle Dedication', 'Expert Cleric Spellcasting', 'Blessed One Dedication'], 14);
        expect(getFocusSpellStats(swapped, spellId('Lay on Hands')).proficiency).toBe('expert');
    });

    it('Guerriero con Blessed One: addestrato (nessun grado divino da cui prendere)', () => {
        const c = sheet(['Blessed One Dedication']);
        expect(getFocusSpellStats(c, spellId('Lay on Hands')).proficiency).toBe('trained');
    });

    it('Mago con un focus divino (Blessed One): il grado del Mago anche se la tradizione e\' un\'altra (una statistica): 8° esperto, 5° addestrato, 15° maestro; tradizione e caratteristica restano della fonte', () => {
        const c = withFeats('Wizard', ['Blessed One Dedication']); // 12°
        const st = getFocusSpellStats(c, spellId('Lay on Hands'));
        expect([st.source?.tradition, st.keyAbility, st.proficiency]).toEqual(['divine', 'cha', 'expert']);
        const at = (level: number) => getFocusSpellStats(recalculateCharacter({ ...c, level } as Character), spellId('Lay on Hands')).proficiency;
        expect([at(5), at(8), at(15)]).toEqual(['trained', 'expert', 'master']);
        expect(getSpellSources(c).find(s => s.kind === 'class')?.tradition).toBe('arcane');
    });

    it('Druido 12° con Blessed One (focus divino): il grado del Druido (esperto) con Carisma: CD 26; e con Spirit of the Beast (primale): CD 26', () => {
        const dc = (names: string[], spell: string) => getFocusSpellStats(withFeats('Druid', names), spellId(spell));
        expect(dc(['Blessed One Dedication'], 'Lay on Hands')).toMatchObject({ proficiency: 'expert', keyAbility: 'cha', spellDC: 10 + 0 + 12 + 4 });
        expect(dc(['Spirit of the Beast'], 'Spirit of the Beast')).toMatchObject({ proficiency: 'expert', keyAbility: 'cha', spellDC: 26 });
    });

    it('il grado segue il livello: Chierico 5° (addestrato) e 12° (esperto)', () => {
        const c = withFeats('Cleric', ['Blessed One Dedication']);
        const low = recalculateCharacter({ ...c, level: 5 } as Character);
        expect(getFocusSpellStats(low, spellId('Lay on Hands')).proficiency).toBe('trained');
        expect(getFocusSpellStats(c, spellId('Lay on Hands')).proficiency).toBe('expert');
    });

    it('l\'innato entra nella statistica base (decisione 2026-11-19): un innato divino alza il focus divino di un Guerriero 12° a esperto; senza innati resta addestrato', () => {
        const base = sheet(['Blessed One Dedication']);
        expect(getFocusSpellStats(base, spellId('Lay on Hands')).proficiency).toBe('trained');
        const innate = { spellId: spellId('Bless'), tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [innate] } } as unknown as Character;
        expect(getFocusSpellStats(c, spellId('Lay on Hands')).proficiency).toBe('expert');
    });

    it('due talenti di tradizioni diverse sulla stessa scheda e ricalcolo idempotente', () => {
        const c = sheet(["Sun's Fury", 'Spirit of the Beast', 'Immortal Lightness']);
        expect(numbers(c, "Sun's Fury").tradition).toBe('divine');
        expect(numbers(c, 'Spirit of the Beast').tradition).toBe('primal');
        expect(numbers(c, 'Athletic Rush')).toMatchObject({ tradition: 'occult', ability: 'wis' });
        const again = recalculateCharacter(c);
        expect(again.spellcasting).toEqual(c.spellcasting);
    });
});
