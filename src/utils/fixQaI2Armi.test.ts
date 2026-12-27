/**
 * Fix QA giro I-2 (armi): (1) la riga «usato» del Turbine Balzante, (2) un solo nome per atomo (riga e condizioni «solo se» / «non:»), (3) il dado di stato mostra il tipo nel dettaglio del tiro.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { formatRollAtom } from './rollAtomLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { rollOptionToggleName } from './rollOptionToggleName';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { getEquippedStrikeItems } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'it' ? italian : en) as Record<string, string>)[k] ?? k;
const atomText = (atom: string, language: 'en' | 'it') => formatRollAtom(atom, { t: dict(language), language, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, language, dict(language)) });
const equip = (name: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
    equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
} as Character);
const rows = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).map(g => g.toggle);

describe('Chimera Flail: la riga «Turbine Balzante usato» c\'e\' e si spegne', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('dopo il Colpo con Turbine Balzante acceso la riga «usato» compare (accesa) e si puo\' spegnere', () => {
        const c = recalculateCharacter(setSituationToggle(equip('Chimera Flail'), 'chimera-flail:pouncing-whirl', true));
        const w = (getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist') as unknown as { weaponData: Parameters<typeof spendSingleUseStrikeToggles>[1] }).weaponData;
        const spent = spendSingleUseStrikeToggles(c, w)!;
        expect(rows(spent)).toContain('chimera-flail:pouncing-whirl-used');
        expect(rows(equip('Chimera Flail'))).toContain('chimera-flail:pouncing-whirl-used');
        const off = recalculateCharacter(setSituationToggle(spent, 'chimera-flail:pouncing-whirl-used', false));
        expect(rows(off)).toContain('chimera-flail:pouncing-whirl-used');
    });
});

describe('Un solo nome per atomo: la condizione «solo se» / «non:» dice quello che dice la riga', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    // atomo → parte dell'attivazione nel nome della riga («oggetto – attivazione»)
    const ATOMS = ['drink-life', 'chop-down', 'chimera-flail:pouncing-whirl', 'chimera-flail:pouncing-whirl-used', 'chimera-flail:stride-half', 'chimera-flail:charging-horns', 'chimera-flail:charging-horns-used',
        'chimera-flail:bursting-breath-used', 'alkenstar-criminal', 'lit-fire-poi', 'grow-icicles', 'reactive-snap', 'mageslayer', 'target:oathbow', 'retribution-axe', 'stoke-flames', 'electrify',
        'hunters-bow-extra-dice', 'used-elemental-form', 'tear-teeth', 'bored-weapon', 'insulted-weapon', 'solar-flame', 'bolt-of-war'];
    it.each(ATOMS)('%s: la condizione in italiano e\' il nome dell\'attivazione della riga', (atom) => {
        const rowName = rollOptionToggleName(atom, 'it')!;
        const activation = rowName.split(' – ').pop()!;
        expect(atomText(atom, 'it'), `${atom}: riga «${rowName}»`).toBe(activation);
    });
});

describe('Le description italiane delle armi dicono i nomi approvati delle attivazioni (stessi della riga e delle condizioni)', () => {
    const readDescriptions = (): Record<string, string> => {
        const out: Record<string, string> = {};
        for (const f of ['equipment', 'equipment-combat']) Object.assign(out, (JSON.parse(readFileSync(`src/data/i18n/${f}.it.json`, 'utf8')) as { descriptions: Record<string, string> }).descriptions);
        return out;
    };
    const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    // arma → i nomi delle attivazioni che la sua description deve dire (parte «attivazione» della riga, senza «usato/usate»)
    const EXPECTED: Array<[string, string[]]> = [
        ['Blood-Drinker Blade', ['Bere la Vita']], ['Blood-Drinker Blade (Greater)', ['Bere la Vita']],
        ['Carver-cutter', ['Abbattere']], ['Carver-cutter (Greater)', ['Abbattere']], ['Carver-cutter (Major)', ['Abbattere']], ['Carver-cutter (True)', ['Abbattere']],
        ['Chimera Flail', ['Soffio Esplosivo', 'Turbine Balzante', 'Corna all\'Assalto']],
        ['Glacier Hammer', ['Far Crescere Ghiaccioli']], ['Hydra Head Club', ['Morso Reattivo']], ['Iris of the Sky', ['Ardere il Cielo']], ['Jistkan War Crossbow', ['Dardo di Guerra']],
        ['Smoking Sword', ['Attizzare le Fiamme']], ['Storm Hammer', ['Elettrizzare']], ['Blood Red Bludgeon', ['Strappare i Denti']], ['Blood Red Bludgeon (Greater)', ['Strappare i Denti']],
    ];
    const OLD_NAMES = ['Piroetta all\'Assalto', 'Corna all\'Attacco', 'Bevi Vita', 'Scatto Reattivo', 'Elettrificare', 'beve-sangue', 'Beve-Sangue'];
    it.each(EXPECTED)('%s: la description dice i nomi approvati e nessun nome vecchio', (name, names) => {
        const w = getWeapons().find(x => x.name === name)!;
        const text = plain(readDescriptions()[w.id] ?? '');
        expect(text.length, `${name}: nessuna description italiana`).toBeGreaterThan(0);
        for (const n of names) expect(text, `${name}: «${n}»`).toContain(n);
        for (const old of OLD_NAMES) expect(text, `${name}: nome vecchio «${old}»`).not.toContain(old);
    });
});

describe('Dado di stato: il dettaglio del tiro mostra il tipo («+1d4 fuoco»)', () => {
    it.each([['Fire Poi', 'lit-fire-poi', 'fire'], ['Glacier Hammer', 'grow-icicles', 'cold']])('%s: il pezzo del danno extra porta il tipo (%s)', (name, atom, type) => {
        const c = recalculateCharacter(setSituationToggle(equip(name), atom, true));
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
        const extra = (item as unknown as { ruleExtraDamage?: Array<{ amount: string; damageType: string }> }).ruleExtraDamage ?? [];
        expect(extra.some(e => e.damageType === type), JSON.stringify(extra)).toBe(true);
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        void wd;
    });
});
