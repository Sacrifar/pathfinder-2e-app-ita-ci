/**
 * QA n263, fuori lista 1: in inglese la guarigione di `@Damage[…[healing]]` leggeva «10d6 healing Hit Points» e «restore 2d8 healing».
 */
import { describe, expect, it } from 'vitest';
import { getActions, getArmor, getFeats, getGear, getShields, getSpells, getWeapons } from '../data';
import { stripHtml } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import actionsIt from '../data/i18n/actions.it.json';
import { cleanCreatureText } from './foundryCreatureToGMMonster';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';

const rich = (html: string): string => blocksToPlainText(parseDescriptionBlocks(html, 'en'));

describe('QA n263: healing in English', () => {
    it.each([
        ['is healed for @Damage[10d6[healing]] Hit Points.', 'is healed for 10d6 Hit Points.'],
        ['You restore @Damage[80[healing]|traits:healing] Hit Points to each squadmate', 'You restore 80 Hit Points to each squadmate'],
        ['you regain @Damage[(2d8+5)[healing]] Hit Points', 'you regain 2d8+5 Hit Points'],
        ['restoring @Damage[(2d6+7)[vitality,healing]|shortLabel:true] Hit Points to that creature', 'restoring 2d6+7 Hit Points to that creature'],
        ['it regains @Damage[1d8[healing]] HP and gains resistance', 'it regains 1d8 HP and gains resistance'],
        // nothing says what is regained
        ['Choose one of the following effects: restore @Damage[2d8[healing]]; reduce the value', 'Choose one of the following effects: restore 2d8 Hit Points; reduce the value'],
        ['The blade heals the wielder for @Damage[2d8[healing]].', 'The blade heals the wielder for 2d8 Hit Points.'],
        // already said in the same sentence
        ['The amount of healing granted increases to @Damage[(7d8+28)[healing]] if you are 15th level', 'The amount of healing granted increases to 7d8+28 if you are 15th level'],
        ['The amount of Hit Points restored increases to @Damage[(5d8+20)[healing]].', 'The amount of Hit Points restored increases to 5d8+20.'],
        // «healing» stays where it is needed
        ['instead receiving @Damage[1d4[healing]] healing and gaining a bonus', 'instead receiving 1d4 healing and gaining a bonus'],
        ['You regain Hit Points. The die is @Damage[1d6[healing]].', 'You regain Hit Points. The die is 1d6 healing.'],
    ])('%s', (source, expected) => {
        expect(stripHtml(source)).toBe(expected);
        expect(rich(`<p>${source}</p>`)).toBe(expected);
        expect(cleanAndParseDescription(source, 'en')).toBe(expected);
    });

    it('the creature texts keep the old wording: it is the key of their Italian translation', () => {
        expect(cleanCreatureText('<p>It regains @Damage[2d8[healing]] Hit Points.</p>')).toBe('It regains 2d8 healing Hit Points.');
    });

    it('no real text writes «healing» in front of the Hit Points, and «X healing» only where it is said', () => {
        const entries = [...getFeats(), ...getActions(), ...getSpells(), ...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
        expect(entries.length).toBeGreaterThan(5000);
        // the rich parser reads only the descriptions that have a healing roll
        const texts = entries.flatMap(x => {
            const raw = (x as { rawDescription?: string }).rawDescription ?? '';
            return [{ name: x.name, text: x.description }, ...(/@Damage\[[^\n]{0,300}?healing/.test(raw) ? [{ name: x.name, text: rich(raw) }] : [])];
        });
        const wrong = /(?:\d|\))\s+(?:healing(?:, ?\w+)?|\w+, ?healing)\s+(?:Hit Points?|HP(?!\p{L}))/u;
        expect(texts.filter(x => wrong.test(x.text)).map(x => x.name)).toEqual([]);
        // «X healing» is left only after «receiving» (Life Shot)
        const kept = texts.flatMap(x => [...x.text.matchAll(/.{0,60}\d\)? healing(?![\p{L}])/gu)].map(m => `${x.name}: ${m[0]}`));
        expect(kept.filter(words => !/receiving \(?[\dd+]+\)? healing$/.test(words))).toEqual([]);
    });

    // the formula in brackets lost the level and the Intelligence modifier («(1d6)»), in both languages
    it.each([
        ['en', '(1d6 + your level + your Intelligence modifier)'],
        ['it', '(1d6 + il tuo livello + il tuo modificatore di Intelligenza)'],
    ] as const)('Restorative Teleportation keeps the whole formula (%s)', async (language, formula) => {
        await loadContentTranslations();
        const action = getActions().find(x => x.name === 'Restorative Teleportation')!;
        const shown = language === 'en' ? action.description : action.descriptionIt!;
        const raw = language === 'en' ? action.rawDescription! : (actionsIt as { descriptions: Record<string, string> }).descriptions.jjxxWxnlEqWjTUur;
        for (const text of [shown, blocksToPlainText(parseDescriptionBlocks(raw, language))]) {
            expect(text).toContain(formula);
            expect(text).not.toContain('(1d6)');
        }
    });

    // the items of the QA report (Heartripper Blade, The Midwife, The Survivor)
    it.each([
        ['bcZB7xmlQy8UWqe1', ['restore 2d8 Hit Points;']],
        ['3twiNkpDG862fnnY', ['restore to the target 6d8+24 Hit Points', 'increases to 7d8+28 if', '8d8+32 if', '9d8+36 if']],
        ['XshcAhe0ZbhpqIq0', ['restore an additional 4d8+16 Hit Points', 'increases to 5d8+20 if', '6d8+24 if', '7d8+28 if']],
    ])('real item %s', (id, expected) => {
        const items = [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()] as { id: string; description: string; rawDescription?: string }[];
        const item = items.find(x => x.id === id)!;
        for (const text of [item.description, rich(item.rawDescription!)]) {
            for (const words of expected) expect(text).toContain(words);
        }
    });

    // the rows of the QA report, by the Italian name it gives
    it.each([
        ['Rivitalizzazione Sanguigna', 'is healed for 10d6 Hit Points'],
        ['Carica della Valchiria', 'restore 80 Hit Points'],
    ])('real action %s: «%s»', (nameIt, expected) => {
        const action = getActions().find(x => x.nameIt === nameIt)!;
        expect(action.description).toContain(expected);
        expect(rich(action.rawDescription!)).toContain(expected);
    });
});
