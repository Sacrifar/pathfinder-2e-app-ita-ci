/**
 * Condividi Cacciatore, parte C2: la carta «Pet» del compagno animale del Ranger mostra, contro la preda cacciata, i benefici di Hunt Prey e del
 * vantaggio (Animal Companion) e, con Masterful Companion, quelli maestri: un blocco accanto alle statistiche e una riga sotto gli attacchi.
 * Mai sommati alle statistiche fisse (la CA, la Percezione e gli attacchi della carta restano quelli di prima).
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { classes } from '../../data';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { createAnimalCompanion } from '../../data/pets';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { PetsPanel } from './PetsPanel';
import { petPreyAttackNote } from './PetPreyBenefits';
import { it as itStrings } from '../../i18n/it';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });
beforeAll(async () => { await loadContentTranslations(); }, 60_000);

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const noop = () => undefined;
const ranger = classes.find(c => c.name === 'Ranger')!;

const rangerWithPet = (edge: string, level: number, feats: Array<[string, number]> = [['animal-companion-ranger', 1]]): Character => {
    const pet = createAnimalCompanion('Lupo', 'wolf', level);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: ranger.id, level, classSpecializationId: `edge_${edge}`, pets: [pet],
        feats: feats.map(([featId, l]) => ({ featId, level: l, source: 'class', slotType: 'class' })),
    } as unknown as Character);
};
const panel = (c: Character) => text(render(<PetsPanel character={c} onCharacterUpdate={noop} />));

describe('carta del Pet: benefici contro la preda cacciata', () => {
    it('Precisione: blocco «Against the hunted prey» e dado sotto ogni attacco; la CA della carta non cambia', () => {
        const withPrey = panel(rangerWithPet('precision', 11));
        expect(withPrey).toContain('Against the hunted prey');
        expect(withPrey).toContain('Seek (Perception):');
        expect(withPrey).toContain('2d8 additional precision damage on the first hit of the round');
        // Senza il talento del compagno del Ranger la carta e' quella di sempre
        const noFeat = panel(rangerWithPet('precision', 11, []));
        expect(noFeat).not.toContain('Against the hunted prey');
        // La CA della carta (valore fisso) e' la stessa con e senza benefici
        const ac = (s: string) => /AC:? (\d+)/.exec(s)?.[1];
        expect(ac(withPrey)).toBeDefined();
        expect(ac(withPrey)).toBe(ac(noFeat));
    });

    it('Fitta: la PAM contro la preda sotto ogni attacco, in italiano', () => {
        context.language = 'it';
        const plain = panel(rangerWithPet('flurry', 8));
        expect(plain).toContain(itStrings['pets.prey.title']);
        expect(plain).toMatch(/penalità di attacco multiplo (−|-)3 sul secondo attacco, (−|-)6 sul terzo e successivi/);
    });

    it('Superare in Astuzia: abilita\' e CA contro la preda', () => {
        const plain = panel(rangerWithPet('outwit', 8));
        expect(plain).toMatch(/Outwit: Deception \+2, Intimidation \+2, Stealth \+2/);
        expect(plain).toMatch(/AC against the prey's attacks: \d+ \(\+1 circumstance\)/);
    });

    it('Masterful Companion (18): la carta lo dice nel titolo del blocco', () => {
        expect(panel(rangerWithPet('precision', 19, [['animal-companion-ranger', 1], ['masterful-companion', 18]]))).toContain('Against the hunted prey — Masterful Companion');
        expect(panel(rangerWithPet('precision', 19))).not.toContain('Masterful Companion');
    });

    it('Masterful Companion: «— Masterful Companion» nel titolo solo se un beneficio maestro si applica davvero', () => {
        const feats: Array<[string, number]> = [['animal-companion-ranger', 1], ['masterful-companion', 18]];
        // Fitta con attacchi al massimo esperti: nessun beneficio maestro, una riga lo dice e il titolo non lo cita
        const flurry = panel(rangerWithPet('flurry', 18, feats));
        expect(flurry).toContain('Against the hunted prey');
        expect(flurry).not.toContain('Against the hunted prey — Masterful Companion');
        expect(flurry).toContain('Flurry needs master proficiency with the companion');
        // Superare in Astuzia: il beneficio maestro c'e' sempre (+2 base, +4 con abilita' maestra): titolo e nota
        const outwit = panel(rangerWithPet('outwit', 18, feats));
        expect(outwit).toContain('Against the hunted prey — Masterful Companion');
        expect(outwit).toContain('Recall Knowledge about the prey +2 (+4 if the companion is master in the skill used)');
        // Senza Masterful Companion il +4 non c'e' nemmeno come nota
        expect(panel(rangerWithPet('outwit', 18))).not.toContain('+4 if the companion is master');
    });

    it('Molteplici Vantaggi attivo: niente Masterful Companion sulla carta', () => {
        const feats: Array<[string, number]> = [['animal-companion-ranger', 1], ['masterful-companion', 18], ['manifold-edge', 18]];
        const c = { ...rangerWithPet('flurry', 18, feats), rangerManifoldEdge: 'precision' as const };
        const plain = panel(recalculateCharacter(c));
        expect(plain).toContain('Against the hunted prey');
        expect(plain).not.toContain('Masterful Companion');
        expect(plain).not.toContain('second hit');
    });

    it('italiano: «colpo», mai «botta», per i dadi di Precisione', () => {
        context.language = 'it';
        const plain = panel(rangerWithPet('precision', 19, [['animal-companion-ranger', 1], ['masterful-companion', 18]]));
        expect(plain).toContain('al primo colpo del round; secondo colpo +2d8; terzo colpo +1d8');
        expect(plain).not.toContain('botta');
    });

    it('solo sul primo compagno animale; nessun segnaposto rimasto', () => {
        const c = rangerWithPet('flurry', 8);
        const second = { ...createAnimalCompanion('Orso', 'bear', 8) };
        const two = { ...c, pets: [...(c.pets ?? []), second] } as Character;
        expect((panel(two).match(/Against the hunted prey/g) ?? []).length).toBe(1);
        for (const language of ['en', 'it'] as const) { context.language = language; expect(panel(c), language).not.toMatch(/\{[a-z]+\}/); }
    });

    it('la riga sotto l\'attacco usa la penalita\' agile per gli attacchi agili', () => {
        const t = (k: string) => k === 'pets.prey.flurry' ? '{second}/{third}' : k;
        const view = { edge: 'flurry' as const, seekTrack: 2, masterful: false, flurry: { second: 3, secondAgile: 2, third: 6, thirdAgile: 4, masterful: false } };
        expect(petPreyAttackNote(view, { traits: ['agile'] }, t)).toBe('−2/−4');
        expect(petPreyAttackNote(view, { traits: [] }, t)).toBe('−3/−6');
        expect(petPreyAttackNote(undefined, { traits: [] }, t)).toBeUndefined();
    });
});
