// Guardia: una fonte di incantesimi innati con una condizione di lancio scritta nella description deve avere una voce in
// innateSpellConditions.ts (o un `conditionKey` sul suo grant), oppure un motivo scritto qui sotto per non averla.
import { beforeAll, describe, expect, it } from 'vitest';
import { getBackgrounds, getFeatById, getHeritages, getSpellById } from './pf2e-loader';
import { getInnateSpellSources, getInnateSpellsFromSource, type InnateSpellSource } from './innateSpellSources';
import { INNATE_CONDITIONS } from './innateSpellConditions';
import { getEffectById, getEffectByName } from './effectLibrary';
import { en as enStrings } from '../i18n/en';
import { it as itStrings } from '../i18n/it';

/** Le frasi che limitano un lancio. Allargarla quando una condizione nuova le sfugge */
const RESTRICTION = new RegExp([
    '\\bonly (target )?(on )?yourself\\b', '\\btarget(ing)? (only )?yourself\\b', '\\byourself only\\b', '\\bon yourself\\b',
    '\\b(can|must) only (target|cast|summon|choose|evoke)\\b', '\\bcan target only\\b', '\\bonly (on|upon|while|to|when|if|within|in|during|after|against|into) ',
    '\\bbut only\\b', '\\bonly (the|a|an|one|affects?|travel|allows|used?)\\b', '\\bchoose only\\b', '\\b\\w+( form)? only\\)', '\\(animals only\\)',
    '\\bwhile (you(\'re| are)? )?(in|within|wearing|holding|you possess)\\b', '\\bas long as you possess\\b',
    '\\bmust be (adjacent|an? \\w+ elemental)', '\\bsummoned must be\\b', '\\byou must (be |take|transform)', '\\bcan\'t (be )?cast\\b', '\\bRequirements? ',
].join('|'), 'i');

/** Frasi trovate dal filtro che non sono una condizione del lancio */
const NOT_A_CONDITION: Record<string, string> = {
    'X1YhwDic2ugT9RuQ': 'Harrow-Chosen: il limite segue solo il potenziamento con la carta e l’allineamento, lasciato nella descrizione. Il trucchetto normale è a volontà.',
    'XuL3g2ExgadFtWbb': 'Bone Investiture: «on yourself», ma Forma di Dinosauro ha solo il lanciatore',
    'Ce5xvrkgh9eyOJLL': 'Transcend the Azimuth: «on yourself», ma Forma Cosmica ha solo il lanciatore',
    'kC92uxCvrxDkrCpO': 'Borrow Memories: è come si Sostiene, non quando si lancia',
    'm64PtRsaiOkylVVk': 'Cunning Tinker: permette di bersagliare sé stessi, non lo impone',
    'yqIorA6QGWmbKoOz': 'Dominating Gaze: immunità di chi riesce; il limite è già l’uso giornaliero',
    'abHpI2VizkrmUJwG': 'Call the Mob!: testo narrativo («only one thing worse than a gremlin»)',
    'EG0zqAipDIMGBAKz': 'Homing Drake: il limite è sulla casa designata, non sul trucchetto',
    'b5j3boj1iEcXSB9f': 'Reimagine: come ricevere il beneficio, non un divieto',
    'dj0aOPPcDOqmptpX': 'Storyteller’s Mask: riguarda Ricordare Conoscenze dopo l’incantesimo',
    'lIpfj1JeFFS7Zn6D': 'Vigilant Benediction: requisiti della divinità alla scelta del talento',
};

const plain = (html: string) => html
    .replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\](\{([^}]*)\})?/g, (_m, name, _b, label) => label || name)
    .replace(/<\/(p|li|h\d)>|<hr ?\/?>|<br ?\/?>/g, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

describe('innati: condizioni di lancio', () => {
    let sources: Record<string, InnateSpellSource>;
    let texts: Map<string, string>;

    beforeAll(() => {
        sources = getInnateSpellSources();
        const others = [...getHeritages(), ...getBackgrounds()] as { id: string; rawId?: string; rawDescription?: string; description?: string }[];
        texts = new Map(Object.keys(sources).map(key => {
            const other = others.find(o => o.id === key || o.rawId === key);
            const feat = getFeatById(key);
            return [key, plain(feat?.rawDescription ?? other?.rawDescription ?? other?.description ?? '')];
        }));
    });

    const restricted = (key: string) => texts.get(key)!.split(/(?<=[.!?])\s+/).filter(s => RESTRICTION.test(s));
    /** Gli incantesimi che la fonte può dare: fissi, per tradizione, per variante o per scelta */
    const grantsOf = (source: InnateSpellSource) => [
        ...(Array.isArray(source.spells) ? source.spells : []),
        ...(source.fixedSpells ?? []),
        ...Object.values(source.spellsByTradition ?? {}).flat(),
        ...(source.variants ?? []).flatMap(v => v.grants),
    ];

    it('le fonti si leggono quasi tutte (altrimenti la guardia non guarda niente)', () => {
        const unread = Object.keys(sources).filter(key => !texts.get(key));
        expect(unread.length, unread.map(k => sources[k].name).join(', ')).toBeLessThan(10);
    });

    it('ogni fonte con una restrizione nel testo ha la condizione, o un motivo per non averla', () => {
        const missing = Object.keys(sources)
            .filter(key => !INNATE_CONDITIONS[key] && !NOT_A_CONDITION[key] && !grantsOf(sources[key]).some(g => g.conditionKey) && restricted(key).length > 0)
            .map(key => `${sources[key].name} (${key}): ${restricted(key)[0]}`);
        expect(missing).toEqual([]);
    });

    it('nessun motivo di esclusione è rimasto senza la sua frase', () => {
        expect(Object.keys(NOT_A_CONDITION).filter(key => !sources[key] || restricted(key).length === 0 || INNATE_CONDITIONS[key])).toEqual([]);
    });

    it('ogni voce è di una fonte del registro, con le sue chiavi tradotte', () => {
        const wrong = Object.entries(INNATE_CONDITIONS).flatMap(([key, conditions]) => [
            ...(sources[key]?.id === key ? [] : [`${key}: non è una fonte`]),
            ...conditions.flatMap(c => [enStrings, itStrings].filter(d => !(d as Record<string, string>)[`spells.innate.condition.${c.key}`]).map(() => `${key}: manca ${c.key}`)),
        ]);
        expect(wrong).toEqual([]);
    });

    // Il tratto Mindless in italiano è «Privo di mente» (docs/GLOSSARIO-IT.md)
    it('la condizione sui non morti usa il termine del glossario', () => {
        expect(itStrings['spells.innate.condition.mindlessUndead']).toBe('solo su non morti privi di intelletto');
    });

    // Un effetto assente dalla libreria non si può accendere: il «Lancia» resterebbe sempre libero
    it('ogni effetto richiesto da una voce è nella libreria degli effetti', () => {
        const ids = Object.values(INNATE_CONDITIONS).flat().flatMap(c => c.effectId ?? []);
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.filter(id => !getEffectById(id))).toEqual([]);
    });

    it('gli incantesimi nominati da una voce sono tra quelli che la fonte dà', () => {
        const wrong = Object.entries(INNATE_CONDITIONS).flatMap(([key, conditions]) => {
            const source = sources[key];
            const given = grantsOf(source).map(g => getSpellById(g.spellId)?.name);
            if (!given.length) return []; // scelta libera del giocatore (Dream Magic): il nome si controlla nelle righe
            return conditions.flatMap(c => (c.spells ?? []).filter(name => !given.includes(name)).map(name => `${source.name}: ${name} (dà ${[...new Set(given)].join(', ')})`));
        });
        expect(wrong).toEqual([]);
    });

    // Fey Cantrips: «You gain Figment and Light… kirakor sprite: Detect Magic… draxie sprite: Prestidigitation»
    it('i trucchetti degli sprite sono quelli del testo, col Figment al posto di Suono Fantasma', () => {
        const names = (id: string, type: 'feat' | 'heritage', heritageId?: string) => getInnateSpellsFromSource(id, type, undefined, { level: 5, heritageId }).map(r => getSpellById(r.spellId)!.name);
        expect(names('gozOYxLVx7PQvOSj', 'feat')).toEqual(['Light', 'Figment']);
        expect(names('gozOYxLVx7PQvOSj', 'feat', 'gfXSF1TafBAmZo2u')).toEqual(['Light', 'Figment', 'Detect Magic']);
        expect(names('gozOYxLVx7PQvOSj', 'feat', 'zcO93E8gAW1tDYKk')).toEqual(['Light', 'Figment', 'Prestidigitation']);
        expect(names('gfXSF1TafBAmZo2u', 'heritage')).toEqual(['Figment']);
    });

    it('le diciassette fonti del lotto hanno la condizione sulla riga', () => {
        const ids = ['RJUOhUSxkNuZabQi', 'XmvIQ4iJ2euOgLYb', 'u94fcPT5Oukqzql5', 'XeFMWjJkZy2O7lou', 'xSOpBaHbrjiaQsME', 'ttWl0hOh9cdk7Zko', 'TH4mB4nyHqmBAOnR',
            'qGJ9vZbDpYPdD1UR', 'ABx8keV4c43gEmeN', 'opeP0JF9WGmNG0pb', 'fhwO3N3VoZ0ZpfjU', 'sSdlbJYQQD2TwIIb', 'f8gIyes8j3A5GEzy', 'l80R1OduACbaeKtR', 'D6bncWAOvFYX7hCE'];
        expect(ids.filter(id => !getInnateSpellsFromSource(id, 'feat', undefined, { level: 20 }).some(r => r.conditionKey))).toEqual([]);
        // Dream Magic (scelta) e Unfettered Growth (variante) passano da strade diverse
        const sleep = getInnateSpellsFromSource('lH8FwUM9bX9rpVsa', 'feat', 'o4lRVTwSxnOOn5vl', { level: 20 });
        const growth = getInnateSpellsFromSource('CFNjlHpVUit4ygaf', 'feat', undefined, { level: 20, choiceMap: { innateVariant: 'rank4' } });
        // La trance è un effetto di libreria: la riga aspetta quello, non una spunta sua
        expect([...sleep, ...growth].map(r => [getSpellById(r.spellId)!.name, r.conditionKey, r.requiresEffectId, !!r.stateToggle])).toEqual([
            ['Sleep', 'spells.innate.condition.daydreamTrance', getEffectByName('Daydream Trance')!.id, false],
            ['Enlarge', 'spells.innate.condition.selfOnly', undefined, false],
        ]);
    });
});
