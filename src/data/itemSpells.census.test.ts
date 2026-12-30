/**
 * Censimento degli oggetti che lanciano incantesimi (guardia, fix-oggetti-incantesimi). Un oggetto del catalogo la cui description
 * ha una frase con «cast» e il collegamento a un incantesimo (bastoni, bacchette e pergamene a parte: hanno i loro lettori) ha una
 * categoria (`categoryOf`) e deve essere:
 * - registrato (spellGrantingItems*.ts, spellhearts.ts, itemSpells/<categoria>.ts), con TUTTI gli incantesimi che il testo gli fa lanciare; oppure
 * - escluso per sempre, per nome e con il motivo (`excluded` di itemSpells/<categoria>.ts); oppure
 * - nell'elenco chiuso dei «da fare» della sua categoria (itemSpells/pending/<categoria>.json), che può solo calare.
 * Un file per categoria, così lotti diversi non si toccano. Un oggetto nuovo nei dati fa diventare rosso questo file.
 * Delle voci per categoria controlla anche rango e frequenza contro la description (itemSpells/activationText.ts): quello che il testo
 * non permette di leggere va in `noRankInText` o `checkedByHand` del file di categoria.
 * Dopo aver tolto oggetti da un elenco: `ITEM_SPELLS_PENDING_WRITE=1` lo riscrive e abbassa il suo `max` (mai lo alza).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from './pf2e-loader';
import { getSpellGrantingItem } from './spellGrantingItems';
import { CATEGORY_SPELL_ITEMS, ITEM_SPELL_CATEGORIES, type ItemSpellCategoryName } from './itemSpells';
import { rankAndFrequencyProblems } from './itemSpells/activationText';
import type { CastSpellDef } from './itemSpells/define';
import { getSpellBySlug } from '../utils/spellSlug';

const CATEGORY_NAMES = Object.keys(ITEM_SPELL_CATEGORIES) as ItemSpellCategoryName[];
const pendingFile = (category: ItemSpellCategoryName) => `src/data/itemSpells/pending/${category}.json`;

const SPELL_REF = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\](?:\{([^}]*)\})?/g;

interface Item { id: string; name: string; traits: string[]; text: string; kind: 'weapon' | 'armor' | 'gear' }
type Raw = { id: string; name: string; traits: string[]; rawDescription?: string };

function items(): Item[] {
    const lists: Array<[Item['kind'], Raw[]]> = [['gear', getGear() as Raw[]], ['weapon', getWeapons() as Raw[]], ['armor', [...getArmor(), ...getShields()] as Raw[]]];
    const byId = new Map(lists.flatMap(([kind, list]) => list.map(i => [i.id, { kind, item: i }] as const)));
    return [...byId.values()]
        .filter(({ item }) => !item.traits.some(t => t === 'staff' || t === 'wand' || t === 'scroll'))
        // le spese di fabbricazione nominano gli incantesimi che servono, non quelli che l'oggetto lancia
        .map(({ kind, item }) => ({ kind, id: item.id, name: item.name, traits: item.traits, text: (item.rawDescription ?? '').replace(/<strong>Craft Requirements<\/strong>[\s\S]*?(<\/p>|$)/g, '') }));
}

/** La categoria di un oggetto: la prima che gli si applica, in quest'ordine */
function categoryOf(item: Item): ItemSpellCategoryName {
    const has = (trait: string) => item.traits.includes(trait);
    if (has('catalyst')) return 'catalysts';
    if (has('talisman')) return 'talismans';
    if (has('artifact')) return 'artifacts';
    if (has('consumable')) return 'consumables';
    if (has('invested')) return 'invested';
    return item.kind === 'weapon' ? 'weapons' : item.kind === 'armor' ? 'defenses' : 'held';
}

/** Il collegamento diventa `{{nome}}`: l'etichetta se è un incantesimo, altrimenti il nome del collegamento (le Pietre di Bonmuan scrivono «Dimension Door» su Translocate) */
const markSpell = (_m: string, name: string, label?: string): string => `{{${label && getSpellBySlug(spellName(label)) ? label : name}}}`;

/** Le frasi con il collegamento a un incantesimo, scritto `{{nome}}` */
const linkedSentences = (text: string): string[] => text
    .split(/(?<=[.!?])\s+(?=[A-Z<])|<\/p>|<hr \/>|<\/li>|<br \/>/)
    .filter(sentence => sentence.includes('spells-srd.Item.'))
    .map(sentence => sentence.replace(SPELL_REF, markSpell).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

/** Una frase con «cast» e il collegamento a un incantesimo */
const namesACast = (text: string): boolean => linkedSentences(text).some(s => /\b(casts?|casting)\b/i.test(s.replace(/\{\{[^}]*\}\}/g, 'SPELL')));

/**
 * Le formule che danno un incantesimo senza dire «cast»: «replicating the effects of a X spell», «you gain the benefits of X and Y»,
 * «affected by X», «subject to a X», «detonates as a X», «as if by X» (non «such as X»)
 */
const NAMED = String.raw`(?:an? |the )?(?:\d+(?:st|nd|rd|th)[- ](?:rank|level) )?\{\{[^}]+\}\}(?: \([^)]*\))?`;
const EFFECT_FORMULA = new RegExp(String.raw`(?:\b(?:effects?|benefits?) of |\b(?:affected|targeted) by |\bsubject to |(?<!such )\bas (?:if by |though by |per )?)${NAMED}(?:,? (?:and|or) ${NAMED})*`, 'gi');
const effectNames = (text: string): string[] => linkedSentences(text)
    .flatMap(s => [...s.matchAll(EFFECT_FORMULA)].flatMap(m => [...m[0].matchAll(/\{\{([^}]+)\}\}/g)].map(name => name[1])));

/** Gli incantesimi che il testo fa lanciare all'oggetto o a chi lo attiva: «You cast X», «it casts a 4th-rank X» */
function directCasts(text: string): string[] {
    const marked = text.replace(SPELL_REF, markSpell).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const verb = /(?:\bYou cast|\bYou can cast|\b(?:The [\w' -]{1,40}|It|it) casts)\s+(?:an? |the )?(?:(?:heightened )?\d+(?:st|nd|rd|th)[- ](?:rank|level) )?\{\{([^}]+)\}\}/g;
    return [...marked.matchAll(verb)].map(m => m[1]);
}
const spellName = (label: string) => label.replace(/\s*\([^)]*\)\s*$/, '');

const casting = () => items().filter(i => namesACast(i.text));
/** Quelli che danno un incantesimo solo con una formula: stanno in un elenco a parte */
const effecting = () => items().filter(i => !namesACast(i.text) && effectNames(i.text).length > 0);
const spellOf = (id: string) => {
    const spell = getSpellById(id);
    return spell && { name: spell.name, rank: spell.rank, cantrip: spell.traits.includes('cantrip') };
};
/**
 * I due elenchi. `ceiling`: il tetto di tutte le categorie insieme.
 * - cast: il testo fa lanciare un incantesimo; da registrare nei lotti;
 * - effect: non dice «cast», dà l'effetto di un incantesimo (pozioni, talismani, attivazioni); da registrare o escludere nei lotti, oggetto per oggetto.
 */
const LISTS = [
    { key: 'cast', found: casting, ceiling: 407 },
    { key: 'effect', found: effecting, ceiling: 176 },
] as const;
type ListKey = typeof LISTS[number]['key'];

/** Né registrati né esclusi */
const open = (category: ItemSpellCategoryName, key: ListKey): string[] => LISTS.find(l => l.key === key)!.found()
    .filter(i => categoryOf(i) === category && !getSpellGrantingItem(i.id) && !(i.name in ITEM_SPELL_CATEGORIES[category].excluded))
    .map(i => i.name).sort();

interface Pending { max: number; items: string[] }
type PendingFile = Partial<Record<ListKey, Pending>>;
const readFile = (category: ItemSpellCategoryName): PendingFile => (existsSync(pendingFile(category))
    ? JSON.parse(readFileSync(pendingFile(category), 'utf8')) as PendingFile
    : {});
const readPending = (category: ItemSpellCategoryName, key: ListKey): Pending => readFile(category)[key] ?? { max: 0, items: [] };

if (process.env.ITEM_SPELLS_PENDING_WRITE) {
    for (const category of CATEGORY_NAMES) {
        const written = readFile(category);
        const next: PendingFile = {};
        for (const { key } of LISTS) {
            const names = open(category, key);
            const max = written[key] ? Math.min(written[key]!.max, names.length) : names.length;
            if (max > 0 || written[key]) next[key] = { max, items: names };
        }
        if (Object.keys(next).length) writeFileSync(pendingFile(category), `${JSON.stringify(next, null, 4)}\n`);
    }
}

describe('censimento degli oggetti che lanciano incantesimi', () => {
    it('il censimento vede ancora il catalogo', () => {
        // 645 ai dati 8.6.1: meno vuol dire che ha smesso di vedere qualcosa
        expect(casting().length).toBeGreaterThanOrEqual(645);
        // 180 che danno solo l'effetto (4 già registrati)
        expect(effecting().length).toBeGreaterThanOrEqual(180);
        // le formule viste: quella che mancava (Vischio Primordiale) e le simili; «such as» non è una concessione
        const link = (name: string) => `@UUID[Compendium.pf2e.spells-srd.Item.${name}]`;
        expect([
            `replicating the effects of a ${link('Field of Life')} spell.`,
            `You gain the benefits of a 5th-rank ${link('Veil of Privacy')}.`,
            `it detonates as a ${link('Fireball')} where it lands.`,
            `You're affected by an ${link('Augury')} spell.`,
            `You gain the benefits of ${link('Gentle Landing')} and a 2nd-rank ${link('Invisibility')} spell.`,
        ].flatMap(effectNames)).toEqual(['Field of Life', 'Veil of Privacy', 'Fireball', 'Augury', 'Gentle Landing', 'Invisibility']);
        expect(effectNames(`a common cantrip (such as ${link('Light')}).`)).toEqual([]);
    });

    it('ogni oggetto che lancia è registrato, escluso con il motivo o nell\'elenco da fare della sua categoria', () => {
        const missing = LISTS.flatMap(({ key }) => CATEGORY_NAMES.flatMap(category => {
            const pending = new Set(readPending(category, key).items);
            return open(category, key).filter(name => !pending.has(name)).map(name => `${category} (${key}): ${name}`);
        }));
        expect(missing).toEqual([]);
    });

    it.each(LISTS)('gli elenchi da fare «$key» sono chiusi e possono solo calare', ({ key, ceiling }) => {
        const problems = CATEGORY_NAMES.flatMap(category => {
            const { max, items: names } = readPending(category, key);
            const still = new Set(open(category, key));
            return [
                // registrato, escluso, sparito o nella categoria sbagliata: va tolto
                ...names.filter(name => !still.has(name)).map(name => `${category}: ${name} non è più da fare`),
                ...(names.length === max ? [] : [`${category}: ${names.length} voci, max ${max}`]),
            ];
        });
        expect(problems).toEqual([]);
        // il tetto di tutti insieme, fuori dai file che i lotti riscrivono (un elenco cancellato e rigenerato avrebbe un `max` nuovo)
        expect(CATEGORY_NAMES.reduce((sum, category) => sum + readPending(category, key).max, 0)).toBeLessThanOrEqual(ceiling);
    });

    // Il tratto Mindless in italiano è «Privo di mente» (docs/GLOSSARIO-IT.md)
    it('nessuna nota di un oggetto scrive «senza mente»', () => {
        const notes = Object.values(ITEM_SPELL_CATEGORIES).flatMap(category => category.items.map(i => `${i.name}: ${i.noteIt}`));
        expect(notes.length).toBeGreaterThan(0);
        expect(notes.filter(note => /senza mente/i.test(note))).toEqual([]);
    });

    it('esclusioni e registrazioni per categoria stanno nel file giusto', () => {
        const byName = new Map([...casting(), ...effecting()].map(i => [i.name, i]));
        const byId = new Map(items().map(i => [i.id, i]));
        const problems = CATEGORY_NAMES.flatMap(category => {
            const { excluded, otherCasts, items: registered } = ITEM_SPELL_CATEGORIES[category];
            return [
                ...[...Object.keys(excluded), ...Object.keys(otherCasts)].filter(name => !byName.has(name) || categoryOf(byName.get(name)!) !== category).map(name => `${category}: ${name}`),
                ...registered.filter(r => byId.get(r.id)?.name !== r.name || categoryOf(byId.get(r.id)!) !== category).map(r => `${category}: ${r.name} (${r.id})`),
            ];
        });
        expect(problems).toEqual([]);
    });

    it('rango e frequenza delle voci per categoria sono quelli della description', () => {
        const texts = new Map(items().map(i => [i.id, i.text]));
        const problems = Object.values(ITEM_SPELL_CATEGORIES).flatMap(category => rankAndFrequencyProblems(category, item => texts.get(item.id) ?? '', spellOf));
        expect(problems).toEqual([]);
    });

    it('rango, frequenza e usi degli oggetti registrati a mano sono quelli della description', () => {
        const registered = items().flatMap(item => {
            const def = getSpellGrantingItem(item.id);
            // i cuori incantati si leggono dalla description; con più scelte che prestano incantesimi il testo non dice quale è quale;
            // le voci dei file per categoria hanno il loro controllo, con le loro liste (checkedByHand)
            if (!def || item.traits.includes('spellheart') || (def.choices.length > 1 && !def.listOnly) || CATEGORY_SPELL_ITEMS[item.id]) return [];
            const [choice] = def.choices;
            const casts = [choice.spellId, ...(choice.extraSpellIds ?? [])].flatMap(spellId => (spellId ? [{
                spellId,
                rank: choice.spellRanks?.[spellId] ?? choice.spellRank ?? 0,
                frequency: choice.spellUses?.[spellId]?.frequency ?? def.frequency,
                uses: choice.spellUses?.[spellId]?.uses,
                usesWith: choice.spellUses?.[spellId]?.usesWith,
            }] : []));
            return casts.length ? [{ id: item.id, name: item.name, casts: casts as [CastSpellDef, ...CastSpellDef[]], consumed: def.consumed, note: '', noteIt: '' }] : [];
        });
        // 83 righe lette oggi: meno vuol dire che il controllo ha smesso di vedere i registri
        expect(registered.reduce((n, r) => n + r.casts.length, 0)).toBeGreaterThanOrEqual(80);
        const texts = new Map(items().map(i => [i.id, i.text]));
        const checkedByHand = {
            'Luck Blade (Wishing) → Wish': 'La frequenza giornaliera è del nuovo tiro. La lama contiene un solo Desiderio da ricaricare.',
            'Orb of Dragonkind → Darkness': 'Il grado 10 è indicato per tutti i globi prima della lista dei colori.',
        };
        const problems = rankAndFrequencyProblems({ items: registered, checkedByHand }, item => texts.get(item.id) ?? '', spellOf)
            // qui il rango non scritto vale il minimo senza lista: la lista chiusa è dei file per categoria
            .filter(p => !p.endsWith('va in noRankInText'));
        expect(problems).toEqual([]);
    });

    it('un oggetto registrato ha tutti gli incantesimi che il testo gli fa lanciare', () => {
        const otherCasts = Object.assign({}, ...Object.values(ITEM_SPELL_CATEGORIES).map(c => c.otherCasts)) as Record<string, string>;
        const notRows = CATEGORY_NAMES.flatMap(category => Object.keys(ITEM_SPELL_CATEGORIES[category].notRows ?? {}).map(pair => ({ category, pair })));
        const categories = new Map(items().map(i => [i.name, categoryOf(i)]));
        // la coppia sta nel file della categoria del suo oggetto
        expect(notRows.filter(({ category, pair }) => categories.get(pair.split(' → ')[0]) !== category)).toEqual([]);
        const missing = items().flatMap(item => {
            const def = getSpellGrantingItem(item.id);
            if (!def || otherCasts[item.name]) return [];
            const ids = new Set(def.choices.flatMap(c => [c.spellId, ...(c.extraSpellIds ?? [])]));
            return [...directCasts(item.text), ...effectNames(item.text)].map(spellName).flatMap(name => {
                const spell = getSpellBySlug(name);
                // un nome che non si risolve non passa in silenzio
                if (!spell) return [`${item.name} → ${name} (incantesimo non trovato)`];
                return ids.has(spell.id) ? [] : [`${item.name} → ${spell.name}`];
            });
        });
        // chiuso nei due sensi: una coppia scusata che la guardia non trova più va tolta
        expect([...new Set(missing)].sort()).toEqual(notRows.map(({ pair }) => pair).sort());
    });
});
