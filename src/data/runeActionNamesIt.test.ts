/**
 * Nelle descrizioni italiane delle rune (d'arma e d'armatura) le azioni hanno i nomi del glossario: `actionNameTranslations`
 * (azioni base e di abilità) e `actions.it.json` (le altre). Se l'inglese nomina un'azione, l'italiano usa quel nome, anche coniugato.
 */
import { describe, it, expect } from 'vitest';
import { ARMOR_PROPERTY_RUNES } from './armorRunes';
import { PROPERTY_RUNES } from './weaponRunes';
import { actionNameTranslations } from './translations';
import actionsIt from './i18n/actions.it.json';

const runes = [...Object.values(ARMOR_PROPERTY_RUNES), ...Object.values(PROPERTY_RUNES)];

/** Forme coniugate accettate; senza voce si cerca il nome italiano per intero */
const FORMS: Record<string, RegExp> = {
    'Strike': /\bColp(o|i|ire|isci|isce)\b/, 'Stride': /\bAvanz/, 'Step': /\bPasso\b/, 'Interact': /\bInterag/,
    'Dismiss': /\bInterromp/, 'Escape': /\bSfugg/, 'Squeeze': /\b(ti String|String)/, 'Release': /\bLasci/,
    'Fly': /\bVol(a|i)/, 'Climb': /\bScal/, 'Swim': /\bNuot/, 'Burrow': /\bScav/, 'Sustain': /\bManten|\bMantien/,
    'Trip': /\bSbilanc/, 'Grapple': /\bLott/, 'Force Open': /\bForz/, 'Steal': /\bRub/, 'Disarm': /\bDisarm/,
    'Coerce': /\bCostring/, 'Request': /\bRichie/, 'Craft': /\bFabbric/, 'Recall Knowledge': /\bRicord\w* Conoscenze/,
    'Conduct Energy': /\bCondu\w+ l'Energia/,
};

/** Rese sbagliate viste nelle rune e nomi di prima dei manuali italiani (2026-12-22) */
const WRONG: Record<string, RegExp> = {
    'Escape': /\b(Fugg|Liberart|Liberarsi)/, 'Squeeze': /\bInfil/, 'Dismiss': /\bConged/,
    'Stride': /\bMuov\w*(?! Furtiv)/, 'Release': /\bRilasc|\bLasci\w* andare/,
};

/** Parole che nell'inglese sono nomi di attivazione, non azioni: «Channeled Release», «Safe Release», «Set Free» */
const NOT_THE_ACTION: Record<string, string[]> = { spellReservoir: ['Release'], animated: ['Set Free'] };

const names: Record<string, string> = { ...(actionsIt.names as Record<string, string>), ...actionNameTranslations };

const englishForms = (action: string): RegExp => {
    const [head, ...rest] = action.split(' ');
    const stem = head.replace(/e$/, '');
    const forms = [head, `${head}s`, `${head}es`, `${head}d`, `${head}ed`, `${stem}ing`, `${head}${head.slice(-1)}ing`, `${head}${head.slice(-1)}ed`, ...(head === 'Fly' ? ['Flies'] : [])];
    const tail = rest.length ? ` ${rest.join(' ')}` : '';
    return new RegExp(`\\b(${forms.join('|')})${tail}\\b`);
};

const patterns = Object.keys(names).map(action => [action, englishForms(action)] as const);
const actionsOf = (runeId: string, description: string): string[] =>
    patterns.filter(([action, re]) => re.test(description) && !NOT_THE_ACTION[runeId]?.includes(action)).map(([action]) => action);

const cases = runes.map(r => [r.id, actionsOf(r.id, r.description ?? ''), r.descriptionIt ?? ''] as const).filter(c => c[1].length > 0);

describe('nomi delle azioni nelle descrizioni delle rune', () => {
    it('il controllo vede le azioni base', () => {
        const seen = new Set(cases.flatMap(c => c[1]));
        for (const action of ['Strike', 'Stride', 'Step', 'Interact', 'Escape', 'Squeeze', 'Dismiss', 'Release']) expect(seen).toContain(action);
    });

    it.each(cases)('%s (%j)', (_id, actions, italian) => {
        for (const action of actions) {
            expect(italian, action).toMatch(FORMS[action] ?? new RegExp(names[action]));
            if (WRONG[action]) expect(italian, action).not.toMatch(WRONG[action]);
        }
    });
});
