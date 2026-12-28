import { beforeAll, describe, expect, it } from 'vitest';
import {
    DECK_SIZE, FUMBLE_COLUMNS, HIT_COLUMNS, cardRolls, cardTextForDisplay, cardTextWithDc, drawCard, getDeckCard, getDeckCardIt, impulseColumns,
    loadCriticalDeckIt, remainingCards, shuffleDeck, spellColumns, weaponColumns, type DeckKind, type DeckRow,
} from './criticalDeck';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';
import { recalculateCharacter } from './characterRecalculator';
import { prepareImportedCharacter } from './characterExport';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import { loadContentTranslations } from '../data/i18n';

/** The text of a row as the dice window shows it */
const onScreen = (body: string, language: 'en' | 'it') => blocksToPlainText(parseDescriptionBlocks(`<p>${cardTextForDisplay(body)}</p>`, language)).trim();

const KINDS: DeckKind[] = ['hit', 'fumble'];
const NUMBERS = Array.from({ length: DECK_SIZE }, (_, i) => i + 1);

/** The rows of every card, English (game data) and Italian (data/i18n/criticaldeck.it.json) */
function allRows(): Array<{ id: string; en: DeckRow; it: DeckRow }> {
    return KINDS.flatMap(kind => NUMBERS.flatMap(n => {
        const en = getDeckCard(kind, n)!;
        const it = getDeckCardIt(kind, n)!;
        return en.map((row, i) => ({ id: `${kind} ${n} #${i + 1} (${row.title})`, en: row, it: it[i] }));
    }));
}

beforeAll(async () => {
    await loadContentTranslations();
    await loadCriticalDeckIt();
});

describe('carte dei mazzi: dati', () => {
    it('53 carte per mazzo, quattro righe con titolo e testo, nelle colonne attese', () => {
        expect(DECK_SIZE).toBe(53);
        expect(HIT_COLUMNS).toEqual(['bludgeoning', 'piercing', 'slashing', 'bombSpell']);
        expect(FUMBLE_COLUMNS).toEqual(['melee', 'ranged', 'unarmed', 'spell']);
        for (const kind of KINDS) {
            const columns: readonly string[] = kind === 'hit' ? HIT_COLUMNS : FUMBLE_COLUMNS;
            for (const n of NUMBERS) {
                const card = getDeckCard(kind, n);
                expect(card, `${kind} ${n}`).toHaveLength(4);
                expect(card!.map(r => r.column), `${kind} ${n}`).toEqual([...columns]);
                for (const row of card!) {
                    expect(row.title.length, `${kind} ${n}`).toBeGreaterThan(0);
                    expect(row.body.length, `${kind} ${n}`).toBeGreaterThan(0);
                }
            }
            expect(getDeckCard(kind, 0)).toBeUndefined();
            expect(getDeckCard(kind, 54)).toBeUndefined();
        }
    });

    it('ogni carta ha le quattro righe italiane, con le stesse colonne', () => {
        for (const { id, en, it: row } of allRows()) {
            expect(row, id).toBeDefined();
            expect(row.column, id).toBe(en.column);
            expect(row.title.trim().length, id).toBeGreaterThan(0);
            expect(row.body.trim().length, id).toBeGreaterThan(0);
            expect(row.body, id).not.toBe(en.body);
        }
    });

    it('stesso titolo inglese = stesso titolo italiano (e titoli diversi restano diversi)', () => {
        const itByEn = new Map<string, Set<string>>();
        const enByIt = new Map<string, Set<string>>();
        for (const { en, it: row } of allRows()) {
            const key = en.title.toLowerCase();
            (itByEn.get(key) ?? itByEn.set(key, new Set()).get(key)!).add(row.title);
            (enByIt.get(row.title) ?? enByIt.set(row.title, new Set()).get(row.title)!).add(key);
        }
        expect([...itByEn].filter(([, v]) => v.size > 1).map(([k, v]) => `${k}: ${[...v].join(' / ')}`)).toEqual([]);
        expect([...enByIt].filter(([, v]) => v.size > 1).map(([k, v]) => `${k}: ${[...v].join(' / ')}`)).toEqual([]);
    });

    it('le meccaniche (@Damage, @Check, tiri) sono le stesse in inglese e in italiano, riga per riga', () => {
        const mechanics = (body: string) => {
            const text = cardTextForDisplay(body);
            return [
                ...[...text.matchAll(/@(Damage|Check)\[((?:[^[\]]|\[[^\]]*\])*)\]/g)].map(m => `${m[1]}:${m[2].replace(/\s+/g, '')}`),
                ...[...text.matchAll(/\[\[\/r\s*([^\]#]*)/g)].map(m => `r:${m[1].replace(/\s+/g, '')}`),
            ].sort();
        };
        const wrong = allRows().filter(r => JSON.stringify(mechanics(r.en.body)) !== JSON.stringify(mechanics(r.it.body)))
            .map(r => `${r.id}: ${mechanics(r.en.body).join(' ')} ≠ ${mechanics(r.it.body).join(' ')}`);
        expect(wrong).toEqual([]);
    });

    it('i numeri scritti nel testo (CD, bonus, penalità, condizioni) tornano in italiano', () => {
        // distances are converted to metres and are left out
        const numbers = (body: string) => {
            const text = parsePF2EAnnotations(cardTextForDisplay(body), 'en').replace(/<[^>]+>/g, ' ');
            return [...text.matchAll(/(?<![\d.,])(?:DC |[+–-])\d+(?![-\d]*[- ]?(?:foot|feet))/g)].map(m => m[0].replace('–', '-').replace('DC ', '')).sort();
        };
        const numbersIt = (body: string) => {
            const text = parsePF2EAnnotations(cardTextForDisplay(body), 'it').replace(/<[^>]+>/g, ' ');
            return [...text.matchAll(/(?<![\d.,])(?:CD |[+–-])\d+(?![\d,]* ?m(?![a-zà-ù]))/g)].map(m => m[0].replace('–', '-').replace('CD ', '')).sort();
        };
        const wrong = allRows().filter(r => JSON.stringify(numbers(r.en.body)) !== JSON.stringify(numbersIt(r.it.body)))
            .map(r => `${r.id}: ${numbers(r.en.body).join(' ')} ≠ ${numbersIt(r.it.body).join(' ')}`);
        expect(wrong).toEqual([]);
    });

    it('a schermo non resta markup Foundry, né in inglese né in italiano', () => {
        const residue = /@|\[\[|\]|\[|Compendium|PF2E\.|(?<!Crit )\bEffect:|Effetto:|\bundefined\b|\bsuccess\b/;
        const bad: string[] = [];
        for (const { id, en, it: row } of allRows()) {
            // the very path of the screen (CriticalDeckSection renders the row with RichDescription)
            const english = onScreen(en.body, 'en');
            const italian = onScreen(row.body, 'it');
            // the d4 table of Wild Surge is a label of the data: «1d4; 1-acid; …»
            if (residue.test(english) || /<\w/.test(english)) bad.push(`${id} EN: ${english}`);
            if (residue.test(italian) || /<\w/.test(italian)) bad.push(`${id} IT: ${italian}`);
            if (/\b(?:feet|foot|ft)\b|\b(?:the|target|you|your|damage|until)\b/i.test(italian)) bad.push(`${id} IT inglese: ${italian}`);
            if (/(?<![a-zà-ù])(\p{L}{4,}) \1(?![a-zà-ù])/iu.test(italian)) bad.push(`${id} IT parola doppia: ${italian}`);
        }
        expect(bad).toEqual([]);
    });

    it('le frasi con le annotazioni si leggono bene in italiano', () => {
        const text = (kind: DeckKind, n: number, i: number) => onScreen(getDeckCardIt(kind, n)![i].body, 'it');
        expect(text('hit', 1, 3)).toBe('Il bersaglio subisce 1d8 danni da veleno.');
        expect(text('hit', 8, 0)).toBe('Effetto critico: Il bersaglio subisce 1d6 danni persistenti da sanguinamento.');
        expect(text('fumble', 11, 3)).toBe('Subisci 1 danno persistente da sanguinamento.');
        expect(text('fumble', 19, 0)).toBe('Sei Impreparato fino alla fine del tuo prossimo turno.');
    });

    it('un effetto Foundry in coda alla carta (da trascinare in Foundry) non si mostra', () => {
        const shrink = getDeckCard('hit', 25)![3];
        expect(shrink.body).toContain('Spell Effect: Shrink');
        expect(cardTextForDisplay(shrink.body)).not.toContain('Spell Effect');
        // an unlabeled effect in the middle of the sentence shows the effect name
        expect(onScreen(getDeckCard('fumble', 19)![0].body, 'en')).toBe('You are Off-Guard until end of your next turn.');
    });
});

describe('carte dei mazzi: tiri nella carta', () => {
    const rolls = (kind: DeckKind, n: number, i: number) => cardRolls(getDeckCard(kind, n)![i].body);

    it('@Damage con tipo, persistente e sanguinamento', () => {
        expect(rolls('hit', 1, 3)).toEqual([{ formula: '1d8', damageType: 'poison', persistent: false }]);
        expect(rolls('hit', 8, 0)).toEqual([{ formula: '1d6', damageType: 'bleed', persistent: true }]);
        expect(rolls('hit', 40, 3)).toEqual([{ formula: '1d6', damageType: 'fire', persistent: true }]);
        expect(rolls('hit', 28, 3)).toEqual([{ formula: '1d6', damageType: undefined, persistent: true }]);
    });

    it('[[/r]]: il dado si tira, il moltiplicatore della distanza resta da applicare', () => {
        expect(rolls('hit', 5, 3)).toEqual([{ formula: '1d4', persistent: false }]);
        expect(rolls('hit', 44, 0)).toEqual([{ formula: '1d4', persistent: false, times: 5 }]);
        expect(rolls('fumble', 16, 0)).toEqual([{ formula: '1d6', persistent: false, times: 5 }, { formula: '1d8', persistent: false }]);
    });

    it('nessun pulsante per un danno fisso (1 sanguinamento) e per le righe senza tiri', () => {
        expect(rolls('fumble', 11, 3)).toEqual([]);
        expect(rolls('hit', 10, 2)).toEqual([]);
    });
});

describe('carte dei mazzi: CD degli effetti (carta «The Rules»: CD di classe del PG, CD difficile del livello per una creatura)', () => {
    it('la CD va nelle prove senza CD; quelle con la loro CD (prova semplice 5, Atletica 20) restano', () => {
        expect(cardTextWithDc('The target must succeed at a @Check[fortitude] or die.', 27)).toBe('The target must succeed at a @Check[fortitude|dc:27] or die.');
        expect(cardTextWithDc('must succeed at a @Check[ will] saving throw', 27)).toBe('must succeed at a @Check[will|dc:27] saving throw');
        expect(cardTextWithDc('a @Check[flat|dc:5] and @Check[athletics|dc:20|name:Unlodge Weapon]', 27)).toBe('a @Check[flat|dc:5] and @Check[athletics|dc:20|name:Unlodge Weapon]');
        expect(cardTextWithDc('a @Check[fortitude] save', undefined)).toBe('a @Check[fortitude] save');
    });

    it('a schermo: «Colpo alla Testa» (carta 32, perforante) dice la CD in inglese e in italiano', () => {
        const en = getDeckCard('hit', 32)!.find(row => row.column === 'piercing')!;
        const it = getDeckCardIt('hit', 32)!.find(row => row.column === 'piercing')!;
        expect(onScreen(cardTextWithDc(en.body, 27), 'en')).toMatch(/DC 27/);
        expect(onScreen(cardTextWithDc(it.body, 27), 'it')).toMatch(/CD 27/);
        expect(onScreen(en.body, 'en')).not.toMatch(/DC \d/);
    });
});

describe('carte dei mazzi: pesca senza ripetizioni', () => {
    it('53 pescate sono 53 carte diverse; la 54ª rimescola', () => {
        let state = undefined as ReturnType<typeof drawCard>['state'] | undefined;
        const seen = new Set<number>();
        let seed = 7;
        const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        for (let i = 0; i < 53; i++) {
            const draw = drawCard(state, 'hit', rng);
            expect(draw.reshuffled).toBe(false);
            expect(seen.has(draw.number)).toBe(false);
            seen.add(draw.number);
            state = draw.state;
        }
        expect(seen.size).toBe(53);
        expect(remainingCards(state, 'hit')).toBe(0);
        const next = drawCard(state, 'hit', () => 0);
        expect(next.reshuffled).toBe(true);
        expect(next.number).toBe(1);
        expect(remainingCards(next.state, 'hit')).toBe(52);
    });

    it('i due mazzi sono indipendenti; lo stato di partenza non viene modificato', () => {
        const start = { hit: [1, 2, 3] };
        const draw = drawCard(start, 'fumble', () => 0.999999);
        expect(draw.number).toBe(53);
        expect(draw.state.hit).toEqual([1, 2, 3]);
        expect(draw.state.fumble).toEqual([53]);
        expect(start).toEqual({ hit: [1, 2, 3] });
        expect(drawCard(start, 'hit', () => 0).number).toBe(4);
    });

    it('uno stato rovinato (import, versione vecchia) non rompe la pesca', () => {
        const broken = { hit: [1, 1, 99, 0, 2.5, 'x'], fumble: 'no' } as unknown as Parameters<typeof drawCard>[0];
        expect(remainingCards(broken, 'hit')).toBe(52);
        expect(remainingCards(broken, 'fumble')).toBe(53);
        expect(drawCard(broken, 'hit', () => 0).state.hit).toEqual([1, 2]);
    });

    it('la pesca ricorda l\'ultima carta con la colonna; rimescola svuota le carte uscite di un mazzo o di entrambi', () => {
        const draw = drawCard(undefined, 'hit', () => 0, 'slashing');
        expect(draw.state.last).toEqual({ kind: 'hit', number: 1, column: 'slashing' });
        expect(shuffleDeck({ hit: [1, 2], fumble: [3], last: draw.state.last })).toEqual({ hit: [], fumble: [], last: draw.state.last });
    });
});

describe('il mazzo salvato sulla scheda', () => {
    it('ricalcolo, migrazione e import del JSON conservano l\'opzione e le carte uscite', () => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        character.criticalDeck = { hit: [3, 7], fumble: [], last: { kind: 'hit', number: 7, column: 'slashing' } };
        const file = () => JSON.parse(JSON.stringify(character));
        for (const result of [recalculateCharacter(file()), migrateCharacter(file()), prepareImportedCharacter(file())]) {
            expect(result.variantRules.criticalDeck).toBe(true);
            expect(result.criticalDeck).toEqual(character.criticalDeck);
        }
    });
});

describe('carte dei mazzi: colonna del tiro', () => {
    it('colpo con un\'arma: tipo di danno; la bomba usa «bomba o incantesimo»', () => {
        expect(weaponColumns({ damageType: 'slashing' })).toEqual({ hit: 'slashing', fumble: 'melee' });
        expect(weaponColumns({ damageType: 'Piercing', isRanged: true })).toEqual({ hit: 'piercing', fumble: 'ranged' });
        expect(weaponColumns({ damageType: 'fire', isRanged: true, bomb: true })).toEqual({ hit: 'bombSpell', fumble: 'ranged' });
        expect(weaponColumns({ damageType: 'bludgeoning', unarmed: true })).toEqual({ hit: 'bludgeoning', fumble: 'unarmed' });
        expect(weaponColumns({ damageType: 'piercing', unarmed: true, isRanged: true })).toEqual({ hit: 'piercing', fumble: 'unarmed' });
    });

    it('un\'arma con danni non fisici non ha una riga per il colpo (si mostrano tutte)', () => {
        expect(weaponColumns({ damageType: 'fire' })).toEqual({ hit: undefined, fumble: 'melee' });
    });

    it('incantesimo e impulsi', () => {
        expect(spellColumns()).toEqual({ hit: 'bombSpell', fumble: 'spell' });
        expect(impulseColumns({ damageType: 'fire', isMelee: false })).toEqual({ hit: 'bombSpell', fumble: 'ranged' });
        expect(impulseColumns({ damageType: 'bludgeoning', isMelee: true })).toEqual({ hit: 'bludgeoning', fumble: 'melee' });
    });
});
