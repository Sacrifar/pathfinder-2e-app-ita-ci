import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects } from './situationalEffects';
import { getAvailableDynamoConfigs, setDynamoConfig } from './dinamoModular';
import { loadContentTranslations } from '../data/i18n';
import { chosenFeats } from './__fixtures__/chosenFeats';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

/**
 * Modular Dynamo (Sterling Dynamo, 4°; Guns & Gears): «Your dynamo attack gains the modular trait, as well as one of the following configurations of your
 * choice: power driver (1d6 bludgeoning; shove), percussive striker (1d4 bludgeoning; agile, finesse), rotating sickle (1d6 slashing; trip), or entangling
 * barbs (1d6 piercing; grapple). If you have a manually controlled dynamo, these damage dice increase by 1 size, as usual, and you can also choose the
 * extendable baton (1d4 bludgeoning; finesse, reach), which has the damage increase already factored in. When you use an Interact action to switch
 * configurations using the modular trait, you switch between the initial configuration … and the new configuration you chose with Modular Dynamo.
 * Special: you can select this feat multiple times. Each time, you choose another configuration.»
 * Una scelta per copia (ChoiceSet `modularDynamoConfig`); la configurazione ATTIVA e' stato di scheda (`dynamo-config:<id>` in activeToggles).
 */
const DEDICATION = 'sterling-dynamo-dedication';
const MODULAR = 'modular-dynamo';
const AUTO = 'feature:dynamo:automatic-percussive'; // iniziale: 1d4 agile+accurato
const MANUAL = 'feature:dynamo:manual-power'; // iniziale: 1d8 spinta

const sheet = (level: number, dedicationChoice: string, picks: string[], over: Partial<Character> = {}, modularExtra: Record<string, unknown> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        feats: [
            { featId: getFeatById(DEDICATION)!.rawId!, level: 2, source: 'archetype' as const, choices: [dedicationChoice] },
            ...picks.map(p => ({ featId: getFeatById(MODULAR)!.rawId!, level: 4, source: 'archetype' as const, choices: [p], ...modularExtra })),
        ],
        ...over,
    } as unknown as Character);
const on = (c: Character, id: string | null): Character => recalculateCharacter(setDynamoConfig(c, id));

type Weapon = { name: string; damage: string; damageType: string; traits: string[]; materials?: string[]; id: string };
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: Weapon }>;
const dynamo = (c: Character): Weapon | undefined => strikes(c).find(s => s.weaponData.name === 'Sterling Dynamo')?.weaponData;

const AUTO_CONFIGS: Array<[string, string, string, string[]]> = [
    ['power-driver', '1d6', 'bludgeoning', ['shove']],
    ['percussive-striker', '1d4', 'bludgeoning', ['agile', 'finesse']],
    ['rotating-sickle', '1d6', 'slashing', ['trip']],
    ['entangling-barbs', '1d6', 'piercing', ['grapple']],
];
const MANUAL_CONFIGS: Array<[string, string, string, string[]]> = [
    ['power-driver', '1d8', 'bludgeoning', ['shove']],
    ['percussive-striker', '1d6', 'bludgeoning', ['agile', 'finesse']],
    ['rotating-sickle', '1d8', 'slashing', ['trip']],
    ['entangling-barbs', '1d8', 'piercing', ['grapple']],
    ['extendable-baton', '1d4', 'bludgeoning', ['finesse', 'reach']], // l'aumento e' gia' incluso
];

describe('Modular Dynamo: configurazione sul Colpo della dinamo', () => {
    describe.each([['dinamo automatica', AUTO, AUTO_CONFIGS], ['dinamo manuale', MANUAL, MANUAL_CONFIGS]] as const)('%s', (_n, dedication, configs) => {
        it.each(configs.map(c => [c[0], c] as const))('configurazione %s: dado, tipo e tratti', (_id, [id, damage, type, traits]) => {
            const w = dynamo(on(sheet(4, dedication, [id]), id));
            expect(w, 'il Colpo della dinamo manca').toBeDefined();
            expect(w!.damage).toBe(damage);
            expect(w!.damageType).toBe(type);
            for (const t of ['unarmed', 'modular', ...traits]) expect(w!.traits, t).toContain(t);
            // i tratti della configurazione iniziale non restano
            for (const t of ['shove', 'agile', 'finesse', 'trip', 'grapple', 'reach'].filter(t => !traits.includes(t))) expect(w!.traits, `${t} non e' di questa configurazione`).not.toContain(t);
        });
    });

    it('nessuna scelta attiva: la configurazione iniziale della Dedizione (dado e tratti), piu\' il tratto modulare', () => {
        const w = dynamo(sheet(4, MANUAL, ['rotating-sickle']))!;
        expect(w.damage).toBe('1d8');
        expect(w.damageType).toBe('bludgeoning');
        expect(w.traits).toEqual(expect.arrayContaining(['unarmed', 'shove', 'modular']));
        expect(w.traits).not.toContain('trip');
    });

    it('Dinamo senza Modular Dynamo: nessuna scelta, lo stato e\' ignorato e niente tratto modulare', () => {
        const c = recalculateCharacter({ ...sheet(4, MANUAL, []), activeToggles: ['dynamo-config:rotating-sickle'] } as Character);
        expect(getAvailableDynamoConfigs(c)).toEqual([]);
        const w = dynamo(c)!;
        expect(w.damage).toBe('1d8');
        expect(w.traits).not.toContain('modular');
        expect(w.traits).not.toContain('trip');
    });

    it('una configurazione non scelta con il talento non si attiva', () => {
        const w = dynamo(on(sheet(4, AUTO, ['rotating-sickle']), 'entangling-barbs'))!;
        expect(w.damage).toBe('1d4'); // resta l'iniziale
        expect(w.traits).not.toContain('grapple');
    });

    it('il manganello va solo con la dinamo manuale: con quella automatica si ricade sull\'iniziale e non e\' offerto', () => {
        const auto = on(sheet(4, AUTO, ['extendable-baton']), 'extendable-baton');
        expect(dynamo(auto)!.damage).toBe('1d4');
        expect(dynamo(auto)!.traits).not.toContain('reach');
        expect(getAvailableDynamoConfigs(auto).map(c => c.id)).not.toContain('extendable-baton');
        expect(getAvailableDynamoConfigs(sheet(4, MANUAL, ['extendable-baton'])).map(c => c.id)).toContain('extendable-baton');
    });

    it('piu\' copie: ogni copia aggiunge la sua configurazione (senza ripetizioni); la configurazione iniziale non e\' riproposta', () => {
        const c = sheet(4, MANUAL, ['rotating-sickle', 'entangling-barbs', 'rotating-sickle']);
        expect(getAvailableDynamoConfigs(c).map(x => x.id)).toEqual(['rotating-sickle', 'entangling-barbs']);
        expect(dynamo(on(c, 'entangling-barbs'))!.damageType).toBe('piercing');
        expect(dynamo(on(c, 'rotating-sickle'))!.damageType).toBe('slashing');
    });

    it('la configurazione iniziale non e\' riproposta: una copia che sceglie lo stesso tipo della Dedizione non offre nulla', () => {
        expect(getAvailableDynamoConfigs(sheet(4, MANUAL, ['power-driver']))).toEqual([]); // iniziale: leva di potenza
        expect(getAvailableDynamoConfigs(sheet(4, 'feature:dynamo:automatic-power', ['power-driver']))).toEqual([]);
        expect(getAvailableDynamoConfigs(sheet(4, AUTO, ['percussive-striker']))).toEqual([]); // iniziale: percussione
        expect(getAvailableDynamoConfigs(sheet(4, AUTO, ['power-driver'])).map(c => c.id)).toEqual(['power-driver']);
        // la stessa configurazione impostata a mano non cambia il Colpo (resta l'iniziale)
        expect(dynamo(on(sheet(4, MANUAL, ['power-driver']), 'power-driver'))!.traits).toContain('shove');
    });

    it('livello che scende e risale (builder): sotto il 4° niente configurazione ne\' tratto, il talento e lo stato restano e tornano', () => {
        const up = on(sheet(4, AUTO, ['rotating-sickle']), 'rotating-sickle');
        expect(dynamo(up)!.damageType).toBe('slashing');
        const down = recalculateCharacter({ ...up, level: 3 } as Character);
        expect(chosenFeats(down.feats)).toHaveLength(2);
        expect(down.activeToggles).toContain('dynamo-config:rotating-sickle');
        expect(dynamo(down)!.damage).toBe('1d4');
        expect(dynamo(down)!.traits).not.toContain('modular');
        expect(dynamo(recalculateCharacter({ ...down, level: 4 } as Character))!.damageType).toBe('slashing');
    });

    it('archetipo spento (talento in uno slot archetipo senza Free Archetype): niente configurazione; con Free Archetype si', () => {
        const off = on(sheet(4, AUTO, ['rotating-sickle'], {}, { slotType: 'archetype' }), 'rotating-sickle');
        expect(dynamo(off)!.traits).not.toContain('modular');
        expect(dynamo(off)!.damageType).toBe('bludgeoning');
        const free = on(sheet(4, AUTO, ['rotating-sickle'], { variantRules: { freeArchetype: true } } as unknown as Partial<Character>, { slotType: 'archetype' }), 'rotating-sickle');
        expect(dynamo(free)!.damageType).toBe('slashing');
    });

    it('lo stato e\' esclusivo: sceglierne una toglie le altre e lascia gli altri toggle; null torna all\'iniziale', () => {
        const c0 = { ...sheet(4, MANUAL, ['rotating-sickle', 'entangling-barbs']), activeToggles: ['raging', 'dynamo-config:rotating-sickle'] } as Character;
        const c1 = setDynamoConfig(c0, 'entangling-barbs');
        expect((c1.activeToggles ?? []).filter(t => t.startsWith('dynamo-config:'))).toEqual(['dynamo-config:entangling-barbs']);
        expect(c1.activeToggles).toContain('raging');
        const c2 = setDynamoConfig(c1, null);
        expect((c2.activeToggles ?? []).filter(t => t.startsWith('dynamo-config:'))).toEqual([]);
        expect(c2.activeToggles).toContain('raging');
        expect(dynamo(recalculateCharacter(c2))!.damage).toBe('1d8');
    });

    it('la scelta per copia nel piano: cinque configurazioni, nomi EN e IT approvati, valori = id delle configurazioni', async () => {
        await loadContentTranslations();
        const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
            language, t: key => (language === 'it' ? italian : en)[key] || key, getName: entity => (language === 'it' ? entity.nameIt || entity.name : entity.name),
        });
        const ch = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            feats: [{ featId: getFeatById(MODULAR)!.rawId!, level: 4, source: 'archetype' as const, choices: [] }] } as unknown as Character;
        const slot = (language: 'en' | 'it') => getFeatPlanChoices(ch, labels(language)).find(s => s.id === 'feat-0-modularDynamoConfig')!;
        expect(slot('en').options.map(o => o.value)).toEqual(['power-driver', 'percussive-striker', 'rotating-sickle', 'entangling-barbs', 'extendable-baton']);
        expect(slot('en').options.map(o => o.label)).toEqual(['Power driver', 'Percussive striker', 'Rotating sickle', 'Entangling barbs', 'Extendable baton']);
        expect(slot('it').options.map(o => o.label)).toEqual(['Dinamo a leva di potenza', 'Dinamo a percussione', 'Falce rotante', 'Rampini avvolgenti', 'Sfollagente estensibile']);
        // la domanda dello slot e' tradotta (non resta «Dynamo configuration» in italiano)
        expect(slot('en').prompt).toBe('Dynamo configuration');
        expect(slot('it').prompt).toBe('Configurazione della dinamo');
        // due copie: due slot distinti (uno per copia)
        const two = { ...ch, feats: [...ch.feats, { ...ch.feats[0], level: 6 }] } as Character;
        const slots = getFeatPlanChoices(two, labels('en')).filter(s => s.id.endsWith('-modularDynamoConfig'));
        expect(slots).toHaveLength(2);
        expect(new Set(slots.map(s => s.id)).size).toBe(2);
    });

    it('id, nome, argento, magico e Stasian Smash restano con ogni configurazione; nessuna riga nel pannello situazionale', () => {
        const extra = [
            { featId: getFeatById('construct-dynamo')!.rawId!, level: 12, source: 'archetype' as const },
            { featId: getFeatById('stasian-smash')!.rawId!, level: 8, source: 'archetype' as const },
        ];
        const base = sheet(12, MANUAL, ['rotating-sickle']);
        const c = on({ ...base, feats: [...base.feats, ...extra] } as Character, 'rotating-sickle');
        const before = dynamo(sheet(12, MANUAL, []))!;
        const w = dynamo(c)!;
        expect(w.id).toBe(before.id);
        expect(w.materials).toContain('silver');
        expect(w.traits).toContain('magical');
        const mods = getWeaponOptionalModifiers(c, w as never, undefined, undefined, 'test:dyn').filter((m: { id: string }) => /stasian/i.test(m.id));
        expect(mods).toHaveLength(1);
        expect(JSON.stringify(collectSituationalEffects(c))).not.toMatch(/dynamo-config/);
    });
});
