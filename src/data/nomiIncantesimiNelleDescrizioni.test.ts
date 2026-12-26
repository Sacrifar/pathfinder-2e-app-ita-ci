// I testi italiani devono chiamare gli incantesimi col nome che l'app mostra (`getContentNameIt`: prima la mappa a mano di
// `translations.ts`, poi `names` di `spells.it.json`): le descrizioni degli incantesimi e, per le etichette dei link,
// anche quelle di talenti, oggetti, azioni e privilegi di classe.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getContentNameIt } from './translations';
import { iconCatalog } from '../icons/names';
import { MERGED_LEGACY_SPELLS, REPLACED_LEGACY_SPELLS } from '../utils/monsterSpellNames';

interface RawSpell { _id: string; name: string; system: { description: { value: string } } }

const italian = JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n/spells.it.json'), 'utf8')) as {
    descriptions: Record<string, string>;
};

const nameIt = (spell: string): string | undefined => getContentNameIt('spell', spell);

const byId = new Map<string, RawSpell>();
const byName = new Map<string, RawSpell>();
const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (entry.name.endsWith('.json') && entry.name !== '_folders.json') {
            const spell = JSON.parse(readFileSync(path, 'utf8')) as RawSpell;
            byId.set(spell._id, spell);
            byName.set(spell.name, spell);
        }
    }
};
walk(join(process.cwd(), 'src/data/pf2e/spells'));

/** Solo il testo: via i link, i tiri e i tag. */
const plain = (html: string): string => html
    .replace(/@(UUID|Compendium|Damage|Check|Template)\[(?:[^[\]]|\[[^\]]*\])*\](\{[^}]*\})?/g, ' § ')
    .replace(/\[\[[^\]]*\]\](\{[^}]*\})?/g, ' § ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

const word = (name: string): RegExp =>
    new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu');

const italianOf = (name: string): string => italian.descriptions[byName.get(name)!._id];

/**
 * Qui l'inglese usa le parole del nome come prosa (la cosa o l'azione), non come nome dell'incantesimo:
 * la frase italiana resta libera.
 */
const OWN_NAME_AS_PROSE: Record<string, string> = {
    'Bloody Tendrils': 'schiavi a forma di viticci sanguigni',
    'Borrow Time': '«borrow time» è il verbo (prendere in prestito il tempo)',
    'Call to Arms': 'il grido che lanci',
    'Crashing Wave': 'l\'onda che evochi',
    'Deep Breath': 'il respiro che prendi',
    'Falling Stars': 'le stelle cadenti che richiami',
    'Field of Life': 'il campo di energia vitale',
    'Hedge Prison': 'la prigione di siepi che evochi',
    'Horrific Visage': 'l\'aspetto di una strega',
    'Missed Cue': 'la convinzione di aver mancato una battuta',
    'Rally Point': 'il punto di raccolta che segni',
    'Rip the Spirit': 'l\'azione di strappare lo spirito',
    'Shifting Sand': 'la sabbia che si muove',
    'Soothing Words': 'le parole che pronunci',
    'Store Time': 'l\'azione di immagazzinare tempo',
    'Subconscious Suggestion': 'il suggerimento impiantato',
    'Tattoo Whispers': '«whispers» è un verbo',
    'Vampiric Maiden': 'la vergine di ferro evocata, gioco di parole con «iron maiden»',
};

/** Nomi di una parola usati davvero come nome nel testo (gli altri sono verbi o sostantivi comuni). */
const SINGLE_WORD_NAMES = ['Bane', 'Bless', 'Desiccate', 'Enthrall', 'Hypnotize', 'Parch'];

/** [incantesimo, incantesimo citato in chiaro (senza link)]. */
const PLAIN_REFERENCES: Array<[string, string]> = [
    ['Astral Projection', 'Dispel Magic'],
    ['Call of the Quenching', 'Summon Animal'],
    ['Cinder Scribe', 'Dispel Magic'],
    ['Earth and Sky', 'Gentle Landing'],
    ['Holy Host', 'Truesight'],
    ['Return Beacon', 'Detect Magic'],
    ['Root in Place', 'One with Plants'],
    ['Veil of Broken Reality', 'Freeze Time'],
    ['Ward Domain', 'Detonate Magic'],
];

/** Etichette volute diverse dalla mappa: `file|incantesimo|etichetta` → motivo. */
const LABEL_AS_WRITTEN: Record<string, string> = {
    'src/data/i18n/equipment.it.json|Phantasmal Minion|Servitori Fantasma':
        'plurale voluto dalla frase («uno stuolo di…»), plurale anche nell\'originale',
    'src/data/i18n/feats.it.json|Flurry of Claws|Artigli di Drago':
        'Mighty Wings: l\'originale dice «Dragon Claws», l\'incantesimo Legacy che dava gli artigli; Raffica di Artigli non li dà (decisione dell\'utente 2026-12-08)',
};

/**
 * Il nome che l'app mostra per l'incantesimo collegato: il suo, anche se è Legacy (Ray of Frost = «Raggio di Gelo»). Nelle creature la
 * scheda del mostro mostra al suo posto il sostituto Remaster (Frostbite = «Congelamento», `monsterSpellNames.ts`), e il testo con lei.
 */
const shownName = (file: string, spell: string): string | undefined => {
    const replacement = file.includes('/creatures-') ? { ...MERGED_LEGACY_SPELLS, ...REPLACED_LEGACY_SPELLS }[spell.toLowerCase()] : undefined;
    if (!replacement) return nameIt(spell);
    return nameIt([...byName.keys()].find(name => name.toLowerCase() === replacement.remaster) ?? spell);
};

/** I link a incantesimi del testo che non si leggono come nell'app. Un link senza etichetta mostra il nome dell'incantesimo collegato. */
const labelProblems = (file: string, text: string): Array<{ key: string; message: string }> =>
    [...text.matchAll(/@(?:UUID|Compendium)\[(?:Compendium\.)?pf2e\.spells-srd\.(?:Item\.)?([^\]]+)\](?:\{([^}]*)\})?/g)].flatMap(([, target, raw]) => {
        const cited = byId.get(target) ?? byName.get(target);
        if (!cited) return [{ key: `${file}|${target}|?`, message: `${file}: il link a «${target}» non porta a un incantesimo dei dati` }];
        const name = shownName(file, cited.name);
        const label = raw === undefined ? nameIt(cited.name) : raw.replace(/\\'/g, '\'');
        return !name || label === name ? [] : [{ key: `${file}|${cited.name}|${label}`, message: `${file}: «${label}» invece di «${name}»` }];
    });

/** I file di testi italiani che possono contenere link a incantesimi. */
const italianSources = (): string[] => {
    const out: string[] = [];
    const collect = (dir: string, extension: string): void => {
        for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
            const path = `${dir}/${entry.name}`;
            if (entry.isDirectory()) collect(path, extension);
            else if (entry.name.endsWith(extension) && !entry.name.endsWith('.test.ts')) out.push(path);
        }
    };
    collect('src/data/i18n', '.json');
    collect('src/data/classFeatureDescriptionsIt', '.ts');
    return out;
};

const readSource = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8');

/** Tutte le etichette dei testi italiani: quante guardate, quelle sbagliate e le eccezioni usate un numero di volte diverso da uno. */
const scanLabels = (read: (file: string) => string = readSource): { checked: number; wrong: string[]; exceptions: string[] } => {
    const wrong: string[] = [];
    const uses = new Map(Object.keys(LABEL_AS_WRITTEN).map(key => [key, 0]));
    let checked = 0;
    for (const file of italianSources()) {
        const text = read(file);
        checked += [...text.matchAll(/pf2e\.spells-srd\.[^\]]+\]\{/g)].length;
        for (const { key, message } of labelProblems(file, text)) {
            const count = uses.get(key);
            if (count === undefined) wrong.push(message);
            else uses.set(key, count + 1);
        }
    }
    return { checked, wrong, exceptions: [...uses].filter(([, count]) => count !== 1).map(([key, count]) => `${key}: ${count} usi invece di 1`) };
};

describe('nomi degli incantesimi nelle descrizioni italiane', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Benedizione, Anatema e Riarsura chiamano se stessi col proprio nome, non con quello di un altro', () => {
        expect(italianOf('Bless')).toContain('Benedizione può contrastare');
        expect(italianOf('Bless')).not.toMatch(/Benedire|Benedizione Protettiva/);
        expect(italianOf('Bane')).toContain('Anatema può contrastare');
        expect(italianOf('Parch')).toContain('immuni a Riarsura');
        expect(italianOf('Parch')).not.toMatch(/disseccare|inaridire/i);
        // Gentle Landing è «Atterraggio Morbido», Soft Landing «Atterraggio Soffice»
        expect(italianOf('Earth and Sky')).toContain('Atterraggio Morbido');
        expect(italianOf('Earth and Sky')).not.toMatch(/atterraggio (soffice|dolce)/i);
    });

    it('nei testi Wholeness of Body si legge col nome Remaster; talento e incantesimo sono «Armonizzare Sé Stessi», con l\'accento', () => {
        expect(nameIt('Harmonize Self')).toBe('Armonizzare Sé Stessi');
        expect(getContentNameIt('feat', 'Harmonize Self')).toBe('Armonizzare Sé Stessi');
        // l'icona porta ancora lo slug Legacy, ma l'etichetta è quella dell'incantesimo
        expect(iconCatalog['wholeness-of-body'].label).toBe('Armonizzare Sé Stessi');
        expect(italianSources().filter(file => /integrità del corpo|armonizzare se stess/i.test(readFileSync(join(process.cwd(), file), 'utf8')))).toEqual([]);
    });

    it('Mighty Wings dice quello che dice l\'originale: gli effetti del vecchio Artigli di Drago, non di Raffica di Artigli', () => {
        const feats = JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n/feats.it.json'), 'utf8')) as { descriptions: Record<string, string> };
        expect(feats.descriptions.SlXLsuxBHeUyUPII).toContain('gli effetti di @UUID[Compendium.pf2e.spells-srd.Item.Flurry of Claws]{Artigli di Drago}');
        // il talento Claws of the Dragon tiene il suo nome, diverso da quello del vecchio incantesimo
        expect(getContentNameIt('feat', 'Claws of the Dragon')).toBe('Artigli del Drago');
    });

    it('un incantesimo citato in chiaro porta il nome della mappa', () => {
        const wrong = PLAIN_REFERENCES
            .filter(([spell, cited]) => !italianOf(spell).includes(nameIt(cited)!))
            .map(([spell, cited]) => `${spell}: manca «${nameIt(cited)}»`);
        expect(wrong).toEqual([]);
    });

    it('in tutti i testi italiani l\'etichetta di un link a un incantesimo è il suo nome, maiuscole comprese', () => {
        const { checked, wrong, exceptions } = scanLabels();
        expect(checked).toBeGreaterThan(500);
        expect(wrong).toEqual([]);
        // zero usi: l'eccezione non serve più; due o più: copre anche un testo per cui non è stata scritta
        expect(exceptions).toEqual([]);
    });

    it('un\'eccezione di LABEL_AS_WRITTEN vale per un solo link, non per tutto il file', () => {
        const [phantasmal, claws] = Object.keys(LABEL_AS_WRITTEN);
        const altered = (target: string, change: (text: string) => string) => scanLabels(file => {
            if (file !== target) return readSource(file);
            const text = change(readSource(file));
            expect(text, `${file}: la prova non ha cambiato nulla`).not.toBe(readSource(file));
            return text;
        }).exceptions;
        // l'altro talento che collega Flurry of Claws prende il nome dell'eccezione
        expect(altered('src/data/i18n/feats.it.json', text => text.replace('Flurry of Claws]{Raffica di Artigli}', 'Flurry of Claws]{Artigli di Drago}')))
            .toEqual([`${claws}: 2 usi invece di 1`]);
        // un'altra voce degli oggetti chiama Phantasmal Minion al plurale
        expect(altered('src/data/i18n/equipment.it.json', text => `${text} @UUID[Compendium.pf2e.spells-srd.Item.Phantasmal Minion]{Servitori Fantasma}`))
            .toEqual([`${phantasmal}: 2 usi invece di 1`]);
        // e un'eccezione che nessuno usa più va tolta
        expect(altered('src/data/i18n/feats.it.json', text => text.replace('Flurry of Claws]{Artigli di Drago}', 'Flurry of Claws]{Raffica di Artigli}')))
            .toEqual([`${claws}: 0 usi invece di 1`]);
    });

    it('Ray of Frost si legge «Raggio di Gelo» dove il link dà quell\'incantesimo, «Congelamento» nelle creature; un nome vecchio nell\'etichetta è un errore', () => {
        const link = (spell: string, label?: string) => `@UUID[Compendium.pf2e.spells-srd.Item.${spell}]${label === undefined ? '' : `{${label}}`}`;
        const messages = (file: string, text: string) => labelProblems(file, text).map(({ message }) => message);
        const feats = 'src/data/i18n/feats.it.json';
        const creature = 'src/data/i18n/creatures-tranche-texts/l01.it.json';
        expect(messages(feats, link('Ray of Frost', 'Raggio di Gelo') + link('Ray of Frost') + link('Frostbite', 'Congelamento'))).toEqual([]);
        expect(messages(feats, link('Ray of Frost', 'Congelamento'))).toEqual([`${feats}: «Congelamento» invece di «Raggio di Gelo»`]);
        expect(messages(creature, link('Ray of Frost', 'Congelamento') + link('Cone of Cold', 'Tormenta Urlante'))).toEqual([]);
        for (const label of ['Raggio di Gelo', undefined]) {
            expect(messages(creature, link('Ray of Frost', label))).toEqual([`${creature}: «Raggio di Gelo» invece di «Congelamento»`]);
        }
        // un nome vecchio è rosso anche dove è voluto: passa solo perché la voce sta in LABEL_AS_WRITTEN
        expect(messages(feats, link('Flurry of Claws', 'Artigli di Drago'))).toEqual([`${feats}: «Artigli di Drago» invece di «Raffica di Artigli»`]);
        expect(messages(feats, link('Un Incantesimo Che Non Esiste', 'Prova'))).toHaveLength(1);
    });

    it('QA insieme F-9: un nome di incantesimo in corsivo (<em>) o tra «» (it.ts, translations.ts) sta in maiuscolo (come lo mostra la mappa), mai «muro cromatico» o «velo della realtà infranta»', () => {
        const names = new Map<string, string>();
        for (const spell of byName.values()) {
            const it = nameIt(spell.name);
            if (it && it.length > 5) names.set(it.toLowerCase(), it);
        }
        const wrong: string[] = [];
        // gli oggetti (equipment*.json) possono chiamarsi come un incantesimo («lamento ansimante»): lì il corsivo minuscolo è giusto
        // it.ts e translations.ts non hanno HTML: lì i nomi stanno tra «» (stessa mappa, stesse regole)
        const quoted = ['src/i18n/it.ts', 'src/data/translations.ts'];
        const files = [...italianSources().filter(f => !f.includes('/equipment')), ...quoted];
        for (const file of files) {
            const text = readFileSync(join(process.cwd(), file), 'utf8');
            const labels = [...text.matchAll(quoted.includes(file) ? /«([^»]{4,80})»/g : /<em>([^<]{4,80})<\/em>/g)];
            // controllo di sanità: la scansione di questi due file non può tornare vuota
            if (quoted.includes(file)) expect(labels.length, `${file}: nessuna etichetta tra «» trovata`).toBeGreaterThan(0);
            for (const [, raw] of labels) {
                const label = raw.replace(/\\'/g, '\'');
                const lower = label.toLowerCase();
                // il nome intero, o il nome seguito da una parola in più («Muro Cromatico rosso»: il colore resta minuscolo)
                for (const [key, proper] of names) {
                    if (lower !== key && !(lower.startsWith(`${key} `) && lower.split(' ').length === key.split(' ').length + 1)) continue;
                    if (!label.startsWith(proper)) wrong.push(`${file}: «${label}» invece di «${proper}${label.slice(proper.length)}»`);
                }
            }
        }
        expect([...new Set(wrong)]).toEqual([]);
    });

    it('un incantesimo che l\'originale nomina se stesso usa il proprio nome italiano', () => {
        const wrong: string[] = [];
        for (const [id, html] of Object.entries(italian.descriptions)) {
            const spell = byId.get(id);
            const name = spell && nameIt(spell.name);
            if (!spell || !name) continue;
            const named = /[ '-]/.test(spell.name) || SINGLE_WORD_NAMES.includes(spell.name);
            if (!named || spell.name in OWN_NAME_AS_PROSE) continue;
            if (!word(spell.name).test(plain(spell.system.description.value))) continue;
            if (!word(name).test(plain(html))) wrong.push(`${spell.name} = «${name}»`);
        }
        expect(wrong).toEqual([]);
    });
});
