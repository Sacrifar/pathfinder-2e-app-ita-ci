// Lotto 3D-fix B: i partecipanti di Dare il Segnale di Strage! e il dardo dell'Ostilli (azioni concesse e tipo di danno scelto)
import { describe, expect, it } from 'vitest';
import { getClasses, getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterActions } from './characterActions';
import { getCryHavoc } from './cryHavoc';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { buildLevelSections } from '../components/desktop/levelSections';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const feat = (name: string, level = 1) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'bonus' };
};
const sheet = (extra: Record<string, unknown> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 10, ...extra } as unknown as Character);

import { getTactics } from '../data/tactics';

describe('D3: Cry Havoc!, 2d6 contundenti e 2d6 sonori più 2d6 e 2d6 per ogni compagno che partecipa', () => {
    const withInt = (int: number, squadmates?: number) => ({ abilityScores: { str: 10, dex: 10, con: 10, int, wis: 10, cha: 10 }, level: 10, cryHavocSquadmates: squadmates }) as unknown as Character;

    it('parte da 1 compagno (valore di partenza dei dati)', () => {
        expect(getCryHavoc(withInt(18))).toMatchObject({ squadmates: 1, dice: '4d6' });
    });

    it('ogni compagno in più aggiunge 2d6 per tipo; il massimo segue l’Intelligenza (2 + mod, fra 1 e 9)', () => {
        expect(getCryHavoc(withInt(18, 3))).toMatchObject({ squadmates: 3, max: 6, dice: '8d6' });
        expect(getCryHavoc(withInt(10, 6))).toMatchObject({ squadmates: 2, max: 2, dice: '6d6' });
        expect(getCryHavoc(withInt(8, 4))).toMatchObject({ squadmates: 1, max: 1 });
        expect(getCryHavoc(withInt(30, 20))).toMatchObject({ max: 9, squadmates: 9 });
    });
});

describe('D4: le azioni dell’Ostilli e il tipo di danno di Spit Ambient Magic', () => {
    const build = () => sheet({ feats: [feat('Ostilli Host Dedication', 2), feat('Versatile Mutation', 8)] });
    // (il tagliente è fra i danni che il talento dà sempre)
    const spit = (c: Character, lang = 'en') => getCharacterActions(c, lang).find(a => a.name === 'Spit Ambient Magic');

    it('la Dedizione concede le due azioni (la condizione dei dati è il talento stesso)', () => {
        const names = getCharacterActions(build(), 'en').map(a => a.name);
        expect(names).toContain('Spit Ambient Magic');
        expect(names).toContain('Repel Ambient Magic');
    });

    it('sotto il livello della Dedizione non ci sono', () => {
        expect(spit(sheet({ level: 1, feats: [feat('Ostilli Host Dedication', 2)] }))).toBeUndefined();
    });

    it('la scelta del dardo offre i tre danni fisici e solo l’energia scelta all’8° («choose one of the following»)', () => {
        const options = (c: Character) => listFeatDailyPicks(c).find(p => p.flag === 'versatileMutationDamage')!.options;
        const c = build();
        expect(options(c)).toEqual(['bludgeoning', 'piercing', 'slashing']);
        const fire = { ...c, feats: [c.feats[0], { ...c.feats[1], choiceMap: { 'versatile-mutation_versatileMutation_0': 'fire' }, choices: ['fire'] }] } as unknown as Character;
        expect(options(fire)).toEqual(['bludgeoning', 'fire', 'piercing', 'slashing']);
        const notChosen = recalculateCharacter(setFeatDailyPick(fire, fire.feats[1].featId, 'versatileMutationDamage', 'acid'));
        expect(spit(notChosen)!.rawDescription).toContain('[piercing]]');
        const chosen = spit(recalculateCharacter(setFeatDailyPick(fire, fire.feats[1].featId, 'versatileMutationDamage', 'fire')))!;
        expect(chosen.rawDescription).toContain('[fire]]');
        expect(chosen.traits).toContain('fire');
    });

    it('il Comandante ha Cry Havoc! fra le Azioni solo se l’ha preparata (la carta sta sotto la sua riga)', () => {
        const havoc = getTactics().find(x => x.name === 'Cry Havoc!')!.id;
        const commander = sheet({ level: 19, classId: getClasses().find(x => x.name === 'Commander')!.id, tactics: { known: [havoc], prepared: [havoc] } });
        expect(getCharacterActions({ ...commander, level: 18 }, 'it').map(a => a.name)).not.toContain('Cry Havoc!');
        expect(getCharacterActions(commander, 'it').map(a => a.name)).toContain('Cry Havoc!');
        const unprepared = getCharacterActions({ ...commander, tactics: { known: [havoc], prepared: [] } }, 'it').map(a => a.name);
        expect(unprepared).not.toContain('Cry Havoc!');
        expect(unprepared).not.toContain('Strike Hard!');
    });

    it('senza scelta il dardo resta perforante; con la scelta il tiro ha il tipo scelto, in tutte e due le lingue', () => {
        expect(spit(build())!.rawDescription).toContain('[piercing]]');
        const c = build();
        const picked = recalculateCharacter(setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'slashing'));
        for (const lang of ['en', 'it']) {
            expect(spit(picked, lang)!.rawDescription).toContain('[slashing]]');
            expect(spit(picked, lang)!.rawDescription).not.toContain('[piercing]]');
        }
    });

    // QA g2 (B FL-1, G riga 1): il dettaglio aperto dal piano dei livelli / colonna di Creazione mostrava ancora la formula e «perforanti»
    it('il dettaglio del dardo nel piano dei livelli ha i dadi del livello e il tipo scelto, come la carta Azioni', () => {
        const c = build();
        const picked = recalculateCharacter(setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'slashing'));
        for (const lang of ['en', 'it'] as const) {
            const dict: Record<string, string> = lang === 'it' ? itDict : enDict;
            const rows = buildLevelSections({
                character: picked, t: (key: string) => dict[key] ?? key, language: lang,
                getName: (e: { name: string; nameIt?: string }) => (lang === 'it' ? e.nameIt || e.name : e.name), choiceSummary: () => '',
                ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
                selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
                onOpenSelection: () => {}, openChoiceModal: () => {},
            }).flatMap(s => s.choices);
            const row = rows.find(r => r.id.startsWith('grantedAction-') && /Spit Ambient Magic|Sputare la Magia Ambientale/.test(r.label));
            expect(row, lang).toBeDefined();
            const text = cleanAndParseDescription(row!.description ?? '', lang, 10);
            expect(text, lang).toMatch(/\b3d6\b/);
            expect(text, lang).toMatch(lang === 'it' ? /taglient/ : /slashing/);
            expect(text, lang).not.toMatch(/il tuo livello|your level|un quarto|quarter|perforant|piercing/i);
        }
    });

    // QA ondata 3, DIF-2: il dettaglio mostrava la formula «(1 + un quarto di (il tuo livello - 2) …)d6» e nessun tiro
    it('il dardo ha i dadi del livello della scheda (1d6 al 4°, 2d6 al 6°, 3d6 al 10°, 4d6 al 14°), in tutte e due le lingue, senza la formula', () => {
        const at = (level: number, lang: string) => spit(recalculateCharacter({ ...build(), level }), lang)!.rawDescription!;
        const dice: Array<[number, string]> = [[4, '1d6'], [5, '1d6'], [6, '2d6'], [9, '2d6'], [10, '3d6'], [14, '4d6']];
        for (const lang of ['en', 'it']) {
            for (const [level, expected] of dice) {
                const raw = at(level, lang);
                expect(raw, `${lang} ${level}`).toContain(`@Damage[${expected}[piercing]]`);
                expect(raw).not.toContain('@actor.level');
                // quello che il giocatore legge: i dadi, non le parole della formula
                const text = cleanAndParseDescription(raw, lang as 'en' | 'it', level);
                expect(text).toMatch(new RegExp(`\\b${expected}\\b`));
                expect(text).not.toMatch(/il tuo livello|your level|un quarto|quarter/i);
            }
        }
    });

    it('il tipo scelto e i dadi del livello stanno nello stesso tiro', () => {
        const c = build();
        const picked = recalculateCharacter({ ...setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'slashing'), level: 10 });
        expect(spit(picked)!.rawDescription).toContain('@Damage[3d6[slashing]]');
        expect(spit(picked, 'it')!.rawDescription).toContain('@Damage[3d6[slashing]]');
    });

    it('Versatile Mutation sopra il livello: resta perforante, la scelta salvata non si cancella', () => {
        const c = build();
        const picked = setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'slashing');
        const low = recalculateCharacter({ ...picked, level: 4 });
        expect(spit(low)!.rawDescription).toContain('[piercing]]');
        expect(low.feats[1].choiceMap?.versatileMutationDamage).toBe('slashing');
    });
});
