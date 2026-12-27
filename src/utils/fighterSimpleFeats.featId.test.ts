import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import * as fighter from './fighterSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti del Guerriero riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (lo slug nel corpo `return has(character, 'slug');` di ogni `has*`), così non c'è
 * un elenco da tenere allineato a mano; gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano.
 * Modello: monkSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./fighterSimpleFeats.ts', import.meta.url), 'utf8');
const unescape = (s: string) => s.replace(/\\(.)/g, '$1');
const DETECTORS: Array<[keyof typeof fighter, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return has\(character, '((?:[^'\\]|\\.)*)'\);\s*\}/g)]
    .map(m => [m[1] as keyof typeof fighter, unescape(m[2])]);

/** `has*` esportati che NON sono rilevatori per slug in questo file: inoltri ad altri rilevatori / funzioni. */
const NOT_SLUG_DETECTORS = ['hasAgileGrace', 'hasImprovedFlexibility', 'hasPermanentQuickened'];

/**
 * Rilevatori il cui slug NON è un talento dei dati: nessun talento reale lo soddisfa.
 * `reactive-stance`: nessun talento Remaster con questo nome (non c'è nei dati né in Player Core; la descrizione che portava era Tactical
 * Reflexes). Nessun chiamante. Elencato in featSlugUnknown.known.ts.
 */
const SLUG_NOT_IN_DATA = new Set<string>(['reactive-stance']);

const fighterId = classes.find(c => c.name === 'Fighter')!.id;
const base = (level = 20): Character => ({ ...createEmptyCharacter(), classId: fighterId, level }) as Character;
const withFeat = (featId: string, level = 1, entryLevel = 1): Character => ({ ...base(level), feats: [{ featId, level: entryLevel, source: 'class' as const }] }) as Character;

describe('fighterSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i rilevatori has* esportati (salvo gli inoltri noti)', () => {
        const exported = Object.keys(fighter).filter(name => name.startsWith('has') && !NOT_SLUG_DETECTORS.includes(name)).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS.length).toBeGreaterThanOrEqual(60);
    });

    it('gli slug che non sono nei dati sono solo quelli noti', () => {
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug).sort();
        expect(missing).toEqual([...SLUG_NOT_IN_DATA].sort());
    });

    const resolvable = DETECTORS.filter(([, slug]) => !!getFeatById(slug)?.rawId);
    it.each(resolvable)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = fighter[name] as (c: Character) => boolean;
        expect(detect(withFeat(getFeatById(slug)!.rawId!, 20)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug, 20)), `${name} con lo slug`).toBe(true);
        expect(detect(base()), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente', 20)), `${name} con un altro talento`).toBe(false);
    });

    it('reactive-stance (slug assente dai dati): falso senza il talento e con un altro talento; l\'id sconosciuto si confronta alla lettera (comportamento di prima)', () => {
        expect(fighter.hasReactiveStance(base())).toBe(false);
        expect(fighter.hasReactiveStance(withFeat('lunge', 20))).toBe(false);
        // Nessun talento reale ha quello slug: la scheda non puo' avere una voce cosi' (solo un salvataggio scritto a mano); come prima, vale la lettera.
        expect(fighter.hasReactiveStance(withFeat('reactive-stance', 20))).toBe(true);
    });

    it('gli _id che la vecchia versione scriveva a mano erano quelli veri dei dati (nessuna perdita di riconoscimento)', () => {
        const oldHandWritten: Array<[string, string]> = [
            ['Yl2wYv24v5kw95aS', 'point-blank-stance'], ['nDjTJq7PEbvRktnb', 'advanced-weapon-training'], ['rzaoi5Roef9zO22G', 'tactical-reflexes'],
            ['sayRIHE2V6vuxr4r', 'ultimate-flexibility'], ['JEFPufbvaCeiA0Zo', 'weapon-supremacy'],
        ];
        for (const [id, slug] of oldHandWritten) expect(getFeatById(id)?.id, `l'_id ${id}`).toBe(slug);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug (attivo/effettivo invariato)', () => {
        expect(fighter.hasExactingStrike(withFeat('exacting-strike', 1, 2))).toBe(false);
        expect(fighter.hasExactingStrike(withFeat(getFeatById('exacting-strike')!.rawId!, 1, 2))).toBe(false);
        expect(fighter.hasExactingStrike(withFeat('exacting-strike', 2, 2))).toBe(true);
    });

    it('un talento in slot archetype con Archetipo Gratuito spento non conta, con acceso sì (slug e _id)', () => {
        const slotted = (featId: string, freeArchetype: boolean): Character => ({
            ...base(20), feats: [{ featId, level: 2, source: 'class' as const, slotType: 'archetype' as const }],
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        }) as Character;
        for (const id of ['lunge', getFeatById('lunge')!.rawId!]) {
            expect(fighter.hasLunge(slotted(id, false))).toBe(false);
            expect(fighter.hasLunge(slotted(id, true))).toBe(true);
        }
    });

    describe('effetti che dipendono dai rilevatori (numeri)', () => {
        it('Tactical Reflexes: +1 reazione extra, salvato per slug o per _id; senza talento 0', () => {
            expect(fighter.getTacticalReflexesExtraReactions(withFeat('tactical-reflexes', 20, 10))).toBe(1);
            expect(fighter.getTacticalReflexesExtraReactions(withFeat(getFeatById('tactical-reflexes')!.rawId!, 20, 10))).toBe(1);
            expect(fighter.getTacticalReflexesExtraReactions(base())).toBe(0);
        });

        it('Weapon Supremacy: rapido permanente, salvato per slug o per _id; sopra il livello no', () => {
            expect(fighter.hasPermanentQuickened(withFeat('weapon-supremacy', 20, 20))).toBe(true);
            expect(fighter.hasPermanentQuickened(withFeat(getFeatById('weapon-supremacy')!.rawId!, 20, 20))).toBe(true);
            expect(fighter.hasPermanentQuickened(withFeat('weapon-supremacy', 19, 20))).toBe(false);
        });

        it('Improved Flexibility e\' un privilegio di classe del 15°: Guerriero L14 no, L15 si; altre classi no (non e\' un talento)', () => {
            expect(fighter.hasImprovedFlexibility(base(14))).toBe(false);
            expect(fighter.hasImprovedFlexibility(base(15))).toBe(true);
            expect(fighter.hasImprovedFlexibility({ ...base(15), classId: classes.find(c => c.name === 'Wizard')!.id } as Character)).toBe(false);
        });
    });
});
