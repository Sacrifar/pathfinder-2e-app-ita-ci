/**
 * Lotto nomi-1: «Arma Incontaminata» (Pristine Weapon), domande dei trucchetti dell'Ammaliatore, Sapienza «un'altra» nei talenti
 * del Comandante, Rapier = «Stocco». Regole e casi limite: docs/report/fix-nomi-1.md.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import equipmentIt from '../data/i18n/equipment.it.json';
import { druidFeatTranslations } from '../data/translations';
import { getBackgrounds, getFeats, getWeapons, searchWeapons } from '../data/pf2e-loader';
import { matchesRemasterAlias } from '../data/remasterAliases';
import { strikeTableNameIt } from './creatureNames';
import { strikeNameIt } from './summonLocalization';
import { getClassIdByName } from '../data/classMetadata';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getDruidFeatReminders } from './druidGaps';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';

beforeAll(async () => { await loadContentTranslations(); });

type Lang = 'it' | 'en';
const labels = (language: Lang) => {
    const dictionary = (language === 'it' ? italian : english) as Record<string, string>;
    return { language, t: (k: string) => dictionary[k] ?? k, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) };
};
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, choices: string[] = []): CharacterFeat =>
    ({ featId: feat(name).id, level, slotType: 'class', source: 'class', choices });
const sheet = (className: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, feats, ...extra } as Character);

describe('Pristine Weapon: un solo nome italiano e testo della regola', () => {
    const reminder = () => getDruidFeatReminders(sheet('Druid', 10, [entry('Pristine Weapon', 10)])).find(r => r.name === 'Pristine Weapon')!;

    it.each<[string, () => string]>([
        ['talento caricato', () => feat('Pristine Weapon').nameIt!],
        ['tabella curata', () => druidFeatTranslations['Pristine Weapon'].nameIt],
        ['promemoria del Druido', () => reminder().nameIt],
    ])('%s: «Arma Incontaminata»', (_where, name) => {
        expect(name()).toBe('Arma Incontaminata');
    });

    // Player Core p. 133 (AoN Feats 4746): «1d6 persistent bleed damage»; il JSON di Foundry perde «persistent»
    it.each<[string, () => string]>([
        ['descrizione a schermo', () => feat('Pristine Weapon').descriptionIt!],
        ['descrizione di ripiego', () => druidFeatTranslations['Pristine Weapon'].descriptionIt!],
        ['promemoria del Druido', () => reminder().textIt],
    ])('%s: sanguinamento persistente, ferro freddo e argento, nessun bonus inventato', (_where, text) => {
        expect(text()).toContain('1d6 danni persistenti da sanguinamento');
        expect(text()).toContain('ferro freddo e argento');
        expect(text()).not.toMatch(/\+\d/);
    });

    it('promemoria inglese: persistent bleed', () => {
        expect(reminder().text).toContain('1d6 persistent bleed damage');
    });
});

// Blocco del testo esatto: queste domande erano già tradotte (spellQuestionIt, 382a3199d), il test non è mai stato rosso
describe('Ammaliatore: domande e voci dei trucchetti', () => {
    const rows = (className: string, language: Lang, featId: string) => getFeatPlanChoices(sheet(className, 4, [{ ...entry('Captivator Dedication', 2), featId }]), labels(language))
        .filter(r => /cantrip/.test(r.id));

    // Bardo (incantatore occulto) e Guerriero (non incantatore): la Dedizione fa le stesse due domande
    it.each<[string, string, () => string]>([
        ['Bard', 'slug', () => feat('Captivator Dedication').id],
        ['Bard', '_id', () => feat('Captivator Dedication').rawId!],
        ['Fighter', 'slug', () => feat('Captivator Dedication').id],
    ])('%s, talento salvato con %s', (className, _kind, id) => {
        expect(rows(className, 'it', id()).map(r => r.prompt)).toEqual([
            'Scegli il primo trucchetto (occulto, illusione o mentale)',
            'Scegli il secondo trucchetto (occulto, illusione o mentale)',
        ]);
        expect(rows(className, 'en', id()).map(r => r.prompt)).toEqual([
            'Choose first cantrip (occult, Illusion/Mental)',
            'Choose second cantrip (occult, Illusion/Mental)',
        ]);
        for (const row of rows(className, 'it', id())) {
            const options = row.options.map(o => o.label);
            expect(options).toEqual(expect.arrayContaining(['Frastornare', 'Figmento']));
            expect(options).not.toContain('Daze');
            expect(options).not.toContain('Figment');
        }
    });
});

describe('Rapier = «Spada da Lato» ovunque (lotto 5), mai «Stocco» o «Fioretto»', () => {
    const names = (equipmentIt as { names: Record<string, string> }).names;
    const descriptions = (equipmentIt as { descriptions: Record<string, string> }).descriptions;

    it.each<[string, string, () => string | undefined]>([
        ['oggetto base', 'Spada da Lato', () => names['Rapier']],
        ['arma caricata', 'Spada da Lato', () => getWeapons().find(w => w.name === 'Rapier')?.nameIt],
        ['Brilliant Rapier', 'Spada da Lato Fulgida', () => names['Brilliant Rapier']],
        ['Gold rapier with amethysts', 'Spada da lato d\'oro con ametiste', () => names['Gold rapier with amethysts']],
        ['Rapier Pistol', 'Pistola Spada da Lato', () => names['Rapier Pistol']],
        ['Rounds (Rapier Pistol)', 'Munizioni (Pistola Spada da Lato)', () => names['Rounds (Rapier Pistol)']],
        ['mostri: Ghostly Rapier', 'Spada da Lato Spettrale', () => strikeTableNameIt('Ghostly Rapier')],
        ['mostri: Rapier Hand, come nei testi delle capacità', 'Mano a Spada da Lato', () => strikeTableNameIt('Rapier Hand')],
        ['evocazioni: Aqueous Rapier', 'Spada da Lato Acquosa', () => strikeNameIt('Aqueous Rapier')],
        ['evocazioni: Greater Striking Rapier', 'Spada da Lato Poderosa Superiore', () => strikeNameIt('Greater Striking Rapier')],
        ['evocazioni: Silver Rapier', 'Spada da Lato d\'Argento', () => strikeNameIt('Silver Rapier')],
        ['evocazioni: Greater Frost Rapier', 'Spada da Lato Gelida Superiore', () => strikeNameIt('Greater Frost Rapier')],
    ])('%s: «%s»', (_where, expected, name) => {
        expect(name()).toBe(expected);
    });

    it.each<[string, string, string]>([
        ['Spada da Lato: «La spada da lato è una lama»', 'tH5GirEy7YB3ZgCk', 'La spada da lato è una lama'],
        ['bastone animato: «a una spada da lato»', 'VitLIpdIAmKlGb7i', 'simile a una spada da lato'],
    ])('%s', (_where, id, text) => {
        expect(descriptions[id]).toContain(text);
    });

    // l'etichetta di un riferimento @UUID non è vista dalla scansione del glossario
    it('Familiarità con le Armi Elfiche: «Spade da Lato»', () => {
        const description = feat('Elven Weapon Familiarity').descriptionIt!;
        expect(description).toContain('Spade da Lato');
        expect(description).not.toContain('Rapiere');
    });

    it('il nome vecchio resta cercabile, senza comparire a schermo', () => {
        expect(matchesRemasterAlias('equipment', 'Rapier', 'fioretto')).toBe(true);
        expect(matchesRemasterAlias('equipment', 'Dagger', 'fioretto')).toBe(false);
        expect(searchWeapons('fioretto').map(w => w.name)).toContain('Rapier');
        expect(searchWeapons('stocco').map(w => w.name)).toContain('Rapier');
    });
});

describe('Sapienza sostitutiva: l\'esempio non nomina la Sapienza già posseduta', () => {
    const warfareBackground = () => getBackgrounds().find(b => b.name === 'Battle\'s Spark')!.id;
    const expert = { manualSkillTraining: ['Warfare Lore'], skillIncreases: { 3: 'Warfare Lore' } };
    const master = { skillIncreases: { 3: 'Warfare Lore', 7: 'Warfare Lore' } };
    const cases: Array<[string, string, () => Character]> = [
        ['Dedizione, Guerra dal background', 'Commander Dedication',
            () => sheet('Fighter', 2, [entry('Commander Dedication', 2)], { backgroundId: warfareBackground() })],
        ['Dedizione, Guerra da Sapienza Aggiuntiva', 'Commander Dedication',
            () => sheet('Fighter', 2, [entry('Additional Lore', 1, ['Warfare Lore']), entry('Commander Dedication', 2)])],
        ['Competenza dell\'Ufficiale, già esperto', 'Officer\'s Expertise',
            () => sheet('Fighter', 16, [entry('Commander Dedication', 2), entry('Officer\'s Expertise', 12)], expert)],
        ['Maestria dell\'Ufficiale, già maestro', 'Officer\'s Mastery',
            () => sheet('Fighter', 20, [entry('Commander Dedication', 2), entry('Officer\'s Expertise', 12), entry('Officer\'s Mastery', 18)], master)],
        ['livello abbassato sotto il talento', 'Officer\'s Expertise',
            () => sheet('Fighter', 10, [entry('Commander Dedication', 2), entry('Officer\'s Expertise', 12)], expert)],
    ];
    const box = (c: Character, featName: string, language: Lang) => {
        const index = c.feats.findIndex(f => f.featId === feat(featName).id);
        return getFeatPlanChoices(c, labels(language)).find(r => r.id === `feat-${index}-grantPick_0`)!;
    };

    it.each(cases)('%s', (_name, featName, build) => {
        const c = build();
        expect(box(c, featName, 'it').prompt).toBe('Un\'altra Sapienza a tua scelta');
        expect(box(c, featName, 'en').prompt).toBe('Another Lore of your choice');
        expect(box(c, featName, 'it').text).toBe(true);
    });

    it('la scelta fatta resta, addestra la Sapienza e sopravvive al ricalcolo', () => {
        const c = cases[0][2]();
        const chosen = recalculateCharacter(box(c, 'Commander Dedication', 'it').select(c, 'Sailing Lore'));
        expect(box(chosen, 'Commander Dedication', 'it').value).toBe('Sailing Lore');
        expect(chosen.skills.find(s => s.name === 'Sailing Lore')?.proficiency).toBe('trained');
    });

    it('una Sapienza a scelta che non sostituisce nulla tiene l\'esempio', () => {
        const c = sheet('Fighter', 2, [entry('Avowed Insight', 1)]);
        expect(box(c, 'Avowed Insight', 'it').prompt).toBe('Sapienza a tua scelta (es. Guerra)');
        expect(box(c, 'Avowed Insight', 'en').prompt).toBe('Lore of your choice (e.g. Warfare)');
    });

    it('senza Guerra già posseduta la Dedizione non chiede nulla', () => {
        const c = sheet('Fighter', 2, [entry('Commander Dedication', 2)]);
        expect(box(c, 'Commander Dedication', 'it')).toBeUndefined();
    });
});
