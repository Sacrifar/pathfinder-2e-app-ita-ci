/**
 * Creature N4: scansione delle righe composte delle schede creatura della tranche 1 (animali di Evoca Animale + Monster Core 1 e 2),
 * resa in italiano come la mostra `GMMonsterStatBlock` (copia di `localizeMonsterForDisplay`, capacità della creatura passate alle funzioni).
 *
 * Residuo = un pezzo con lettere (tra virgole, punti e virgola, parentesi o «plus»/«più») identico nel testo inglese salvato e nella resa
 * italiana. I nomi delle lingue uguali nelle due lingue (Aklo, Goblin, Jotun…) non sono residui.
 * Cricchetto a lista chiusa: un residuo nuovo è un errore (frammento inglese da tradurre); una voce della lista che non compare più è un
 * errore (va tolta dalla lista, così il cricchetto scende).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { loadContentTranslations } from '../data/i18n';
import { LANGUAGE_NAMES_BY_ENGLISH_IT } from '../data/languages';
import { getContentNameIt } from '../data/translations';
import { strikeTableNameIt } from './creatureNames';
import { cleanCreatureText, foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { cleanAndParseDescription, showEnglishHealing } from './pf2eAnnotationParser';
import { tidyStatNote } from './monsterDisplay';
import { flattenParentheses, monsterAcNoteIt, monsterHpNoteIt, monsterSpellNoteIt, unwrapWholeParentheses } from './monsterRowsIt';
import {
    monsterDamageTextIt, monsterDefenseTextIt, monsterLanguagesTextIt, monsterSaveNoteIt, monsterSensesTextIt, monsterSkillsTextIt, monsterSpeedsTextIt,
} from './monsterTextIt';
import { localizeMonsterForDisplay } from './summonLocalization';
import { filterSummonCandidates } from './summonRules';

/** Residui accettati, con il motivo («campo: pezzo», numeri come «#»). */
const KNOWN_RESIDUE: Readonly<Record<string, string>> = {
    // Tabella C approvata dall'utente il 2026-12-03: le due malattie restano in originale
    'damage: mortasheen': 'nome lasciato in originale (tabella C, 2026-12-03)',
    'damage: cacodaemonia': 'nome lasciato in originale (tabella C, 2026-12-03)',
};

/** Separatori dei pezzi. Con il flag `u` e `\p{L}` («ù» non è una lettera per `\b`, che senza `u` vede solo l'ASCII). */
const SPLIT =/\s*(?:[;,()]|(?<!\p{L})(?:plus|più)(?!\p{L}))\s*/u;

function residues(field: string, english: string | undefined, italian: string | undefined, out: Set<string>) {
    if (!english || !italian) return;
    const shown = new Set(italian.split(SPLIT).map(piece => piece.trim()));
    for (const piece of english.split(SPLIT).map(p => p.trim())) {
        if (!/[a-z]{3,}/i.test(piece) || !shown.has(piece)) continue;
        if (LANGUAGE_NAMES_BY_ENGLISH_IT[piece] === piece || /^\d+\s*(?:ft|feet)$/i.test(piece)) continue;
        out.add(`${field}: ${piece.replace(/\d+/g, '#')}`);
    }
}

/**
 * QA n252, tutte le creature (non solo la tranche 1): righe di CA, lingue, TS, sensi e note degli incantesimi con «vs.», «only», «treat as»
 * ancora in inglese o con le parentesi doppie. Lista chiusa: voci uniche dei PNG (campo: inizio del testo inglese).
 */
const KNOWN_MARKERS: ReadonlySet<string> = new Set([
    'save: +1 status vs. magical effects, +4 status vs. mental effects HP 350; Im',
]);

/**
 * QA n252 (ricontrollo), note di CA e di TS di tutto il catalogo: pezzi ancora in inglese. Sono note uniche di PNG (testi lunghi e frasi
 * dei dati incollate nel TS) e le condizioni di pochi mostri; lista chiusa: un pezzo nuovo è un errore, uno tradotto va tolto.
 */
const KNOWN_NOTE_RESIDUE: ReadonlySet<string> = new Set([
    // Solo dati rotti: testo di altre righe incollato nella nota (equipaggiamento, PF, immunità)
    'save: # arrows', 'save: +# status vs. mental effects HP #', 'save: Immunities aging', 'save: composite shortbow', 'save: disease',
]);

/** Parole delle note degli incantesimi che restano uguali in italiano: nomi propri e prestiti. */
const SAME_IN_ITALIAN: ReadonlySet<string> = new Set([
    'area', 'round', 'mochi', 'suzu', 'tonta', 'zombie',
    // Nomi propri, di creature e di luoghi lasciati in originale
    'amneros', 'armag', 'bhuta', 'hae', 'jin', 'kugaptee', 'leng', 'loblobi', 'nindoru', 'phistophilus', 'root', 'sluagh', 'tanglebriar', 'tar',
    'terimor', 'vazgorlu', 'velstrac',
]);

/** Colpi che restano in originale: nomi propri, armi esotiche e due voci rotte dei dati. */
const STRIKES_IN_ORIGINAL: ReadonlySet<string> = new Set([
    'Alietta', 'Jambiya', 'Jian', 'Kanabo', 'Kopis', 'Lyzerium', 'Scamp','Splorch', 'TWANG!', 'Taravari', 'Visperath', 'b9000', 'g7ujik',
]);

/** Parole di almeno tre lettere e ordinali inglesi («3rd»), in minuscolo. */
const wordsOf = (text: string): string[] => text.toLowerCase().match(/\d+(?:st|nd|rd|th)(?!\p{L})|\p{L}{3,}/gu) ?? [];

// QA n263: il testo salvato delle creature tiene «2d8 healing Hit Points» (è la chiave delle traduzioni); a schermo deve leggere
// come il parser leggerebbe oggi l'HTML originale. Sta qui perché scorre già tutto il bestiario (suite isolata).
describe('guarigione nei testi inglesi di tutte le creature, come li mostra la scheda', () => {
    it('showEnglishHealing sul testo salvato = la resa del parser sull\'originale', async () => {
        type Raw = { items?: { name: string; system?: { description?: { value?: string } } }[]; system?: { details?: { publicNotes?: string } } };
        const seen = new Set<string>();
        const wrong: string[] = [];
        for (const entry of await getCreatureIndex()) {
            const creature = (await loadCreature(entry.id)) as unknown as Raw;
            const htmls = [...(creature.items ?? []).map(item => item.system?.description?.value ?? ''), creature.system?.details?.publicNotes ?? ''];
            for (const html of htmls) {
                if (!/@Damage\[[^\n]{0,300}?healing/.test(html) || seen.has(html)) continue;
                seen.add(html);
                const shown = showEnglishHealing(cleanCreatureText(html));
                const parsed = cleanAndParseDescription(html, 'en').replace(/\{item\|([^}]*)\}/g, '$1').replace(/\s+/g, ' ').trim();
                if (shown !== parsed) wrong.push(`${entry.id}: ${shown}`);
            }
        }
        expect(seen.size).toBeGreaterThan(300);
        expect(wrong).toEqual([]);
    }, 180_000);
});

describe('creature N4: righe composte della tranche 1 in italiano', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('QA n252: niente «vs.», «only», «treat as» né parentesi doppie nelle righe di tutte le creature, fuori dalla lista chiusa', async () => {
        const index = await getCreatureIndex();
        expect(index.length, 'creature del catalogo').toBeGreaterThan(5000);
        const found = new Set<string>();
        for (const entry of index) {
            const raw = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            const m = localizeMonsterForDisplay(raw, 'it');
            const own = m.actions;
            const rows: Array<[string, string | undefined, string]> = [
                ['ac', raw.acNote, monsterAcNoteIt(m.acNote ?? '', own)],
                ['languages', raw.languages, monsterLanguagesTextIt(m.languages, own)],
                ['save', raw.saveNote, monsterSaveNoteIt(m.saveNote ?? '', own)],
                // I sensi sono avvolti da una parentesi dalla scheda: si prova anche così
                ['senses', raw.senses, flattenParentheses(`(${monsterSensesTextIt(m.senses, own)})`)],
            ];
            for (const casting of raw.spellcasting ?? []) for (const group of casting.groups) for (const spell of group.spells) {
                if (spell.note) rows.push(['spellNote', spell.note, monsterSpellNoteIt(spell.note, own)]);
            }
            for (const [field, english, italian] of rows) {
                // CA e TS: la nota intera tra parentesi («(22 contro le trappole)») si mostra senza, come le altre
                const wholeWrapped = (field === 'ac' || field === 'save') && unwrapWholeParentheses(italian) !== italian;
                if (italian && (wholeWrapped || /\(\(/.test(italian) || /\b(?:vs\.?|only|treat as)\b/i.test(italian))) found.add(`${field}: ${(english ?? '').slice(0, 70)}`);
            }
        }
        const unexpected = [...found].filter(key => !KNOWN_MARKERS.has(key)).sort();
        const stale = [...KNOWN_MARKERS].filter(key => !found.has(key));
        expect(unexpected, 'righe con «vs.»/«only»/«treat as» in inglese o parentesi doppie (tradurle o aggiungerle a KNOWN_MARKERS)').toEqual([]);
        expect(stale, 'voci di KNOWN_MARKERS ormai tradotte: toglierle dalla lista').toEqual([]);
    }, 300_000);

    it('QA n252 (ricontrollo): nessun pezzo inglese nelle note di CA e di TS di tutte le creature, fuori dalla lista chiusa', async () => {
        const found = new Set<string>();
        for (const entry of await getCreatureIndex()) {
            const raw = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            const m = localizeMonsterForDisplay(raw, 'it');
            residues('ac', raw.acNote, monsterAcNoteIt(m.acNote ?? '', m.actions), found);
            residues('save', raw.saveNote, monsterSaveNoteIt(m.saveNote ?? '', m.actions), found);
        }
        const unexpected = [...found].filter(key => !KNOWN_NOTE_RESIDUE.has(key)).sort();
        const stale = [...KNOWN_NOTE_RESIDUE].filter(key => !found.has(key));
        expect(unexpected, 'pezzi inglesi nelle note di CA o di TS (tradurli o aggiungerli a KNOWN_NOTE_RESIDUE)').toEqual([]);
        expect(stale, 'voci di KNOWN_NOTE_RESIDUE ormai tradotte: toglierle dalla lista').toEqual([]);
    }, 300_000);

    it('QA n253: nessuna parola inglese nelle note degli incantesimi di tutte le creature, fuori dalla lista chiusa', async () => {
        const kept = new Set<string>();
        for (const entry of await getCreatureIndex()) {
            const raw = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            const m = localizeMonsterForDisplay(raw, 'it');
            for (const casting of raw.spellcasting ?? []) for (const group of casting.groups) for (const spell of group.spells) {
                expect(spell.name, raw.name).not.toMatch(/^empty slot/i);
                if (!spell.note) continue;
                const italian = new Set(wordsOf(monsterSpellNoteIt(spell.note, m.actions)));
                for (const word of wordsOf(spell.note)) if (italian.has(word)) kept.add(word);
            }
        }
        // Lista chiusa nei due versi: una parola inglese nuova è un errore, una voce che non serve più va tolta
        expect([...kept].sort(), 'parole inglesi nelle note degli incantesimi (tradurle o aggiungerle a SAME_IN_ITALIAN)').toEqual([...SAME_IN_ITALIAN].sort());
    }, 300_000);

    it('QA n253: ogni Colpo di tutte le creature ha un nome italiano, fuori dalla lista chiusa dei nomi in originale', async () => {
        const missing = new Set<string>();
        for (const entry of await getCreatureIndex()) {
            const raw = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            for (const { name } of raw.attacks) {
                const graded = /^(Lesser|Moderate|Greater|Major|True) (.+)$/.exec(name.trim());
                const translated = strikeTableNameIt(name) ?? getContentNameIt('equipment', name)
                    ?? (graded ? getContentNameIt('equipment', `${graded[2]} (${graded[1]})`) : undefined)
                    // Un Colpo che è una capacità della creatura prende il nome italiano della capacità
                    ?? (localizeMonsterForDisplay(raw, 'it').attacks.some(a => a.name === name && a.nameIt && a.nameIt !== name) ? name : undefined);
                if (!translated) missing.add(name);
            }
        }
        expect([...missing].sort(), 'Colpi senza nome italiano (aggiungerli a strikes o a STRIKES_IN_ORIGINAL)').toEqual([...STRIKES_IN_ORIGINAL].sort());
    }, 300_000);

    it('«plus» e «più» dividono i pezzi, anche dentro un effetto; «piùma» o «surplus» no', () => {
        const found = new Set<string>();
        residues('damage', '1d6 piercing plus zzz venom', '1d6 perforante più zzz venom', found);
        expect([...found]).toEqual(['damage: zzz venom']);
        expect('a più b'.split(SPLIT)).toEqual(['a', 'b']);
        expect('piùma surplus'.split(SPLIT)).toEqual(['piùma surplus']);
    });

    it('nessun frammento inglese fuori dalla lista chiusa', async () => {
        const index = await getCreatureIndex();
        const entries = new Map([
            ...filterSummonCandidates(index, 'summon-animal', 10),
            ...index.filter(entry => entry.pack === 'pathfinder-monster-core' || entry.pack === 'pathfinder-monster-core-2'),
        ].map(entry => [entry.id, entry]));
        expect(entries.size, 'creature della tranche 1').toBeGreaterThan(1100);
        const found = new Set<string>();
        for (const entry of entries.values()) {
            const raw = foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` });
            const m = localizeMonsterForDisplay(raw, 'it');
            const own = m.actions;
            residues('skills', raw.skills, monsterSkillsTextIt(m.skills), found);
            residues('senses', raw.senses, monsterSensesTextIt(m.senses, own), found);
            residues('speeds', raw.speeds, monsterSpeedsTextIt(m.speeds, own), found);
            residues('languages', raw.languages, monsterLanguagesTextIt(m.languages, own), found);
            for (const field of ['immunities', 'weaknesses', 'resistances'] as const) residues(field, raw[field], monsterDefenseTextIt(m[field], own), found);
            residues('acNote', raw.acNote, monsterAcNoteIt(m.acNote ?? '', own), found);
            residues('hpNote', raw.hpNote && tidyStatNote(raw.hpNote, raw.hp), monsterHpNoteIt(tidyStatNote(m.hpNote ?? '', m.hp), own), found);
            residues('saveNote', raw.saveNote, monsterSaveNoteIt(m.saveNote ?? '', own), found);
            raw.attacks.forEach((attack, i) => residues('damage', attack.damage, monsterDamageTextIt(m.attacks[i].damage, own), found));
            for (const casting of raw.spellcasting ?? []) for (const group of casting.groups) for (const spell of group.spells) {
                if (spell.note) residues('spellNote', spell.note, monsterSpellNoteIt(spell.note, own), found);
            }
        }
        const unexpected = [...found].filter(key => !(key in KNOWN_RESIDUE)).sort();
        const stale = Object.keys(KNOWN_RESIDUE).filter(key => !found.has(key));
        expect(unexpected, 'frammenti inglesi nuovi nelle righe composte (tradurli o, con motivo, aggiungerli a KNOWN_RESIDUE)').toEqual([]);
        expect(stale, 'voci di KNOWN_RESIDUE ormai tradotte: toglierle dalla lista').toEqual([]);
    }, 300_000);
});
