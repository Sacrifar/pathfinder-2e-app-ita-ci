import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import * as panache from './swashbucklerPanache';
import * as swashbucklerFeats from './swashbucklerSimpleFeats';
import * as werecreature from './werecreatureArchetype';

/**
 * I rilevatori dei talenti del Panache (swashbucklerPanache.ts, Spadaccino) e della Werecreature (werecreatureArchetype.ts) riconoscono il
 * talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item identifiers»). Tabella nome → slug ricavata dal SORGENTE (i
 * letterali tra apici nel corpo di ogni `has*` che controlla un talento, indipendente dalla forma `hasEffectiveFeat(character, 'slug')` /
 * `getEffectiveFeats(…).some(f => f.featId === 'slug')`); gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano.
 * I 10 del Panache NON hanno piu' un secondo elenco di slug: inoltrano a quelli di swashbucklerSimpleFeats.ts (la tabella dei loro slug si ricava
 * da quel sorgente e si chiamano attraverso il modulo del Panache; un test verifica che siano la STESSA funzione). Modello: investigatorSimpleFeats.featId.test.ts.
 */
type Module = Record<string, unknown>;
const PANACHE_NAMES = [
    'hasBleedingFinisher', 'hasCheatDeath', 'hasDualFinisher', 'hasExtravagantParry', 'hasFlashyDodge', 'hasIllimitableFinisher',
    'hasPanacheParagon', 'hasPreciseFinisher', 'hasStunningFinisher', 'hasVivaciousBravado',
];
interface Source { label: string; file: string; mod: Module; via: Module; only?: string[] }
const SOURCES: Source[] = [
    { label: 'swashbucklerPanache.ts', file: 'swashbucklerSimpleFeats.ts', mod: swashbucklerFeats, via: panache, only: PANACHE_NAMES },
    { label: 'werecreatureArchetype.ts', file: 'werecreatureArchetype.ts', mod: werecreature, via: werecreature },
];
const unescape = (s: string) => s.replace(/\\(.)/g, '$1');
const literalsOf = (text: string) => [...text.matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)].map(m => unescape(m[1] ?? m[2]));

interface Detector { file: string; name: string; slug?: string }
const DETECTORS: Detector[] = SOURCES.flatMap(({ label, file, mod, only }) => {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    return [...source.matchAll(/export function (has\w+)\(character: Character\): boolean \{((?:(?!\n\})[\s\S])*)\n\}/g)]
        .filter(m => (!only || only.includes(m[1])) && /hasEffectiveFeat\(character,|getEffectiveFeats\(character\)\.some/.test(m[2]) && typeof mod[m[1]] === 'function')
        .map(m => ({ file: label, name: m[1], slug: literalsOf(m[2]).find(l => !!getFeatById(l)) }));
});

const swashbuckler = getClassIdByName('Swashbuckler')!;
const base = (level = 20): Character => ({ ...createEmptyCharacter(), classId: swashbuckler, level }) as Character;
const withFeat = (featId: string, level = 20, entryLevel = 1, extra: Partial<Character['feats'][number]> = {}): Character =>
    ({ ...base(level), feats: [{ featId, level: entryLevel, source: 'class' as const, ...extra }] }) as Character;
const rawIdOf = (slug: string) => getFeatById(slug)!.rawId!;
const call = (d: Detector, c: Character): boolean => (SOURCES.find(s => s.label === d.file)!.via[d.name] as (c: Character) => boolean)(c);

describe('Panache e Werecreature: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dai sorgenti copre i rilevatori che controllano un talento (10 + 8)', () => {
        const byFile = (f: string) => DETECTORS.filter(d => d.file === f).map(d => d.name).sort();
        expect(byFile('swashbucklerPanache.ts')).toEqual([
            'hasBleedingFinisher', 'hasCheatDeath', 'hasDualFinisher', 'hasExtravagantParry', 'hasFlashyDodge', 'hasIllimitableFinisher',
            'hasPanacheParagon', 'hasPreciseFinisher', 'hasStunningFinisher', 'hasVivaciousBravado',
        ]);
        expect(byFile('werecreatureArchetype.ts')).toEqual([
            'hasAnimalFleetness', 'hasBeastkinResilience', 'hasDireGrowth', 'hasFeralSenses', 'hasRapidHybridization', 'hasUndyingBeast', 'hasWerecreatureDedication', 'hasWingsOfTheMoon',
        ]);
        // hasPanache legge lo stato dello stile, non un talento: non e' nella tabella
        expect(DETECTORS.map(d => d.name)).not.toContain('hasPanache');
    });

    it('ogni rilevatore ha un letterale che e\' un talento dei dati (nessuno slug inesistente in questi due file)', () => {
        expect(DETECTORS.filter(d => !d.slug).map(d => `${d.file}:${d.name}`)).toEqual([]);
    });

    it.each(DETECTORS.map(d => [`${d.file}:${d.name}`, d] as const))('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (_n, d) => {
        // I talenti della Werecreature valgono solo con la Dedizione: c'è in ogni caso, così a decidere è solo il talento
        const needsDedication = d.file === 'werecreatureArchetype.ts' && d.slug !== 'werecreature-dedication';
        const withDedication = (c: Character): Character =>
            (needsDedication ? { ...c, feats: [{ featId: 'werecreature-dedication', level: 1, source: 'class' as const }, ...c.feats] } : c) as Character;
        expect(call(d, withDedication(withFeat(rawIdOf(d.slug!)))), 'con l\'_id').toBe(true);
        expect(call(d, withDedication(withFeat(d.slug!))), 'con lo slug').toBe(true);
        expect(call(d, withDedication(base())), 'senza il talento').toBe(false);
        expect(call(d, withDedication(withFeat('altro-talento-inesistente'))), 'con un altro talento').toBe(false);
    });

    it('un talento sopra il livello del PG non conta (slug e _id); slot archetype con Archetipo Gratuito spento no, con acceso sì', () => {
        for (const id of ['cheat-death', rawIdOf('cheat-death')]) {
            expect(panache.hasCheatDeath(withFeat(id, 11, 12))).toBe(false);
            expect(panache.hasCheatDeath(withFeat(id, 12, 12))).toBe(true);
        }
        const slotted = (featId: string, freeArchetype: boolean): Character => ({
            ...withFeat(featId, 20, 2, { slotType: 'archetype' }),
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        }) as Character;
        for (const id of ['werecreature-dedication', rawIdOf('werecreature-dedication')]) {
            expect(werecreature.hasWerecreatureDedication(slotted(id, false))).toBe(false);
            expect(werecreature.hasWerecreatureDedication(slotted(id, true))).toBe(true);
            expect(werecreature.isWerecreatureArchetype(slotted(id, false))).toBe(false);
            expect(werecreature.isWerecreatureArchetype(slotted(id, true))).toBe(true);
        }
    });

    it('i 10 rilevatori di swashbucklerPanache sono la STESSA funzione di quelli di swashbucklerSimpleFeats (nessun secondo elenco di slug)', () => {
        expect(PANACHE_NAMES).toHaveLength(10);
        for (const name of PANACHE_NAMES) {
            expect(typeof (panache as Module)[name], `${name} in swashbucklerPanache`).toBe('function');
            expect((panache as Module)[name], `${name}: stessa funzione`).toBe((swashbucklerFeats as Module)[name]);
        }
        // il sorgente del Panache non contiene piu' i controlli dei talenti (nessuno slug dei 10 scritto li')
        const source = readFileSync(new URL('./swashbucklerPanache.ts', import.meta.url), 'utf8');
        expect(source).not.toMatch(/hasEffectiveFeat\(|getEffectiveFeats\(|characterHasEffectiveFeatId/);
    });

    // Nota: getWerecreatureArchetype deriva SEMPRE flag e debolezza dai talenti effettivi e dal livello (dallo stato salvato si conserva solo la
    // scelta): qui si provano su personaggi senza stato salvato; con lo stato salvato vedi werecreatureArchetype.state.test.ts.
    describe('effetti che dipendono dai rilevatori (Werecreature)', () => {
        const were = (feats: Array<{ featId: string; level?: number }>, level = 10): Character =>
            ({ ...base(level), feats: feats.map(f => ({ featId: f.featId, level: f.level ?? 2, source: 'class' as const })) }) as Character;

        it('getWerecreatureArchetype: i flag dei talenti e la debolezza all\'argento (meta\' livello, 0 con Beastkin Resilience), per slug e per _id', () => {
            for (const asRaw of [false, true]) {
                const id = (slug: string) => (asRaw ? rawIdOf(slug) : slug);
                const withDedication = werecreature.getWerecreatureArchetype(were([{ featId: id('werecreature-dedication') }]));
                expect(withDedication.feats.hasDedication, `dedizione come ${asRaw ? '_id' : 'slug'}`).toBe(true);
                expect(withDedication.feats.hasBeastkinResilience).toBe(false);
                expect(withDedication.silverWeakness).toBe(5); // livello 10 → 5
                const resilient = werecreature.getWerecreatureArchetype(were([{ featId: id('werecreature-dedication') }, { featId: id('beastkin-resilience'), level: 4 }]));
                expect(resilient.feats.hasBeastkinResilience, `Beastkin Resilience come ${asRaw ? '_id' : 'slug'}`).toBe(true);
                expect(resilient.silverWeakness).toBe(0);
                const all = werecreature.getWerecreatureArchetype(were([
                    'werecreature-dedication', 'rapid-hybridization', 'wings-of-the-moon', 'dire-growth', 'feral-senses', 'undying-beast',
                ].map(slug => ({ featId: id(slug) }))));
                expect(all.feats).toMatchObject({
                    hasDedication: true, hasRapidHybridization: true, hasWingsOfTheMoon: true, hasDireGrowth: true, hasFeralSenses: true, hasUndyingBeast: true,
                });
            }
            const none = werecreature.getWerecreatureArchetype(were([]));
            expect(none.feats.hasDedication).toBe(false);
            expect(none.silverWeakness).toBe(0); // la debolezza viene dalla Dedizione (description): senza, nessuna
        });
    });
});
