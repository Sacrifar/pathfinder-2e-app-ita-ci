/**
 * Lotto 4 dei nomi ufficiali (docs/report/nomi-lotto4.md): i nomi italiani di prima degli incantesimi.
 * - Le parole sole («Guarigione», «Danno», «Volo»…) nei testi sono anche parole comuni, quindi la guardia di `glossario-vietati.json` non le
 *   può vietare: qui si guarda il corsivo, che nei testi del gioco cita un incantesimo.
 * - Una scheda salvata prima del cambio tiene gli id degli incantesimi, mai il nome: si apre e si stampa con i nomi di oggi.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../types';
import { getSpellPrintData } from '../utils/printSpells';
import { buildSpellPageLines } from '../utils/printSpellPage';
import { DEFAULT_SPELL_BROWSER_FILTERS, getOfferedSpells, type SpellBrowserQuery } from '../utils/spellOffers';
import { getClassIdByName } from './classMetadata';
import { loadContentTranslations } from './i18n';
import { getSpells } from './pf2e-loader';
import { getContentNameIt } from './translations';

/** Nome inglese → nome italiano di prima, per i nomi di una parola che oggi non sono di nessun altro incantesimo. */
const FORMER_SINGLE_WORDS: Readonly<Record<string, string>> = {
    Bane: 'Flagello', Desiccate: 'Disseccare', Bless: 'Benedire', Execute: 'Giustiziare', Harm: 'Danno', Daze: 'Stordimento', Mislead: 'Ingannare',
    Heal: 'Guarigione', Pinpoint: 'Puntare', Sending: 'Trasmissione', Slow: 'Rallentare', Downpour: 'Acquazzone', Overstuff: 'Strabordare',
    Augury: 'Auspicio', Foresight: 'Preveggenza', Shrink: 'Rimpicciolire', Revival: 'Rianimazione', Remake: 'Rifare', Regenerate: 'Rigenerare',
    Mending: 'Riparazione', Jump: 'Salto', Knock: 'Scasso', Scrying: 'Scrutamento', Slither: 'Strisciare', Blur: 'Offuscamento',
    Metamorphosis: 'Metamorfosi', Translocate: 'Trasferire', Grease: 'Untuosità', Fly: 'Volo', Charm: 'Ammaliamento', Ignition: 'Accensione',
    Disintegrate: 'Disintegrare', Enthrall: 'Soggiogare', Figment: 'Parvenza', Status: 'Stato', Hidebound: 'Ostinazione', Blight: 'Corruzione',
    Geas: 'Geas', Resurrect: 'Resurrezione',
};
const FORMER = new Set(Object.values(FORMER_SINGLE_WORDS).map(name => name.toLowerCase()));

beforeAll(async () => { await loadContentTranslations(); });

/** I corsivi di un testo che sono il nome di prima di un incantesimo. */
const formerItalics = (text: string): string[] =>
    [...text.matchAll(/<(em|i)>([^<]{2,40})<\/\1>/g)].map(m => m[2].trim()).filter(name => FORMER.has(name.toLowerCase()));

const textFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return ['pf2e', 'generated', 'module'].includes(entry.name) ? [] : textFiles(path);
    return /\.it\.json$|\.ts$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
});

describe('nomi di una parola di prima del lotto 4', () => {
    it('nessuno è ancora il nome di un incantesimo', () => {
        const current = new Set(getSpells().map(spell => (spell.nameIt ?? spell.name).toLowerCase()));
        for (const [english, former] of Object.entries(FORMER_SINGLE_WORDS)) {
            expect(getContentNameIt('spell', english), english).not.toBe(former);
            expect(current.has(former.toLowerCase()), `«${former}» (${english}) è ancora il nome di un incantesimo`).toBe(false);
        }
    });

    it('nessun corsivo dei testi li cita ancora', () => {
        expect(formerItalics('Lanci <em>Guarigione</em>, <i>volo</i> o <em>Guarire</em>; una <em>Pozione di Guarigione</em>')).toEqual(['Guarigione', 'volo']);
        const found = textFiles(join(process.cwd(), 'src', 'data')).flatMap(file => formerItalics(readFileSync(file, 'utf8')).map(name => `${file}: ${name}`));
        expect(found).toEqual([]);
    });
});

describe('schede salvate prima del lotto 4', () => {
    const idOf = (name: string): string => getSpells().find(spell => spell.name === name)!.id;
    /** Come la scheda la salva: id (o slug, nelle schede vecchie) in slot, repertorio, focalizzati, innati, bacchetta e pergamena. */
    const saved = (): Character => migrateCharacter({
        name: 'Salvata prima', classId: getClassIdByName('Cleric'), level: 5,
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
        spellcasting: {
            tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 2, used: 0 } }, knownSpells: [idOf('Heal'), idOf('Bane'), idOf('Status')],
            preparedSlots: { 1: [{ spellId: idOf('Heal') }, { spellId: 'bless' }, { spellId: idOf('Harm') }], 2: [{ spellId: idOf('Status') }, { spellId: idOf('Dispel Magic') }] },
            focusPool: { current: 1, max: 1 }, focusSpells: [idOf('Downpour')],
            innateSpells: [{ spellId: idOf('Figment'), uses: 1, maxUses: 1, source: 'Heritage: Fey-Touched', sourceType: 'heritage' }],
        },
        equipment: [
            { id: 'RjuupS9xyXDLgyIr', instanceId: 'w-1', name: 'Scroll of 1st-rank Spell', bulk: 0.1, quantity: 1, scroll: { spellId: idOf('Force Barrage') } },
        ],
        // la voce preimpostata di «+Bonus» salva il nome nella lingua di quel giorno: resta com'era scritta, il bonus vale
        buffs: [{ id: 'b1', name: 'Benedire', bonus: 1, type: 'status', selector: 'attack', duration: 10 }],
    } as unknown as Character);

    it('ogni incantesimo si ritrova e porta il nome di oggi, in ogni posto della scheda', () => {
        const character = saved();
        const names = buildSpellPageLines(getSpellPrintData(character), 'it', character.level).flatMap(line => (line.kind === 'spell' && line.name ? [line.name] : []));
        for (const english of ['Heal', 'Bless', 'Harm', 'Status', 'Dispel Magic', 'Downpour', 'Figment', 'Force Barrage']) {
            expect(names, english).toContain(getContentNameIt('spell', english));
        }
        expect(names).toEqual(expect.arrayContaining(['Guarire', 'Benedizione', 'Ferire', 'Status', 'Dissolvi Magie', 'Nubifragio', 'Figmento', 'Raffica di Forza']));
        expect(names.filter(name => FORMER.has(name.toLowerCase()))).toEqual([]);
    });

    it('la ricerca dell\'elenco trova l\'incantesimo col nome italiano di oggi e con quello inglese', () => {
        const query = {
            character: saved(), activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null,
            browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false,
        } as unknown as SpellBrowserQuery;
        const found = (searchQuery: string): string[] =>
            getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, traditionFilter: 'all', searchQuery }).map(spell => spell.name);
        for (const [search, english] of [['guarire', 'Heal'], ['dissolvi magie', 'Dispel Magic'], ['charme', 'Charm'], ['lingua primeva', 'Truespeech'], ['dispel magic', 'Dispel Magic']]) {
            expect(found(search), search).toContain(english);
        }
    });

    it('esportata e reimportata non cambia, e la voce «Benedire» salvata nei bonus resta', () => {
        const character = saved();
        const again = migrateCharacter(JSON.parse(JSON.stringify(character)) as Character);
        expect(again.spellcasting?.preparedSlots).toEqual(character.spellcasting?.preparedSlots);
        expect(again.buffs?.[0]).toMatchObject({ name: 'Benedire', bonus: 1, selector: 'attack' });
    });
});
