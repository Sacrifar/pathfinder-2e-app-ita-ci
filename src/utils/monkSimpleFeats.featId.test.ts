import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as monk from './monkSimpleFeats';
import * as kiPool from './monkKiPool';

/**
 * Ogni rilevatore `has*` dei talenti del Monaco riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il primo letterale tra apici del corpo di ogni `has*`), così non c'è un elenco da
 * tenere allineato a mano; gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: championSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./monkSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof monk, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{[\s\S]*?'([^']+)'[\s\S]*?\n\}/g)]
    .map(m => [m[1] as keyof typeof monk, m[2]]);

/**
 * Rilevatori RIMOSSI (sf2-monk-slug-remaster): puntavano a talenti che nei dati Remaster non esistono (nessun file con quel nome o slug in
 * feats, class-features, spells; Player Core 2) e nessun codice li chiamava (solo MonkModal usava hasAbundantStep e hasEvasion, tolti con le
 * loro righe). Il test controlla che non tornino. Equivalente probabile dove c'è (da NON agganciare senza regola scritta): iron-blood →
 * ironblood-stance (lv 8) / ironblood-surge (lv 14); slow-fall → forse assorbito da Dancing Leaf (lv 2); quaking-palm → one-millimeter-punch
 * (lv 16); ki-rush → incantesimo qi-rush (spells/focus, non un talento); gentle-breeze → solo un incantesimo di rango 2; evasion: il Monaco
 * Remaster non ha Evasion; abundant-step: assente da Player Core 2.
 */
const REMOVED_DETECTORS = [
    'hasAbundantStep', 'hasAdamantineMountainSoul', 'hasCalmOfTheForest', 'hasDeflectingBurst', 'hasDisorientingFoil', 'hasElementalResists',
    'hasEmptyBody', 'hasEvasion', 'hasEvasion14', 'hasExpansiveWindmill', 'hasFastMovement', 'hasFistOfTheUnboundAir', 'hasFlowingMotion',
    'hasFocusedDeflection', 'hasFocusedShot12', 'hasFormOfTheFlyingStar', 'hasGentleBreeze', 'hasImitationDevilry', 'hasIronBlood',
    'hasKataForm', 'hasKiRush', 'hasKiStand', 'hasKiStrikeBurst', 'hasKiStrikePush', 'hasKiVibration', 'hasMasteryOfTheStars', 'hasMindPalace',
    'hasMirroredPose', 'hasMysticAcuity', 'hasMysticResistance', 'hasMysticShadows', 'hasQuakingPalm', 'hasReboundingForm',
    'hasResonantReflections', 'hasReturningObi', 'hasSlowFall', 'hasSteadyFromTheStorm', 'hasStillnessOfTheForest', 'hasTongueOfSunAndMoon14',
    'hasUnbalancingWind', 'hasZenTranscendence',
];

/**
 * L'unico slug rimasto che non è un talento dei dati: `path-to-perfection` è un privilegio di classe del Monaco (7°,
 * class-features/path-to-perfection.json, Player Core 2), non una voce di `character.feats`; `hasPathToPerfection` resta (lo usa
 * classSimpleFeats.activeFeats.a.test per la regola attivo/inattivo) e non ha chiamanti vivi.
 */
const SLUG_NOT_IN_DATA: Record<string, string> = {
    'path-to-perfection': 'Privilegio di classe, non un talento: esiste in class-features ma non è una voce di `character.feats`; nessun chiamante vivo.',
};

const withFeat = (featId: string): Character => ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level: 1, source: 'class' as const }] }) as Character;

describe('monkSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i rilevatori has* esportati', () => {
        const exported = Object.keys(monk).filter(name => name.startsWith('has')).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS).toHaveLength(81);
    });

    it('gli slug che non sono nei dati sono solo quelli noti, ognuno col suo motivo (1: path-to-perfection)', () => {
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug).sort();
        expect(missing).toEqual(Object.keys(SLUG_NOT_IN_DATA).sort());
        for (const reason of Object.values(SLUG_NOT_IN_DATA)) expect(reason.length).toBeGreaterThan(20);
    });

    it('i 41 rilevatori di talenti inesistenti sono stati rimossi e non tornano', () => {
        expect(REMOVED_DETECTORS).toHaveLength(41);
        const exported = new Set(Object.keys(monk));
        for (const name of REMOVED_DETECTORS) expect(exported.has(name), name).toBe(false);
    });

    it('Lightning Qi (ex «lightning-ki»): il rilevatore del Monaco legge il talento vero, per slug e per _id, e concorda con quello di monkKiPool', () => {
        const feat = getFeatById('lightning-qi')!;
        expect(feat.rawId).toBeTruthy();
        for (const stored of ['lightning-qi', feat.rawId!]) {
            expect(monk.hasLightningKi(withFeat(stored)), stored).toBe(true);
            expect(monk.hasLightningKi(withFeat(stored))).toBe(kiPool.hasLightningKi(withFeat(stored)));
        }
        // lo slug vecchio (rinominato ki → qi nel Remaster) non è più un talento
        expect(getFeatById('lightning-ki')).toBeUndefined();
        expect(monk.hasLightningKi({ ...createEmptyCharacter(), level: 20 } as Character)).toBe(false);
    });

    const resolvable = DETECTORS.filter(([, slug]) => !!getFeatById(slug)?.rawId);
    it.each(resolvable)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = monk[name] as (c: Character) => boolean;
        expect(detect(withFeat(getFeatById(slug)!.rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug (attivo/effettivo invariato)', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        expect(monk.hasWolfStance(high('wolf-stance'))).toBe(false);
        expect(monk.hasWolfStance(high(getFeatById('wolf-stance')!.rawId!))).toBe(false);
    });
});
