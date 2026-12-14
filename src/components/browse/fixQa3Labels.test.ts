import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { localizeMeta } from './browseData';
import { getDeities } from '../../data/deities';
import { getDeitySpellName, getDeityRefName, getDeityFontKey } from '../../data/deityTranslations';
import { getContentNameIt, featTranslations } from '../../data/translations';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getEidolonType } from '../../utils/summonerEidolon';
import { getSpecializationById } from '../../data/classSpecializations';
import angelEidolon from '../../data/pf2e/class-features/summoner/angel-eidolon.json';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { createEmptyCharacter } from '../../types';

const t = (lang: 'it' | 'en') => (k: string) => (lang === 'it' ? itDict : enDict)[k as keyof typeof itDict] ?? k;

beforeAll(async () => { await loadContentTranslations(); });

describe('fix QA 3: etichette delle divinità (/browse e selettore)', () => {
    it('il nome dell\'incantesimo del chierico è localizzato in italiano e invariato in inglese', () => {
        const spells = getDeities().flatMap(d => d.spells ?? []).map(s => s.name);
        const known = spells.find(n => getContentNameIt('spell', n));
        expect(known).toBeTruthy();
        expect(getDeitySpellName(known!, 'it')).toBe(getContentNameIt('spell', known!));
        expect(getDeitySpellName(known!, 'it')).not.toBe(known);
        expect(getDeitySpellName(known!, 'en')).toBe(known);
        expect(getDeitySpellName('Spell Without Translation', 'it')).toBe('Spell Without Translation');
    });

    it('arma preferita in /browse: nomi italiani in italiano, inglesi in inglese', () => {
        const withWeapon = getDeities().find(d => d.favoredWeapons.some(w => w.nameIt));
        expect(withWeapon).toBeTruthy();
        const ref = withWeapon!.favoredWeapons.find(w => w.nameIt)!;
        expect(localizeMeta('browse.favoredWeapon', ref.name, 'it')).toBe(ref.nameIt);
        expect(localizeMeta('browse.favoredWeapon', ref.name, 'en')).toBe(ref.name);
        expect(getDeityRefName(ref, 'it')).toBe(ref.nameIt);
        expect(getDeityRefName(ref, 'en')).toBe(ref.name);
    });

    it('Fonte divina in /browse usa le stesse etichette del selettore', () => {
        expect(getDeityFontKey('Both')).toBe('deity.fontBoth');
        expect(localizeMeta('browse.font', 'Heal', 'it', t('it'))).toBe('Guarigione');
        expect(localizeMeta('browse.font', 'Harm', 'it', t('it'))).toBe('Danno');
        expect(localizeMeta('browse.font', 'Both', 'it', t('it'))).toBe('Entrambi');
        expect(localizeMeta('browse.font', 'Heal', 'en', t('en'))).toBe('Heal');
    });

    it('"Atheists and Free Agents" ha un nome italiano', () => {
        const d = getDeities().find(x => x.name === 'Atheists and Free Agents');
        expect(d?.nameIt).toBe('Atei e Agenti Liberi');
    });
});

describe('fix QA 3: modali di classe', () => {
    it('la descrizione dell\'eidolon è quella italiana (non l\'inglese copiato in descriptionIt)', () => {
        const spec = getSpecializationById(angelEidolon._id);
        expect(spec?.name).toBe('Angel Eidolon');
        const eidolon = getEidolonType({ ...createEmptyCharacter(), classSpecializationId: spec!.id });
        expect(eidolon?.description).toBe(spec!.description);
        expect(eidolon?.descriptionIt).toBeTruthy();
        expect(eidolon?.descriptionIt).not.toBe(eidolon?.description);
    });

    it('etichetta della CD di classe senza preposizione articolata, inglese invariato', () => {
        expect(itDict['ui.classDCOf']).toBe('CD di classe ({name})');
        expect(itDict['ui.classDCOf']).not.toMatch(/CD del\b/);
        expect(enDict['ui.classDCOf']).toBe('{name} DC');
    });

    it('Necromante: tab e voci in italiano coerenti con translations.ts', () => {
        expect(itDict['necromancer.tab.thralls']).toBe('Schiavi');
        expect(itDict['necromancer.tab.spells']).toBe('Incantesimi sepolcrali');
        expect(itDict['necromancer.necroticBomb']).toBe(getContentNameIt('spell', 'Necrotic Bomb'));
        expect(enDict['necromancer.necroticBomb']).toBe('Necrotic Bomb');
        // decisione utente 2026-11-13: "Incantesimi sepolcrali" ovunque (mai "della Tomba" / "tombale")
        // nome del privilegio con le maiuscole degli altri nomi (decisione del coordinatore 2026-12-10); le parole restano quelle dell'utente
        expect(featTranslations['Grave Spells'].nameIt).toBe('Incantesimi Sepolcrali');
        const dir = join(__dirname, '..', '..', 'data');
        const feats = readFileSync(join(dir, 'i18n', 'feats.it.json'), 'utf8');
        const specs = readFileSync(join(dir, 'classSpecializationDescriptionsIt.ts'), 'utf8');
        expect(feats).not.toMatch(/(?:incantesim[oi]|trucchett[oi]) (?:di |della )?tomba\b|incantesim[oi] tombal[ei]/i);
        expect(specs).not.toMatch(/Incantesimo della Tomba/);
    });
});
