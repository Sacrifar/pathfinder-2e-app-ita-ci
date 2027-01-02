/**
 * Un talento con una scelta ancora da fare (audit delle scelte dei talenti, ST-01…ST-06): finché la casella è vuota le regole che
 * la aspettano non agiscono e non compaiono (niente righe «solo se: <opzione>», niente sensi o Velocità «situazionali», niente
 * Colpo senza tipo, niente riga «scelta ancora da fare»); a scelta fatta compare esattamente ciò che è stato scelto.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const labels: Parameters<typeof getFeatPlanChoices>[1] = { language: 'en', t: key => key, getName: entity => entity.name };

const feat = (name: string) => {
    const found = getFeats().find(f => f.name === name);
    if (!found?.rawId) throw new Error(`talento ${name} assente`);
    return found as typeof found & { rawId: string };
};

/** Scelte nell'ordine delle caselle del talento; '' = casella vuota. `by`: l'identificativo con cui la voce è salvata */
const entry = (name: string, choices: string[] = [], level = 1, by: 'id' | 'rawId' = 'rawId'): CharacterFeat =>
    ({ featId: feat(name)[by], level, source: 'bonus', ...(choices.length ? { choices } : {}) }) as unknown as CharacterFeat;

const sheet = (feats: CharacterFeat[], options: { level?: number; ancestry?: string; heritage?: string } = {}): Character => {
    const heritage = options.heritage ? getHeritages().find(h => h.name === options.heritage) : undefined;
    if (options.heritage && !heritage) throw new Error(`eredità ${options.heritage} assente`);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: options.level ?? 20,
        ancestryId: ancestries.find(a => a.name === (options.ancestry ?? 'Human'))!.id, ...(heritage ? { heritageId: heritage.id } : {}), feats,
    } as Character);
};

/** Ciò che pannello e tiri mostrano di una fonte: righe da confermare, righe sotto un interruttore, spunte sul tiro */
const rowsOf = (character: Character, source: string): string[] => {
    const effects = collectSituationalEffects(character);
    const line = (e: { kind?: string; type?: string; selectors?: string[]; rollAtoms?: string[] }) => `${e.kind} ${e.type ?? ''} ${(e.selectors ?? []).join(',')}: ${(e.rollAtoms ?? []).join(', ')}`;
    return [
        ...effects.unresolved.filter(e => e.source.name === source).map(e => `da confermare ${line(e)}`),
        ...effects.rollModifiers.filter(e => e.source.name === source).map(e => `sul tiro ${line(e)}`),
        ...effects.groups.flatMap(g => g.effects.filter(e => e.source.name === source).map(e => `interruttore ${g.toggle} ${line(e)}`)),
        ...listOptionalRollModifiers(character, { forStrike: true }).filter(m => m.source === source).map(m => `spunta ${(m.conditions ?? []).join(', ')}`),
    ];
};
const joined = (rows: string[]) => rows.join(' | ');

/** Sensi e Velocità che la barra in alto dà come «Situazionali», e quelli veri */
const senses = (c: Character) => ({
    situazionali: (c.senseDetails ?? []).filter(d => d.conditional).map(d => d.type).sort(),
    veri: (c.senseDetails ?? []).filter(d => !d.conditional).map(d => d.type),
});
const speeds = (c: Character) => ({ situazionali: (c.conditionalSpeeds ?? []).map(s => s.type).sort(), nuoto: c.speed?.swim, scalare: c.speed?.climb });

describe('ST-01 e ST-02: prima della scelta le opzioni non sono righe, né sensi o Velocità situazionali', () => {
    const bare = sheet([]);

    it('Animal Senses: casella vuota → niente; con il fiuto scelto compare solo il fiuto (voce salvata per slug e per _id)', () => {
        for (const by of ['rawId', 'id'] as const) {
            const empty = sheet([entry('Animal Senses', [], 1, by)]);
            expect(rowsOf(empty, 'Animal Senses'), by).toEqual([]);
            expect(senses(empty), by).toEqual(senses(bare));
            const picked = sheet([entry('Animal Senses', ['scent'], 1, by)]);
            expect(senses(picked).veri, by).toContain('scent');
            expect(senses(picked).veri, by).not.toContain('darkvision');
            expect(senses(picked).situazionali, by).toEqual(senses(bare).situazionali);
        }
    });

    it('Aqueous Dragonblood: casella vuota → nessuna Velocità di nuoto, nemmeno situazionale; «nessuna Velocità di nuoto» → 6 m', () => {
        const empty = sheet([entry('Aqueous Dragonblood')]);
        expect(rowsOf(empty, 'Aqueous Dragonblood')).toEqual([]);
        expect(speeds(empty)).toEqual(speeds(bare));
        expect(speeds(sheet([entry('Aqueous Dragonblood', ['no-swim-speed'])])).nuoto).toBe(20);
    });

    it('un talento sopra il livello non dà niente, e salendo di livello la scelta torna a valere', () => {
        const entryAt5 = [entry('Aqueous Dragonblood', ['no-swim-speed'], 5)];
        expect(speeds(sheet(entryAt5, { level: 1 }))).toEqual(speeds(sheet([], { level: 1 })));
        expect(speeds(sheet(entryAt5, { level: 5 })).nuoto).toBe(20);
    });

    it('una regola che nega la propria scelta non vale prima della scelta (Elemental Wrath: «non acido»)', () => {
        expect(rowsOf(sheet([entry('Elemental Wrath')]), 'Elemental Wrath')).toEqual([]);
        const facts = buildSheetFacts(sheet([entry('Elemental Wrath')]));
        expect(evaluateSheetPredicate([{ not: 'elemental-wrath:acid' }], facts)).toBe('fail');
        expect(evaluateSheetPredicate([{ nor: ['elemental-wrath:acid'] }], facts)).toBe('fail');
        expect(evaluateSheetPredicate([{ not: 'elemental-wrath:acid' }], buildSheetFacts(sheet([entry('Elemental Wrath', ['fire'])])))).toBe('pass');
    });

    it('un atomo deciso da un’altra fonte non aspetta la casella (la santificazione della divinità)', () => {
        const facts = buildSheetFacts(sheet([entry('Mortal Herald Dedication')]));
        expect(evaluateSheetPredicate(['sanctification:holy'], { ...facts, rollOptions: new Set([...facts.rollOptions, 'sanctification:holy']) })).toBe('pass');
    });
});

describe('le caselle delle scelte restano com’erano: l’attesa vale per le regole, non per la domanda', () => {
    it('Sister of the Golden Erinys: la casella della santificazione («non ce n’è già una») c’è, e a scelta fatta vale', () => {
        const empty = sheet([entry('Sister of the Golden Erinys Dedication')]);
        const box = getFeatPlanChoices(empty, labels).find(b => b.options.some(o => o.value === 'unholy'));
        expect(box?.options.map(o => o.value)).toEqual(['unholy', 'none']);
        expect(evaluateSheetPredicate(['sanctification:unholy'], buildSheetFacts(box!.select(empty, 'unholy')))).toBe('pass');
    });

    it('Iruxi Armaments preso due volte: la seconda casella offre ancora le opzioni non prese', () => {
        const twice = sheet([entry('Iruxi Armaments', ['claw']), entry('Iruxi Armaments', [], 5)], { ancestry: 'Lizardfolk' });
        const open = getFeatPlanChoices(twice, labels, 1)[0];
        expect(open.options.map(o => o.value).sort()).toEqual(['fangs', 'tail']);
    });

    it('una santificazione già decisa altrove: «non nessuna» si valuta come prima, anche con la casella del talento vuota', () => {
        const facts = buildSheetFacts(sheet([entry('Mortal Herald Dedication')]));
        const decided = { ...facts, rollOptions: new Set([...facts.rollOptions, 'sanctification:holy']) };
        const predicate = [{ not: 'sanctification:none' }];
        expect(evaluateSheetPredicate(predicate, decided)).toBe(evaluateSheetPredicate(predicate, { ...decided, featChoiceOptions: undefined }));
        expect(evaluateSheetPredicate(predicate, decided)).not.toBe('fail');
    });
});

describe('ST-03: a scelta fatta la spunta non nomina le altre opzioni', () => {
    it('Hold Mark col Sole Ardente: nessuna condizione sugli altri marchi', () => {
        const rows = joined(rowsOf(sheet([entry('Hold Mark', ['burning-sun'])]), 'Hold Mark'));
        expect(rows).toContain('arcane');
        expect(rows).not.toMatch(/deaths-head|defiled-corpse|empty-hand|burning-sun|primal|divine|occult/);
        expect(rowsOf(sheet([entry('Hold Mark')]), 'Hold Mark')).toEqual([]);
    });
});

describe('ST-04 e ST-06: niente righe finché non è scelto il bersaglio o il tipo', () => {
    it.each(['Signature Weapon', 'Eldritch Researcher Dedication', 'Mortal Possibility', 'Infinite Blades Celestial Arrow', 'Mated Birds in Paired Flight', 'Eternity-Incinerating Blaze', 'Animal Swiftness', 'Bloodline Mutation'])(
        '%s: senza scelta nessuna riga del talento (voce salvata per slug e per _id)', name => {
            for (const by of ['rawId', 'id'] as const) expect(rowsOf(sheet([entry(name, [], 1, by)]), name), by).toEqual([]);
        });

    it.each(['Animal Senses', 'Natural Senses'])('%s preso due volte, una copia scelta e una vuota: la copia vuota non dà righe né sensi', name => {
        const one = sheet([entry(name, ['scent'])]);
        for (const picks of [[['scent'], []], [[], ['scent']]]) {
            const two = sheet([entry(name, picks[0]), entry(name, picks[1], 5)]);
            expect(rowsOf(two, name)).toEqual([]);
            expect(senses(two)).toEqual(senses(one));
        }
    });

    it('scelto l’ikon, le righe e l’interruttore del talento tornano (Mated Birds con una sola punta: la seconda casella resta vuota)', () => {
        // caselle di Mated Birds: una punta o due, primo ikon, secondo ikon
        expect(joined(rowsOf(sheet([entry('Mated Birds in Paired Flight', ['single', 'ikon-di-prova', ''])]), 'Mated Birds in Paired Flight'))).toContain('rejoin-in-flight');
        expect(joined(rowsOf(sheet([entry('Eternity-Incinerating Blaze', ['ikon-di-prova'])]), 'Eternity-Incinerating Blaze'))).toContain('burn-out-of-time');
    });

    // La stessa regola appare nel raccoglitore e nella sua proiezione sui tiri.
    it('Mortal Possibility: scelta l’abilità da maestro nella sua casella, la riga del bonus torna e l’abilità diventa leggendaria', () => {
        const master = recalculateCharacter({ ...sheet([entry('Mortal Possibility')]), skillIncreases: { 3: 'athletics', 7: 'athletics', 15: 'athletics' } } as Character);
        const rank = (c: Character) => c.skills.find(s => s.name === 'Athletics')?.proficiency;
        expect(rank(master)).toBe('master');
        expect(rowsOf(master, 'Mortal Possibility')).toEqual([]);
        const picked = getFeatPlanChoices(master, labels)[0].select(master, 'Athletics');
        expect(rowsOf(picked, 'Mortal Possibility')).toEqual([expect.stringMatching(/^sul tiro .*skill-check/), expect.stringMatching(/^spunta /)]);
        expect(rank(picked)).toBe('legendary');
        const tick = listOptionalRollModifiers(picked).find(m => m.source === 'Mortal Possibility')!;
        expect(tick).toMatchObject({ selectors: ['skill-*'], bonus: 3, bonusType: 'status' });
        try {
            setArmedModifier(tick, true);
            expect(applyArmedModifiers('perception', 10).modifier).toBe(10);
            expect(applyArmedModifiers('skill-circus-lore', 10).modifier).toBe(13);
            expect(applyArmedModifiers('skill-athletics', 10).modifier).toBe(10);
        } finally { clearArmedModifiers(); }
    });

    it('Draconic Resistance: la riga che aspetta il tipo scelto nel talento non c’è, nemmeno come «scelta ancora da fare»', () => {
        const effects = collectSituationalEffects(sheet([entry('Draconic Resistance')]));
        expect(effects.unresolved.filter(e => e.source.name === 'Draconic Resistance' && e.needsChoice)).toEqual([]);
        expect(rowsOf(sheet([entry('Draconic Resistance')]), 'Draconic Resistance').join(' | ')).not.toContain('rulesSelections.resistance}');
    });

    it('Bloodline Mutation con Resistenza e tipo scelti: la Resistenza è sulla scheda', () => {
        // caselle: primo tratto, secondo tratto sì/no, secondo tratto, senso, beneficio, tipo di danno
        const typed = sheet([entry('Bloodline Mutation', ['', '', '', '', 'resistance', 'fire'])]);
        expect((typed.resistances ?? []).map(r => r.type)).toContain('fire');
    });
});

describe('ST-05: il Colpo concesso arriva col suo tipo di danno', () => {
    const foxfire = (c: Character) => getRuleGrantedStrikes(c).filter(w => w.id.startsWith('granted-foxfire')).map(w => w.damageType);

    it('Foxfire: due tipi possibili e nessuno scelto → nessun Colpo; scelto il fuoco → Colpo di fuoco (voce salvata per slug e per _id)', () => {
        for (const by of ['rawId', 'id'] as const) {
            expect(foxfire(sheet([entry('Foxfire', [], 1, by)], { ancestry: 'Kitsune' })), by).toEqual([]);
            expect(foxfire(sheet([entry('Foxfire', ['fire'], 1, by)], { ancestry: 'Kitsune' })), by).toEqual(['fire']);
        }
    });

    it('un’eredità che lascia un tipo solo lo decide da sé: il Colpo c’è senza scegliere', () => {
        expect(foxfire(sheet([entry('Foxfire')], { ancestry: 'Kitsune', heritage: 'Frozen Wind Kitsune' }))).toEqual(['cold']);
        const spark = getRuleGrantedStrikes(sheet([entry('Sprite\'s Spark')], { ancestry: 'Sprite', heritage: 'Firefly Sprite' })).filter(w => w.id.startsWith('granted-sprites-spark'));
        expect(spark.map(w => w.damageType)).toEqual(['fire']);
    });

    it('Morphic Strike (Born of Item): la casella del tipo c’è; il Colpo arriva quando il tipo è scelto', () => {
        const born = sheet([entry('Morphic Strike')], { ancestry: 'Yaoguai', heritage: 'Born of Item' });
        const surface = (c: Character) => getRuleGrantedStrikes(c).filter(w => w.id.endsWith('striking-surface')).map(w => w.damageType);
        expect(surface(born)).toEqual([]);
        const box = getFeatPlanChoices(born, labels).find(b => b.options.some(o => o.value === 'slashing'));
        expect(box?.options.map(o => o.value).sort()).toEqual(['bludgeoning', 'slashing']);
        expect(surface(box!.select(born, 'slashing'))).toEqual(['slashing']);
    });

    // Decisione del 2026-12-13 (chiude il caso lasciato aperto, Colpo «senza tipo»): la description dice «most sprite heritages not
    // presented in this book also use luminous spark», quindi con un'eredità versatile o senza eredità la scintilla è quella, di fuoco
    it.each(['Nephilim', undefined])('un folletto con eredità %s (fuori dalle opzioni) ha la scintilla luminosa di fuoco', heritage => {
        const sprite = sheet([entry('Sprite\'s Spark')], { ancestry: 'Sprite', ...(heritage ? { heritage } : {}) });
        const spark = getRuleGrantedStrikes(sprite).filter(w => w.id.startsWith('granted-sprites-spark'));
        expect(spark.map(w => [w.damage, w.damageType])).toEqual([['1d4', 'fire']]);
        expect(JSON.stringify(spark)).not.toContain('{item|');
    });

    it('fuori dalla stirpe del folletto, Sprite’s Spark senza scelta non dà un Colpo «senza tipo»', () => {
        expect(getRuleGrantedStrikes(sheet([entry('Sprite\'s Spark')])).filter(w => w.id.startsWith('granted-sprites-spark'))).toEqual([]);
    });
});
