/**
 * Il blob dei dati di gioco sostituisce le glob eager sulle class features (lotto C3b, passo 1): stesse chiavi, stesso ordine, stessi valori.
 * Le glob qui sotto sono quelle che i sei moduli avevano prima (stesso percorso relativo, quindi stesse chiavi).
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { anyOf, filesInFolder, filesNamed, getClassFeatureFiles, topLevelFiles } from '../data/classFeatureFiles';
import { clearGameData, getGameData, setGameData, GameDataNotReadyError } from '../data/gameDataStore';

const all = import.meta.glob<{ default: unknown }>('../data/pf2e/class-features/**/*.json', { eager: true });
const top = import.meta.glob<{ default: unknown }>('../data/pf2e/class-features/*.json', { eager: true });
const bloodlines = import.meta.glob<{ default: unknown }>('../data/pf2e/class-features/bloodline-*.json', { eager: true });
const schools = import.meta.glob<{ default: unknown }>(
    ['../data/pf2e/class-features/wizard/*.json', '../data/pf2e/class-features/elemental-school.json', '../data/pf2e/class-features/red-mantis-magic-school.json'],
    { eager: true },
);
const branches = import.meta.glob<{ default: unknown }>(
    ['../data/pf2e/class-features/cascade-bearers.json', '../data/pf2e/class-features/emerald-boughs.json', '../data/pf2e/class-features/rain-scribes.json',
        '../data/pf2e/class-features/tempest-sun-mages.json', '../data/pf2e/class-features/uzunjati.json'],
    { eager: true },
);

/** `_folders.json` is not an item: the generator leaves it out (the readers skip entries without `_id` and `name`) */
const withoutFolders = (files: Record<string, { default: unknown }>) => Object.fromEntries(Object.entries(files).filter(([k]) => !k.endsWith('/_folders.json')));
const sameAsGlob = (actual: Record<string, { default: unknown }>, glob: Record<string, { default: unknown }>) => {
    const expected = withoutFolders(glob);
    expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
    // the order the readers see (first match wins in some of them): the same as the glob's, once `_folders.json` is out
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    for (const [key, value] of Object.entries(expected)) expect(actual[key].default).toEqual(value.default);
};

describe('classFeatureFiles: il blob al posto delle glob eager', () => {
    it('tutte le class features (**): stesse chiavi, ordine e valori', () => {
        sameAsGlob(getClassFeatureFiles('test'), all);
    });
    it('solo il primo livello (*.json)', () => {
        sameAsGlob(getClassFeatureFiles('test', topLevelFiles), top);
    });
    it('bloodline-*.json', () => {
        sameAsGlob(getClassFeatureFiles('test', rel => topLevelFiles(rel) && rel.startsWith('bloodline-')), bloodlines);
    });
    it('scuole del Mago: wizard/*.json e due file', () => {
        sameAsGlob(getClassFeatureFiles('test', anyOf(filesInFolder('wizard'), filesNamed('elemental-school.json', 'red-mantis-magic-school.json'))), schools);
    });
    it('rami della Saggezza Radicata: cinque file', () => {
        sameAsGlob(getClassFeatureFiles('test', filesNamed('cascade-bearers.json', 'emerald-boughs.json', 'rain-scribes.json', 'tempest-sun-mages.json', 'uzunjati.json')), branches);
        expect(Object.keys(getClassFeatureFiles('test', filesNamed('cascade-bearers.json', 'emerald-boughs.json', 'rain-scribes.json', 'tempest-sun-mages.json', 'uzunjati.json')))).toHaveLength(5);
    });
    it('il contenuto non e\' stato «sfrondato»: i campi che il loader toglie (img, folder) restano', () => {
        const withImg = Object.values(getClassFeatureFiles('test')).filter(f => (f.default as { img?: unknown }).img !== undefined);
        expect(withImg.length).toBeGreaterThan(100);
    });
});

describe('classFeatureFiles: prima del caricamento', () => {
    let saved: ReturnType<typeof getGameData>;
    beforeEach(() => { saved = getGameData('test'); clearGameData(); });
    afterEach(() => setGameData(saved));
    it('lancia GameDataNotReadyError, non risponde con una cartella vuota', () => {
        expect(() => getClassFeatureFiles('getWitchLessons')).toThrow(GameDataNotReadyError);
    });
    it('un blob senza la categoria (vecchio o rotto) lancia lo stesso errore', () => {
        setGameData({ ...saved, 'class-features': undefined } as never);
        expect(() => getClassFeatureFiles('test')).toThrow(GameDataNotReadyError);
    });
});
