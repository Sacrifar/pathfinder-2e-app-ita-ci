/** «deal an additional 1spirit damage» (Eidolon Demone, EN): refuso di Foundry. Nessun testo di specializzazione ha un numero incollato a una parola, in EN e in IT. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getSpecializationsForClass, type ClassSpecialization } from './classSpecializations';
import { getClassFeatureByName } from './classFeatures';
import { getClasses } from './pf2e-loader';
import { getEidolonType } from '../utils/summonerEidolon';
import { migrateCharacter } from '../types/character';

/** Un numero seguito da una parola senza spazio. Restano fuori gli ordinali («7th») e i dadi («2d6»). */
const GLUED = /\d(?!(?:st|nd|rd|th)\b|d\d)\p{L}{2,}/gu;

const options = (): ClassSpecialization[] =>
    getClasses().flatMap(cls => getSpecializationsForClass(cls.id).flatMap(type => type.options));

const glued = (entries: ClassSpecialization[], text: (entry: ClassSpecialization) => string | undefined) =>
    entries.flatMap(entry => (text(entry)?.match(GLUED) ?? []).map(found => `${entry.className}/${entry.name}: ${found}`));

describe('testi delle specializzazioni: numeri incollati alle parole', () => {
    it('Eidolon Demone, in inglese: «1 spirit damage», nella finestra e nel privilegio di classe', () => {
        const demon = options().find(entry => entry.name === 'Demon Eidolon')!;
        expect(demon.description).toContain('deal an additional 1 spirit damage to holy creatures');
        expect(getClassFeatureByName('Demon Eidolon')!.description).toContain('deal an additional 1 spirit damage to holy creatures');
    });

    it('privilegio «Eidolon» dell\'Evocatore, in inglese: le due frasi sono staccate', () => {
        expect(getClassFeatureByName('Eidolon')!.description).toContain('coordinate your actions. You and your eidolon share');
    });

    it('nessuna specializzazione, di nessuna classe, in inglese', () => {
        const all = options();
        expect(all.filter(entry => entry.className === 'Summoner').length).toBeGreaterThanOrEqual(15);
        expect(glued(all, entry => entry.description)).toEqual([]);
    });

    it('nessuna specializzazione, di nessuna classe, in italiano', () => {
        expect(glued(options(), entry => entry.descriptionIt)).toEqual([]);
    });

    it('la fixture QA dell\'Evocatore Demone apre l\'Eidolon corretto', () => {
        const stored = JSON.parse(readFileSync('scripts/qa/fixtures/W-evocatore-eidolon-demone-L5.json', 'utf8'));
        const eidolon = getEidolonType(migrateCharacter(stored))!;
        expect(eidolon.name).toBe('Demon Eidolon');
        expect(eidolon.description).toContain('deal an additional 1 spirit damage');
    });
});
