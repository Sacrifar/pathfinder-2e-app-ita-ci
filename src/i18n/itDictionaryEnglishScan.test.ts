/**
 * Guardia (lotto L2): i valori di `it.ts` non devono restare inglesi.
 *  1. valore italiano UGUALE al valore inglese della stessa chiave, anche di una o due parole (le stringhe oltre 2 parole le prende già
 *     `scansioneIt.test.ts`): serve una voce in `IDENTICHE_VOLUTE` con il motivo (nomi propri, sigle, termini lasciati in inglese);
 *  2. valore italiano con una parola di gioco inglese della lista di `localizedTextAst.ts` (Vessel, Junction, Blast…) o con parole
 *     inglesi comuni («the», «your», «with»…): serve una voce in `INGLESE_VOLUTO` con il motivo.
 * Lista completa con `SCAN_IT_REPORT=1`.
 */
import { describe, expect, it } from 'vitest';
import { it as itDict } from './it';
import { en as enDict } from './en';
import { ENGLISH_FUNCTION_WORD, ENGLISH_GAME_WORD } from '../utils/localizedTextAst';

/** Toglie i segnaposto `{x}` e il markup prima di cercare le parole. */
function plain(text: string): string {
    return text.replace(/\{[^}]*\}/g, ' ').replace(/<[^>]*>/g, ' ');
}

/** Costruisce una mappa chiave → motivo da gruppi con lo stesso motivo. */
function groups(entries: Record<string, string[]>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [motivo, keys] of Object.entries(entries)) for (const key of keys) out[key] = motivo;
    return out;
}

/** Chiave → motivo: il valore italiano è uguale all'inglese di proposito (parola italiana identica, sigla, glossario, nome proprio). */
const IDENTICHE_VOLUTE: Record<string, string> = groups({
    'Sorgente Versatile del Chierico: l’aggettivo isolato coincide nelle due lingue': ['cleric.fontVersatile'],
    'parola italiana identica all\'inglese (area, bonus, base, menu, home, kit, standard, versatile, raro…)': [
        'alchemist.max', 'auth.account', 'barbarian.animal.orca', 'barbarian.totem', 'browse.area', 'builder.esoterica', 'crafting.formulaSlot', 'customEffect.bonus',
        'customPackUi.opt.bonus', 'customSpellUi.area', 'defense.immunityTo', 'deity.category.pantheon', 'gear.maxInvested', 'gm.archive.partyLevelAuto',
        'gm.encounter.auto', 'impulse.agile', 'inventor.area', 'label.bonus', 'label.kit', 'label.versatile', 'languagePicker.rarity.rare', 'menu.title', 'nav.home',
        'nav.menu', 'necromancer.area', 'pets.area.breathShape', 'situational.terrain.arena','spell.area', 'stats.base', 'tooltip.base', 'customItem.frequencyPer',
    ],
    'sigla o abbreviazione uguale in italiano (Int, Mod, Tot, Prof, Cond, min, temp., online)': [
        'ability.short.int', 'abilityAbbr.int', 'activity.minuteOnly', 'activity.tenMinutesOnly', 'battleForm.minutes', 'beastLord.int', 'companion.attr.int', 'gm.damageMod', 'gm.statsHpTemp', 'gm.strip.online',
        'l10n.modShort', 'l10n.totalShort', 'print.part.ability', 'print.part.condition', 'stats.int',
    ],
    'termine di gioco lasciato in inglese dal glossario (round, Background, Racket, eidolon, Panache, Buff, Aura) — docs/GLOSSARIO-IT.md': [
        'abilityBoostModal.background', 'builder.background', 'champion.round', 'effects.duration.round', 'feats.frequencyPer.round', 'gm.sessionRound', 'gmCheat.monster.aura.name',
        'pets.eidolon', 'rogue.racket', 'situational.situation.self:effect:panache', 'summoner.eidolon', 'swashbuckler.panache', 'tooltip.buff',
    ],
    'tipo di bonus «status», in inglese anche nei manuali italiani (lotto 3b dei nomi ufficiali)': ['buff.type.status', 'customPackUi.bt.status', 'monk.acType.status'],
    'etichetta «Legacy» (regole pre-remaster), lasciata in inglese: approvato dall\'utente 2026-11-26': ['battleForm.legacy', 'feats.legacy'],
    'nome proprio (prodotto, luoghi e creature di Golarion)': [
        'biography.birthplacePlaceholder', 'home.title', 'situational.devilForm.coarti', 'situational.devilForm.levaloch', 'situational.devilForm.sarglagon', 'situational.devilForm.vordine',
    ],
    'nome della società nella descrizione italiana di Discorso Segreto': ['featChoice.lacunafex'],
});

/** Chiave → motivo: il valore italiano contiene una parola inglese di proposito (citazione, nome proprio…). */
const INGLESE_VOLUTO: Record<string, string> = groups({
    'sottotipo inglese tra parentesi dopo «Sapienza» (come le abilità Lore nell\'interfaccia: «Sapienza (Architecture)»)': ['customPackUi.lore', 'situational.selector.lore-skill-check'],
});

export function findIdenticalShort(it: Record<string, string>, en: Record<string, string>): string[] {
    return Object.keys(it)
        .filter(k => typeof en[k] === 'string' && it[k].trim() === en[k].trim() && /\p{L}{3,}/u.test(plain(it[k])))
        .sort();
}

export function findEnglishWords(it: Record<string, string>): { key: string; word: string }[] {
    const out: { key: string; word: string }[] = [];
    for (const [key, value] of Object.entries(it)) {
        if (typeof value !== 'string') continue;
        const text = plain(value);
        const word = ENGLISH_GAME_WORD.exec(text)?.[1] ?? ENGLISH_FUNCTION_WORD.exec(text.toLowerCase())?.[1];
        if (word) out.push({ key, word });
    }
    return out.sort((a, b) => a.key.localeCompare(b.key));
}

describe('Guardia it.ts: nessun valore rimasto inglese (lotto L2)', () => {
    it('il rilevatore vede un valore uguale all\'inglese e uno con parole inglesi, e non una frase italiana', () => {
        expect(findIdenticalShort({ a: 'Strike', b: 'Colpo', c: '{n}', d: 'OK' }, { a: 'Strike', b: 'Strike', c: '{n}', d: 'OK' })).toEqual(['a']);
        expect(findEnglishWords({ a: 'Incantesimo Vessel', b: 'Gain the bonus', c: 'Ottieni il bonus', d: 'Vale {with}' })).toEqual([
            { key: 'a', word: 'Vessel' },
            { key: 'b', word: 'gain' },
        ]);
    });

    it('nessun valore italiano di una o due parole uguale all\'inglese senza motivo', () => {
        const list = findIdenticalShort(itDict, enDict).filter(k => !(k in IDENTICHE_VOLUTE));
        if (process.env.SCAN_IT_REPORT) console.info(`[it.ts identici] ${list.length}\n${list.map(k => `${k}\t${itDict[k]}`).join('\n')}`);
        expect(list, `valori di it.ts uguali all'inglese (traduci o aggiungi a IDENTICHE_VOLUTE con il motivo):\n${list.map(k => `${k}\t${itDict[k]}`).join('\n')}`).toEqual([]);
    });

    it('nessun valore italiano con parole inglesi senza motivo', () => {
        const list = findEnglishWords(itDict).filter(f => !(f.key in INGLESE_VOLUTO));
        if (process.env.SCAN_IT_REPORT) console.info(`[it.ts con parole inglesi] ${list.length}\n${list.map(f => `${f.key}\t«${f.word}»\t${itDict[f.key]}`).join('\n')}`);
        expect(list, `valori di it.ts con parole inglesi (traduci o aggiungi a INGLESE_VOLUTO con il motivo):\n${list.map(f => `${f.key}\t«${f.word}»\t${itDict[f.key]}`).join('\n')}`).toEqual([]);
    });

    it('le voci volute servono ancora', () => {
        const identiche = new Set(findIdenticalShort(itDict, enDict));
        const inglesi = new Set(findEnglishWords(itDict).map(f => f.key));
        for (const [key, motivo] of Object.entries(IDENTICHE_VOLUTE)) {
            expect(motivo.length, key).toBeGreaterThan(10);
            expect(identiche.has(key), `${key}: voce obsoleta in IDENTICHE_VOLUTE`).toBe(true);
        }
        for (const [key, motivo] of Object.entries(INGLESE_VOLUTO)) {
            expect(motivo.length, key).toBeGreaterThan(10);
            expect(inglesi.has(key), `${key}: voce obsoleta in INGLESE_VOLUTO`).toBe(true);
        }
    });
});
