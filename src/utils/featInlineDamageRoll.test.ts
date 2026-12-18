/**
 * Lotto I2: il tiro in linea (`@Damage[NdS[tipo]]`) della description di un talento usa i dadi che la regola `{item|id}-inline-damage` dà al livello della scheda.
 * Il caso è Pummeling Whirlpool (8d6, 11d6 dal 17°): è l'unico talento con una `DamageDice` su quel selettore che la scheda decide da sola (`featInlineDamageRead`);
 * gli altri talenti con `-inline-damage` (21) cambiano tipo o facce del dado, non il numero di dadi, e non passano da qui.
 * Si prova su ogni punto dove la description del talento mostra il tiro: dettaglio (`descriptionWithEffectiveFrequency`), riga dell'azione (`getCharacterActions`), EN e IT.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { RULE_DETECTORS } from '../audit/ruleCoverage';
import { recalculateCharacter } from './characterRecalculator';
import { descriptionWithEffectiveFrequency } from './featFrequency';
import { featInlineDamageRead } from './featInlineDamage';
import { getCharacterActions } from './characterActions';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { evaluateSheetPredicate, buildSheetFacts } from './activeRules';

const build = (level: number, names: string[]): Character => {
    const feats = names.map(n => {
        const f = getFeats().find(x => x.name === n)!;
        expect(f, n).toBeDefined();
        return { featId: f.rawId || f.id, level: f.level, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
    });
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats } as unknown as Character);
};

const firstDice = (text: string): string | undefined => /@Damage\[\s*(\d+d\d+)/i.exec(text)?.[1];

/** Ogni talento con una regola letta da `featInlineDamageRead`, con le sue regole */
const READ = getFeats().flatMap(f => {
    const rules = ((f as unknown as { rules?: Record<string, unknown>[] }).rules ?? []).filter(featInlineDamageRead);
    return rules.length > 0 ? [{ feat: f, rules }] : [];
});

describe('tiro in linea della description al livello del personaggio', () => {
    it('trova i talenti con la regola (Pummeling Whirlpool)', () => {
        expect(READ.map(r => r.feat.name)).toContain('Pummeling Whirlpool');
    });

    for (const { feat, rules } of READ) {
        for (const level of [1, 13, 16, 17, 20]) {
            it(`${feat.name} al ${level}° livello: i dadi sono quelli della regola`, () => {
                const character = build(level, [feat.name]);
                const base = Number(/@Damage\[\s*(\d+)d/i.exec(feat.rawDescription ?? '')![1]);
                const facts = buildSheetFacts(character);
                const extra = rules.reduce((sum, r) => sum + (r.predicate === undefined || evaluateSheetPredicate(r.predicate, facts as never) === 'pass' ? Number(r.diceNumber) : 0), 0);
                const die = /@Damage\[\s*\d+(d\d+)/i.exec(feat.rawDescription ?? '')![1];
                const want = `${base + extra}${die}`;
                // il dettaglio del talento (FeatsPanel, FeatBrowser, scheda mobile)
                expect(firstDice(descriptionWithEffectiveFrequency(feat.rawDescription ?? '', character, { featId: feat.rawId || feat.id }))).toBe(want);
                // la riga dell'azione (pannello Azioni)
                const action = getCharacterActions(character, 'en').find(a => a.id === `feat-${feat.id}` || a.name === feat.name);
                if (action?.rawDescription) expect(firstDice(action.rawDescription)).toBe(want);
            });
        }
    }

    it('Pummeling Whirlpool: 8d6 fino al 16°, 11d6 dal 17° (anche in italiano)', () => {
        const feat = getFeats().find(f => f.name === 'Pummeling Whirlpool')!;
        const html = feat.rawDescription ?? '';
        expect(firstDice(html)).toBe('8d6');
        const at = (level: number, text = html) => firstDice(descriptionWithEffectiveFrequency(text, build(level, [feat.name]), { featId: feat.rawId || feat.id }));
        expect(at(16)).toBe('8d6');
        expect(at(17)).toBe('11d6');
        const it = feat.rawDescriptionIt || html;
        expect(at(17, it)).toBe('11d6');
        expect(at(16, it)).toBe('8d6');
        // il talento non posseduto: il testo non cambia
        const noFeat = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20 } as unknown as Character);
        expect(firstDice(descriptionWithEffectiveFrequency(html, noFeat, { featId: feat.rawId || feat.id }))).toBe('8d6');
        // la riga dell'azione: 11d6 al 17°
        const action = getCharacterActions(build(17, [feat.name]), 'en').find(a => a.name === feat.name);
        expect(action, 'Pummeling Whirlpool è un\'azione').toBeDefined();
        expect(firstDice(action!.rawDescription ?? '')).toBe('11d6');
    });

    // Le alterazioni `DamageAlteration` su `<talento>-inline-damage` (faces, tipo): il testo che il giocatore legge, con valori scritti a mano
    describe('alterazioni del tiro in linea: facce e tipo', () => {
        const owned = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
            const f = getFeats().find(x => x.name === name)!;
            expect(f, name).toBeDefined();
            return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat;
        };
        const sheet = (level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
            recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats, ...extra } as unknown as Character);
        const raw = (name: string, c: Character, lang: 'en' | 'it' = 'en') => {
            const f = getFeats().find(x => x.name === name)!;
            return descriptionWithEffectiveFrequency((lang === 'it' && f.rawDescriptionIt) || f.rawDescription || '', c, { featId: f.rawId || f.id });
        };

        it('Kobold Breath: con Breath Unleashed acceso i dadi sono d8, spento d4 (le facce)', () => {
            const feats = [owned('Kobold Breath', 1), owned('Breath Unleashed', 9)];
            expect(raw('Kobold Breath', sheet(9, feats))).toContain('@Damage[5d4|options:area-damage]');
            const on = raw('Kobold Breath', sheet(9, feats, { activeToggles: ['breath-unleashed'] }));
            expect(on).toContain('@Damage[5d8|options:area-damage]');
            // il testo che si legge: d8 e non d4
            const text = cleanAndParseDescription(on, 'en', 9);
            // (il «1d4 round» della ricarica più avanti nel testo resta: non è il tiro del danno)
            const damageSentence = text.split('Each creature')[0];
            expect(damageSentence).toMatch(/d8/);
            expect(damageSentence).not.toMatch(/d4/);
            // senza il talento che altera, acceso o no: nessun cambio
            expect(raw('Kobold Breath', sheet(9, [owned('Kobold Breath', 1)], { activeToggles: ['breath-unleashed'] }))).toContain('d4|options');
        });

        it('Megavolt: lo stato instabile porta il dado a d12 (le facce, regola del proprio oggetto)', () => {
            const feats = [owned('Megavolt', 6, { source: 'class', slotType: 'class' })];
            expect(raw('Megavolt', sheet(12, feats))).toContain('d4[electricity]');
            expect(raw('Megavolt', sheet(12, feats, { activeToggles: ['unstable-state'] }))).toContain('d12[electricity]');
        });

        it('Battle Hymn to the Lost: il tipo scelto sostituisce «untyped» (il tipo), e senza scelta il testo resta', () => {
            const make = (pick?: string) => sheet(12, [owned('Battle Hymn to the Lost', 8, { source: 'class', slotType: 'class', ...(pick ? { choiceMap: { battleHymnToTheLost: pick } } : {}) })]);
            expect(raw('Battle Hymn to the Lost', make())).toContain('d10[untyped]');
            expect(raw('Battle Hymn to the Lost', make('slashing'))).toContain('d10[slashing]');
            expect(raw('Battle Hymn to the Lost', make('piercing'))).toContain('d10[piercing]');
            const text = cleanAndParseDescription(raw('Battle Hymn to the Lost', make('slashing')), 'en', 12);
            expect(text).toContain('slashing');
            // in italiano il tipo è «tagliente»
            const it = cleanAndParseDescription(raw('Battle Hymn to the Lost', make('slashing'), 'it'), 'it', 12);
            expect(it).toContain('tagliente');
        });
    });

    // QA giro I (6b): «(metà del tuo livello (arrotondato per eccesso))d4» con parentesi annidate: il numero di dadi che dipende dal livello si scrive già calcolato
    describe('conteggio dadi a formula di livello: scritto come numero', () => {
        // (la guarigione ha forme sue, es. Fresh Produce «(…)d4+(…)[vitality,healing]»: non si tocca)
        const FORMULA = /@Damage\[\s*\(([^|\]]*@actor\.level[^|\]]*)\)d\d+(?!\+)(?![^\]]*healing)/;
        const withFormula = getFeats().filter(f => FORMULA.test(f.rawDescription ?? ''));
        const owned = (f: { rawId?: string; id: string; level: number }) => ({ featId: f.rawId || f.id, level: f.level, source: 'ancestry', slotType: 'ancestry' }) as CharacterFeat;
        const sheet = (level: number, f: { rawId?: string; id: string; level: number }) =>
            recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats: [owned(f)] } as unknown as Character);

        it('Kobold Breath: dadi = metà del livello per eccesso (1d4 al 1°, 4d4 all\'8°, 5d4 al 9°), EN e IT, senza parentesi annidate', () => {
            const f = getFeats().find(x => x.name === 'Kobold Breath')!;
            for (const [level, dice] of [[1, 1], [8, 4], [9, 5], [20, 10]] as const) {
                const c = sheet(level, f);
                for (const lang of ['en', 'it'] as const) {
                    const html = (lang === 'it' && f.rawDescriptionIt) || f.rawDescription || '';
                    const out = descriptionWithEffectiveFrequency(html, c, { featId: f.rawId || f.id });
                    expect(out, `${level} ${lang}`).toContain(`@Damage[${dice}d4|options:area-damage]`);
                    const text = cleanAndParseDescription(out, lang, level).split(/Each creature|Ogni creatura/)[0];
                    expect(text).toContain(`${dice}d4`);
                    expect(text).not.toMatch(/\(\s*(metà|half)/i);
                }
            }
            // non posseduto: il testo non cambia
            const none = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 9 } as unknown as Character);
            expect(descriptionWithEffectiveFrequency(f.rawDescription ?? '', none, { featId: f.rawId || f.id })).toContain('(ceil(@actor.level / 2))d4');
        });

        const read = (name: string, level: number, lang: 'en' | 'it') => {
            const f = getFeats().find(x => x.name === name)!;
            expect(f, name).toBeDefined();
            const html = (lang === 'it' && f.rawDescriptionIt) || f.rawDescription || '';
            const out = descriptionWithEffectiveFrequency(html, sheet(level, f), { featId: f.rawId || f.id });
            return { out, text: cleanAndParseDescription(out, lang, level) };
        };

        it('Burning Demand: i dadi sono interi (floor): 8d6 al 13°, mai «8.5d6»', () => {
            for (const level of [12, 13, 14, 15, 17, 19]) {
                const { out } = read('Burning Demand', level, 'en');
                expect(out, String(level)).not.toMatch(/\d+\.\d+d6/);
                expect(out).toContain(`@Damage[${Math.floor(level / 2) + 2}d6[fire]]`);
            }
            expect(read('Burning Demand', 13, 'en').out).toContain('@Damage[8d6[fire]]');
        });

        it('Vine Lash: il numero calcolato non è ripetuto da «ogni 2 livelli» (5d6 al 10°, non 25d6), EN e IT', () => {
            for (const lang of ['en', 'it'] as const) {
                const { out, text } = read('Vine Lash', 10, lang);
                expect(out).toContain('@Damage[5d6[slashing]]');
                expect(text, lang).toContain('5d6');
                expect(text, lang).not.toMatch(/(for (every|each)|ogni)\s+(2|due)\s+(levels|livelli)/i);
            }
        });

        it('Rotten Slurry: il primo tiro (4d4 al 9°... 5d4 al 10°) senza «ogni due livelli», EN e IT', () => {
            for (const lang of ['en', 'it'] as const) {
                const { out, text } = read('Rotten Slurry', 10, lang);
                expect(out).toContain('@Damage[5d4[bludgeoning]]');
                expect(text, lang).not.toMatch(/(for (every|each)|ogni)\s+(2|due)\s+(levels|livelli)/i);
            }
        });

        it('i tiri con un\'etichetta {…} non si calcolano: i @Damage restano identici (Disperse Into Petals, Unleash the Blight, Irradiate, IT e EN)', () => {
            const tagsWithLabel = (s: string) => (s.match(/@Damage\[[^\]]*(?:\[[^\]]*\])*[^\]]*\]\{[^}]*\}/g) ?? []);
            for (const name of ['Disperse Into Petals', 'Unleash the Blight', 'Irradiate']) for (const lang of ['en', 'it'] as const) {
                const f = getFeats().find(x => x.name === name)!;
                expect(f, name).toBeDefined();
                const html = (lang === 'it' && f.rawDescriptionIt) || f.rawDescription || '';
                const before = tagsWithLabel(html);
                const out = descriptionWithEffectiveFrequency(html, sheet(10, f), { featId: f.rawId || f.id });
                expect(before.length, `${name} ${lang} ha tiri con etichetta`).toBeGreaterThan(0);
                expect(tagsWithLabel(out), `${name} ${lang}`).toEqual(before);
            }
        });

        it('Life\'s Blood: 4d6 al 12° (la formula ha già l\'aumento oltre il 10°), senza «più 1d6 … oltre il 10°», EN e IT', () => {
            for (const lang of ['en', 'it'] as const) {
                const { out, text } = read('Life\'s Blood', 12, lang);
                expect(out).toContain('@Damage[4d6[untyped]]');
                expect(text, lang).toContain('4d6');
                expect(text, lang).not.toMatch(/(beyond 10th|oltre il 10)/i);
            }
        });

        it('ogni talento con il conteggio dadi a formula di livello: da posseduto, al 9° e al 20°, nessuna formula resta nel conteggio', () => {
            expect(withFormula.map(f => f.name)).toContain('Kobold Breath');
            const left: string[] = [];
            // Rotten Slurry: un tiro dentro un altro («((…)d4[splash])[poison]»), forma a parte: resta com'è (nel report)
            for (const f of withFormula.filter(x => x.name !== 'Rotten Slurry')) for (const level of [Math.max(9, f.level), 20]) {
                const out = descriptionWithEffectiveFrequency(f.rawDescription ?? '', sheet(level, f), { featId: f.rawId || f.id });
                const m = FORMULA.exec(out);
                // un tiro con un'etichetta `{…}` resta com'è (l'etichetta è il testo letto)
                const labelled = m && /^(?:(?!@Damage)[^{]){0,400}\]\{/i.test(out.slice(m.index + 8));
                if (m && !labelled) left.push(`${f.name} ${level}: ${m[0]}`);
            }
            expect(left).toEqual([]);
        });
    });

    it('K16: una DamageAlteration su `-inline-damage` è coperta solo se il lettore la applica', () => {
        const rulesOf = (name: string) => ((getFeats().find(f => f.name === name) as unknown as { rules: Record<string, unknown>[] }).rules)
            .filter(r => r.key === 'DamageAlteration' && JSON.stringify(r.selectors ?? r.selector).includes('inline-damage'));
        const detect = (item: string, rule: Record<string, unknown>) => RULE_DETECTORS.DamageAlteration({ category: 'feats', item, rule } as never);
        // lette dal lettore: coperte
        for (const [item, n] of [['Breath Unleashed', 0], ['Megavolt', 0], ['Battle Hymn to the Lost', 0], ['On Borrowed Time', 0], ['Energy Blessed', 0], ['Elemental Wrath', 0], ['Dokkaebi Fire', 0]] as const) expect(detect(item, rulesOf(item)[n]), item).toBeNull();
        // (Dokkaebi Fire è letta dal lotto R4b: il persistente mentale di Ignition sulla riga innata del talento, `withDokkaebiFire`, vedi r4K16b.test.ts)
        // NON lette (flag dell'attore non modellati, formula con il valore di Cursebound, bersaglio assente, incantesimi): non coperte
        // (On Borrowed Time è letta dal lotto R3b: il valore di Cursebound è `@actor.conditions.cursebound.value`, vedi r3K16.test.ts)
        for (const item of ['Kobold Breath', 'Essence Overflow', 'Pass Vengeful Judgment', 'Explosion of Power']) {
            const rules = rulesOf(item);
            expect(rules.length, item).toBeGreaterThan(0);
            for (const rule of rules) expect(detect(item, rule), `${item} ${JSON.stringify(rule.selectors)}`).toBe('not-read:inline-alteration');
        }
        // le altre fonti e i selettori che non sono `-inline-damage` restano come prima
        expect(RULE_DETECTORS.DamageAlteration({ category: 'effects', item: 'Qualcosa', rule: { key: 'DamageAlteration', property: 'damage-type', selectors: ['spell-damage'] } } as never)).toBeNull();
    });

    it('l\'audit K16 conta coperta la regola', () => {
        const feat = READ.find(r => r.feat.name === 'Pummeling Whirlpool')!;
        const out = RULE_DETECTORS.DamageDice({ category: 'feats', item: 'Pummeling Whirlpool', rule: feat.rules[0] } as never);
        expect(out).toBeNull();
    });
});
