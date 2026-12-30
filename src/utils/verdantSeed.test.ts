/**
 * QA n265 fuori lista 1: Arma Verdeggiante chiedeva l'arma in due posti (le domande Foundry del talento, che non facevano nulla,
 * e la riga «(seme)», che restava «Scelta richiesta»). Ora la domanda è una, sotto il talento.
 * «You spend 10 minutes focusing primal energy into a seed, imprinting it with the potential of a single level 0 weapon you are
 * trained with and that has no mechanical parts or metal components» (Player Core, Verdant Weapon).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getWeapons } from '../data/pf2e-loader';
import { classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getDruidFeatReminders, VERDANT_WEAPON_INSTANCE } from './druidGaps';
import { druidFeatTranslations } from '../data/translations';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatPlanChoicesCached } from './featPlanCache';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';

type Lang = 'en' | 'it';
const tOf = (language: Lang) => { const d = (language === 'it' ? itDict : enDict) as Record<string, string>; return (k: string) => d[k] ?? k; };
const labelsFor = (language: Lang) => ({ language, t: tOf(language), getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) });

beforeAll(async () => { await loadContentTranslations(); }, 60000);

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const weaponId = (name: string) => getWeapons().find(w => w.name === name)!.id;
const verdant = (extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: 'verdant-weapon', level: 1, source: 'class', slotType: 'class', ...extra } as CharacterFeat);
// UN solo ricalcolo, da competenze vuote (scheda importata): il seme non deve aspettare il giro dopo
const sheet = (feats: CharacterFeat[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classId('Druid'), classSpecializationId: 'order_leaf', level: 4, feats, weaponProficiencies: [], ...extra,
} as unknown as Character);
/** Un bastone gia' nello zaino, con una runa */
const ownStaff = () => ({ id: weaponId('Staff'), instanceId: 'inst-staff', name: 'Staff', bulk: 1, quantity: 1, runes: { potencyRune: 1 } });
const staves = (c: Character) => c.equipment.filter(e => e.id === weaponId('Staff'));
const shownWith = (c: Character, language: Lang = 'it') => getFeatChoiceDisplayLabels(c, labelsFor(language)).get(entryIndex(c));

/** Every box of the plan that asks for the seed's weapon or for one of the feat's old questions */
const boxes = (c: Character, language: Lang = 'it') => [
    ...getFeatPlanChoices(c, labelsFor(language)).filter(s => ['verdant-weapon', 'qPFWEyihvbWsCcUv'].includes(c.feats[Number(s.parentId.slice(5))]?.featId)),
    ...getFeaturePlanChoices(c, labelsFor(language)).filter(s => s.id.includes('verdant')),
];
const seed = (c: Character) => c.equipment.filter(e => e.instanceId === VERDANT_WEAPON_INSTANCE);
const entryIndex = (c: Character) => c.feats.findIndex(f => ['verdant-weapon', 'qPFWEyihvbWsCcUv'].includes(f.featId));

describe('Arma Verdeggiante: un solo posto di scelta', () => {
    it('solo l’ultima copia porta via la risposta, l’arma-seme segue il talento attivo', () => {
        for (const featId of ['verdant-weapon', 'qPFWEyihvbWsCcUv']) {
            const entry = verdant({ featId, level: 2 });
            const start = sheet([entry], { equipment: [ownStaff()] });
            const staff = weaponId('Staff');
            const picked = boxes(start)[0].select(start, staff);
            expect(staves(picked)).toHaveLength(2);
            const other = verdant({ featId, level: 4, slotType: 'archetype' });
            const both = recalculateCharacter({ ...picked, feats: [entry, other] });
            const low = recalculateCharacter({ ...both, level: 1 });
            const off = recalculateCharacter({ ...both, feats: [other] });
            for (const c of [low, off]) {
                expect(c.druidVerdantWeapon).toBe(staff);
                expect(seed(c)).toHaveLength(0);
                expect(seed(recalculateCharacter({ ...c, level: 4, variantRules: { ...c.variantRules, freeArchetype: true } }))).toHaveLength(1);
            }
            const lost = recalculateCharacter({ ...picked, feats: [] });
            expect(staves(lost)).toEqual([ownStaff()]);
            expect.soft(lost.druidVerdantWeapon).toBeUndefined();
            const back = recalculateCharacter({ ...lost, feats: [entry] });
            expect.soft(boxes(back)[0].value).toBe('');
            expect.soft(seed(back)).toHaveLength(0);
        }
    });

    it.each<[string, CharacterFeat, Partial<Character>]>([
        ['Druido', verdant(), {}],
        ['talento salvato con l\'_id Foundry', verdant({ featId: 'qPFWEyihvbWsCcUv' }), {}],
        ['Doppia Classe, Druido seconda classe', verdant({ slotType: 'secondClass' as CharacterFeat['slotType'], level: 2 }),
            { classId: classId('Fighter'), classSpecializationId: undefined, secondaryClassId: classId('Druid'), secondaryClassSpecializationId: 'order_leaf', variantRules: { dualClass: true } } as Partial<Character>],
        ['archetipo libero', verdant({ slotType: 'archetype', level: 4 }),
            { classId: classId('Fighter'), classSpecializationId: undefined, variantRules: { freeArchetype: true } } as Partial<Character>],
    ])('%s: una casella sotto il talento; scegliendo non resta nulla da scegliere', (_name, entry, extra) => {
        const c = sheet([entry], extra);
        const [box, ...others] = boxes(c);
        expect(others).toEqual([]);
        expect([box.parentId, box.value]).toEqual([`feat-${entryIndex(c)}`, '']);
        const staff = box.options.find(o => o.label === 'Bastone')!;
        const picked = box.select(c, staff.value);
        expect(boxes(picked).map(b => b.value)).toEqual([weaponId('Staff')]);
        expect(seed(picked).map(e => e.id)).toEqual([weaponId('Staff')]);
    });

    it('solo armi ammesse dal testo, in ordine alfabetico italiano', () => {
        const labels = boxes(sheet([verdant()]))[0].options.map(o => o.label);
        expect(labels).toContain('Bastone');
        expect(labels).not.toContain("Spada d'Arme");
        expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })));
    });

    it('senza il talento nessuna casella', () => {
        expect(boxes(sheet([]))).toEqual([]);
    });

    // Schede salvate quando il talento faceva le sue domande: la risposta vale, senza chiederla di nuovo
    it.each<[string, Partial<CharacterFeat>, string]>([
        ['oggetto che hai già', { choices: ['existing', '', 'staff'] }, 'Staff'],
        ['oggetto nuovo', { choices: ['granted', 'club', ''] }, 'Club'],
        ['solo choiceMap', { choiceMap: { 'verdant-weapon_verdantWeapon_0': 'existing', 'verdant-weapon_existingVerdantWeapon_2': 'staff' } }, 'Staff'],
        ['choiceMap senza indice', { choiceMap: { 'verdant-weapon_verdantWeapon': 'existing', 'verdant-weapon_existingVerdantWeapon': 'staff' } }, 'Staff'],
    ])('scheda vecchia, %s: la casella è già compilata e la risposta resta salvata', (_name, saved, weapon) => {
        const c = sheet([verdant(saved)]);
        expect(boxes(c).map(b => b.value)).toEqual([weaponId(weapon)]);
        expect(seed(c).map(e => e.id)).toEqual([weaponId(weapon)]);
        // una sola arma in tutto: le vecchie risposte non concedevano una copia propria
        expect(c.equipment.filter(e => e.id === weaponId(weapon))).toHaveLength(1);
        expect(c.feats[entryIndex(c)]).toMatchObject(saved);
    });

    it.each<[string, Partial<Character>]>([
        ['con le competenze salvate', {}],
        ['senza competenze (JSON importato)', { weaponProficiencies: [] }],
    ])('scheda vecchia aperta una volta sola, %s: il seme c\'è subito, e ricalcolando non cambia', (_name, patch) => {
        const saved = JSON.parse(JSON.stringify({ ...sheet([]), ...patch, feats: [verdant({ choices: ['existing', '', 'staff'] })] })) as Character;
        const opened = prepareStoredCharacter(saved);
        expect(seed(opened).map(e => e.id)).toEqual([weaponId('Staff')]);
        expect(recalculateCharacter(opened).equipment).toEqual(opened.equipment);
    });

    // La risposta vecchia vale una volta: da li' in poi e' la scelta del seme, come una fatta nella casella
    it('seme nato da una risposta vecchia: comprando poi un bastone resta', () => {
        const c = sheet([verdant({ choices: ['existing', '', 'staff'] })]);
        expect(c.druidVerdantWeapon).toBe(weaponId('Staff'));
        const bought = recalculateCharacter({ ...c, equipment: [...c.equipment, ownStaff()] });
        expect(seed(bought).map(e => e.id)).toEqual([weaponId('Staff')]);
    });

    // «Oggetto che hai gia'» con l'arma nello zaino: la scheda resta com'era, senza una seconda arma con le rune rimaste indietro
    it.each<[string, Partial<CharacterFeat>]>([
        ['oggetto che hai già', { choices: ['existing', '', 'staff'] }],
        ['solo l\'arma dello zaino', { choices: ['', '', 'staff'] }],
    ])('scheda vecchia con l\'arma nello zaino, %s: nessuna seconda arma', (_name, saved) => {
        const c = sheet([verdant(saved)], { equipment: [ownStaff()] } as Partial<Character>);
        for (const step of [c, recalculateCharacter(c), recalculateCharacter({ ...c, equipment: [] })]) expect(seed(step)).toEqual([]);
        expect(staves(recalculateCharacter(c))).toEqual([ownStaff()]);
        expect(boxes(c).map(b => b.value)).toEqual(['']);
        expect(c.feats[entryIndex(c)]).toMatchObject(saved);
    });

    it('«oggetto nuovo» con un bastone nello zaino: il seme è una voce a parte', () => {
        const c = sheet([verdant({ choices: ['granted', 'staff', ''] })], { equipment: [ownStaff()] } as Partial<Character>);
        expect(seed(c).map(e => e.id)).toEqual([weaponId('Staff')]);
        expect(staves(c)).toHaveLength(2);
    });

    it.each<[string, Partial<CharacterFeat>, Partial<Character>, Partial<Character>]>([
        ['Archetipo Libero spento', { slotType: 'archetype', level: 4 }, { variantRules: { freeArchetype: false } } as Partial<Character>,
            { variantRules: { freeArchetype: true } } as Partial<Character>],
        ['Doppia Classe spenta', { slotType: 'secondClass' as CharacterFeat['slotType'], level: 2 }, { variantRules: { dualClass: false } } as Partial<Character>,
            { variantRules: { dualClass: true }, secondaryClassId: classId('Druid'), secondaryClassSpecializationId: 'order_leaf' } as Partial<Character>],
    ])('scheda vecchia, %s: il nome resta accanto al talento, il seme torna riaccendendo', (_name, slot, off, on) => {
        const c = sheet([verdant({ ...slot, choices: ['existing', '', 'staff'] })], { classId: classId('Fighter'), classSpecializationId: undefined, ...off });
        expect(seed(c)).toEqual([]);
        expect(shownWith(c)).toEqual(['Bastone']);
        expect(seed(recalculateCharacter({ ...c, ...on } as Character)).map(e => e.id)).toEqual([weaponId('Staff')]);
    });

    it.each<[Lang, string, string]>([['it', 'Nessun seme', 'Arma del seme'], ['en', 'No seed', 'Seed weapon']])(
        '%s: la casella si svuota, e la risposta vecchia non torna', (language, none, prompt) => {
            const empty = sheet([verdant()]);
            expect(boxes(empty, language)[0].options.map(o => o.label)).not.toContain(none);
            const c = sheet([verdant({ choices: ['existing', '', 'staff'] })]);
            const box = boxes(c, language)[0];
            // il titolo della riga non ripete il nome del talento
            expect(box.prompt).toBe(prompt);
            expect(box.options[0].label).toBe(none);
            const cleared = box.select(c, box.options[0].value);
            for (const step of [cleared, recalculateCharacter(cleared)]) {
                expect(seed(step)).toEqual([]);
                expect(boxes(step, language).map(b => b.value)).toEqual(['']);
                expect(shownWith(step, language)).toBeUndefined();
            }
        });

    // La barra dei livelli e la linguetta Talenti leggono il piano memorizzato
    it('il piano memorizzato segue la scelta', () => {
        const labels = labelsFor('it');
        const box = (c: Character) => getFeatPlanChoicesCached(c, labels).find(s => s.id === `feat-${entryIndex(c)}-seed`)!;
        const c = sheet([verdant()]);
        expect(box(c).value).toBe('');
        expect(box(box(c).select(c, weaponId('Staff'))).value).toBe(weaponId('Staff'));
    });

    it.each<[string, Partial<CharacterFeat>]>([
        ['arma non ammessa (spada lunga)', { choices: ['existing', '', 'longsword'] }],
        ['solo «oggetto che hai già», senza arma', { choices: ['existing'] }],
    ])('scheda vecchia, %s: resta da scegliere e niente seme', (_name, saved) => {
        const c = sheet([verdant(saved)]);
        expect(boxes(c).map(b => b.value)).toEqual(['']);
        expect(seed(c)).toEqual([]);
    });

    it('la scelta nuova vince sulla vecchia', () => {
        const old = sheet([verdant({ choices: ['existing', '', 'staff'] })]);
        const picked = boxes(old)[0].select(old, weaponId('Club'));
        expect(boxes(picked).map(b => b.value)).toEqual([weaponId('Club')]);
        expect(seed(picked).map(e => e.id)).toEqual([weaponId('Club')]);
    });

    it('livello abbassato e rialzato: il seme sparisce e torna con la stessa arma', () => {
        const c = sheet([verdant({ level: 4 })], { druidVerdantWeapon: weaponId('Staff') });
        const lower = recalculateCharacter({ ...c, level: 3 });
        expect(seed(lower)).toEqual([]);
        expect(lower.druidVerdantWeapon).toBe(weaponId('Staff'));
        expect(seed(recalculateCharacter({ ...lower, level: 4 })).map(e => e.id)).toEqual([weaponId('Staff')]);
    });

    it('talento rimosso: sparisce il seme', () => {
        const c = sheet([verdant({ choices: ['existing', '', 'staff'] })]);
        expect(seed(recalculateCharacter({ ...c, feats: c.feats.filter((_f, i) => i !== entryIndex(c)) }))).toEqual([]);
    });

    it.each<[Lang, string]>([['it', 'Bastone'], ['en', 'Staff']])('%s: accanto al talento il nome dell\'arma, mai i valori salvati', (language, name) => {
        for (const c of [sheet([verdant()], { druidVerdantWeapon: weaponId('Staff') }), sheet([verdant({ choices: ['existing', '', 'staff'] })])]) {
            expect(getFeatChoiceDisplayLabels(c, labelsFor(language)).get(entryIndex(c))).toEqual([name]);
        }
    });
});

describe('testi dei talenti Verdeggianti', () => {
    it('Arma Incontaminata: nessun bonus inventato nella descrizione (il talento non dà +1 al danno)', () => {
        const text = druidFeatTranslations['Pristine Weapon'].descriptionIt!;
        expect(text).not.toMatch(/\+\d/);
        expect(text).toContain('ferro freddo');
    });

    it('il promemoria di Metamorfosi Verdeggiante nomina l\'azione in italiano', () => {
        const c = sheet([{ featId: 'verdant-metamorphosis', level: 4, source: 'class', slotType: 'class' } as CharacterFeat]);
        const reminder = getDruidFeatReminders(c).find(r => r.name === 'Verdant Metamorphosis')!;
        expect(reminder.textIt).toContain('Riposo Verdeggiante');
        expect(reminder.textIt).not.toContain('Verdant');
    });
});
