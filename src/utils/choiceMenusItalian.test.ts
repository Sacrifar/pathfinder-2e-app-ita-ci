import { beforeAll, describe, expect, it } from 'vitest';
import { isNoChoice } from './planOptionOrder';
import { getArmor, getBackgrounds, getFeats, getGear, getHeritages, getShields, getWeapons } from '../data/pf2e-loader';
import { classes } from '../data';
import { loadContentTranslations, type ContentCategory } from '../data/i18n';
import { ancestryTranslations, backgroundTranslations, featTranslations, getContentNameIt, heritageTranslations, spellTranslations } from '../data/translations';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getDeities } from '../data/deities';
import { DOMAINS } from './clericDomainSystem';
import { getEffectLibrary } from '../data/effectLibrary';
import { getBattleForms } from '../data/battleForms';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { foundrySlug } from './foundrySlug';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { listFeatDailyPicks } from './featDailyPicks';
import { dailyPickOptionLabel, dailyPickOptions } from './dailyPickOptionLabel';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';
import { getItemRuleChoices } from './itemRuleChoices';
import { itemChoiceOptions, localizeChoiceValue } from './choiceLabel';
import { getBattleFormChoiceOptionLabel, getBattleFormChoiceOptions } from './battleFormTab';
import { getOriginChoices } from './originGrants';
import { originOptionLabel, originOptionList } from './originOptionLabel';
import { foundryChoiceLabel } from './featChoiceLabels';
import { ELEMENTAL_INSTINCT_DAMAGE_TYPES, getElementalEvolutionOptions } from './barbarianRage';

/*
 * Guardia: nessuna voce (né domanda) dei menu delle scelte esce in inglese nell'interfaccia italiana. Legge gli stessi produttori dello
 * schermo: piano di costruzione (talenti, privilegi, Cineta), finestra delle scelte di retaggio e background, scelte del giorno e al
 * momento, effetti della libreria, oggetti, forme di battaglia. Una voce è sospetta se in italiano è uguale all'inglese, è il valore grezzo dei dati o una
 * chiave Foundry. Passa solo se l'italiano è davvero quello: il nome tradotto nei dati è identico, è un nome di divinità, o sta in SAME.
 * Ogni talento è provato da solo, su una scheda di livello 20. Le opzioni legate a un prerequisito si leggono salvandole come scelta
 * fatta; le armi possedute con uno zaino di prova. Restano fuori le voci che dipendono da altre schede (nomi dati dal giocatore).
 */
type Lang = 'en' | 'it';
const tOf = (language: Lang) => { const d = (language === 'it' ? itDict : enDict) as Record<string, string>; return (k: string) => d[k] ?? k; };
const labelsFor = (language: Lang) => ({ language, t: tOf(language), getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) });

/** Parole e nomi propri che in italiano si scrivono come in inglese, senza una voce di traduzione che lo dica */
const SAME = new Set<string>([
    // Munitions Crafter: crafting.formulaSlot è «Formula» in entrambe le lingue.
    'Formula 1', 'Formula 2', 'Formula 3', 'Formula 4',
    // Tratti dei non morti di Bloodline Mutation (GLOSSARIO-IT, Monster Core 1, lotto N2)
    'Ghoul', 'Wight', 'Wraith', 'Zombie',
    'Velstrac', // linea di sangue ombra, Monster Core 2 (N3)
    // animale dell'istinto, specialità e linee: stessa parola o nome già deciso nella scheda
    'Orca', 'Medium', 'Esoterica', 'Regalia', 'Harrow', 'Aesir', 'Baba Yaga', 'Cobyslarni',
    // geni
    'Janni', 'Jaathoom', 'Ifrit', 'Faydhaan', 'Jabali',
    // Discorso Segreto, nome della società invariato nella descrizione italiana
    'Lacunafex',
    // persona, casate di Brevic e del Cheliax, clan nanici
    'Leader', 'Garess', 'Lebeda', 'Lodovka', 'Medvyed', 'Orlovsky', 'Surtova',
    'Charthagnion', 'Elliendo', 'Henderthane', 'Jeggare', 'Leroung', 'Narikopolus', 'Sarini', 'Thrune',
    'Aringeld', 'Breakiron', 'Firecask', 'Gelderon', 'Grimmark', 'Ironfist', 'Molgrade', 'Oriddus', 'Runebinder', 'Stonefist', 'Tolorr', 'Vanderholl',
    // creature delle forme: nomi propri (il kaiju tiene il suo nome)
    'Chuul', 'Gogiteth', 'Gug', 'Ofalth', 'Otyugh', 'Balisse', 'Kuribu', 'Tennin', 'Lacridaemon', 'Leukodaemon', 'Meladaemon', 'Venedaemon',
    'Abrikandilu', 'Brimorak', 'Kithangian', 'Vloriak', 'Coarti', 'Levaloch', 'Sarglagon', 'Vordine', 'Elananx', 'Redcap', 'Kaiju',
    // draghi, colore, legami
    'Magma', 'Requiem', 'Magenta', 'Cat Sith', 'Agathion', 'Azata',
    // armi il cui nome nei dati ha già il suo qualificatore
    'Chakri (Lost Omens)',
]);

const suspects = new Map<string, string>();
const seenSame = new Set<string>();
let checked = 0;

let properNames: Set<string>;
const CATEGORIES: ContentCategory[] = ['equipment', 'spell', 'feat', 'action', 'condition', 'background'];
const CURATED = [ancestryTranslations, heritageTranslations, spellTranslations, featTranslations, backgroundTranslations];
/** Il nome italiano dei dati è identico a quello inglese (o la voce è un nome proprio di divinità) */
function italianIsTheSame(label: string): boolean {
    return properNames.has(label)
        || CURATED.some(map => map[label]?.nameIt === label)
        || CATEGORIES.some(category => getContentNameIt(category, label) === label);
}

function check(where: string, value: string, italian: string, english: string) {
    checked++;
    const tail = value.split(/[.:]/).pop() ?? value;
    // Grezzo: a schermo c'è l'identificativo dei dati (minuscolo o slug), non un nome
    const raw = (italian === value || italian === tail) && /[a-z]/.test(tail) && tail === tail.toLowerCase();
    if (italian !== english && !raw && !/PF2E\./.test(italian)) return;
    if (/^[+-]?\d+([.,]\d+)?( ?(ft|m))?$/.test(italian) || /^\d*d\d+$/.test(italian)) return;
    if (SAME.has(italian)) { seenSame.add(italian); return; }
    if (!/PF2E\./.test(italian) && !raw && italianIsTheSame(italian)) return;
    if (!suspects.has(italian)) suspects.set(italian, `${where}: ${italian}${italian === english ? '' : ` (inglese: ${english})`}`);
}

/** Elenchi alfabetici in inglese che in italiano restano nell'ordine inglese */
const unsorted = new Map<string, string>();
let sortedMenus = 0;
function checkOrder(where: string, italian: string[], english: string[]) {
    const inOrder = (labels: string[], language: Lang) => labels.every((l, i) => i === 0 || labels[i - 1].localeCompare(l, language, { sensitivity: 'base' }) <= 0);
    // «None», «No Adjustment»: non sono nomi fra gli altri, e in italiano devono stare in fondo
    const names = english.filter(l => !isNoChoice(l));
    // Meno di 3 nomi: l'ordine alfabetico inglese può essere un caso (Sacro / Empio). Voci con numeri (dadi, portate) e CA con i tiri
    // salvezza sono elenchi di regolamento, in ordine per caso
    const defenses = names.every(l => ['ac', 'armor class', 'fortitude', 'reflex', 'will'].includes(l.toLowerCase()));
    if (names.length < 3 || defenses || names.some(l => /\d/.test(l)) || !inOrder(names, 'en')) return;
    sortedMenus++;
    const last = italian.slice(names.length);
    const sorted = inOrder(italian.slice(0, names.length), 'it') && last.every(l => /^(nessun|no\b)/i.test(l));
    if (!sorted && !unsorted.has(italian.join(' | '))) unsorted.set(italian.join(' | '), where);
}

type Slot = { id: string; prompt: string; options: Array<{ value: string; label: string }> };
function compare(where: string, italian: Slot[], english: Slot[]) {
    for (const slot of italian) {
        const other = english.find(s => s.id === slot.id);
        if (!other) continue;
        checkOrder(where, slot.options.map(o => o.label), other.options.map(o => o.label));
        check(`${where} (domanda)`, slot.id, slot.prompt, other.prompt);
        const byValue = new Map(other.options.map(o => [o.value, o.label]));
        for (const o of slot.options) if (byValue.has(o.value)) check(where, o.value, o.label, byValue.get(o.value)!);
    }
}

const featCharacter = (feat: { id: string; level: number }) => ({ ...createEmptyCharacter(), level: 20, feats: [{ featId: feat.id, level: Math.max(1, feat.level), source: 'class', slotType: 'class', choices: [] }] }) as Character;

function readPlans() {
    for (const feat of getFeats()) {
        const character = featCharacter(feat);
        const italian = getFeatPlanChoices(character, labelsFor('it'));
        if (italian.length) compare(`talento ${feat.name}`, italian, getFeatPlanChoices(character, labelsFor('en')));
    }
    const feature = (where: string, extra: Record<string, unknown>) => {
        const character = { ...createEmptyCharacter(), level: 20, ...extra } as Character;
        compare(where, getFeaturePlanChoices(character, labelsFor('it')), getFeaturePlanChoices(character, labelsFor('en')));
    };
    const deities = getDeities();
    const someDeities = ['both', 'heal', 'harm'].map(f => deities.find(d => d.font === f)?.id).filter(Boolean) as string[];
    for (const cls of classes) {
        feature(`classe ${cls.name}`, { classId: cls.id });
        for (const type of getSpecializationsForClass(cls.id)) for (const o of type.options) feature(`${cls.name} ${o.name}`, { classId: cls.id, classSpecializationId: o.id });
        if (cls.name === 'Cleric' || cls.name === 'Champion') for (const deityId of someDeities) feature(`${cls.name} con divinità`, { classId: cls.id, deityId });
        if (cls.name === 'Kineticist') {
            const character = { ...createEmptyCharacter(), classId: cls.id, level: 20 } as Character;
            compare(`Cineta`, getKineticistPlanChoices(character, labelsFor('it')), getKineticistPlanChoices(character, labelsFor('en')));
            // Le giunzioni (e l'elemento nuovo) si chiedono solo dopo la scelta della soglia
            for (const type of getSpecializationsForClass(cls.id)) for (const gate of type.options) for (const choice of ['expand_the_portal', 'fork_the_path']) {
                const threshold = { ...character, classSpecializationId: gate.id, kineticistJunctions: { 5: { choice } } } as unknown as Character;
                const italian = getKineticistPlanChoices(threshold, labelsFor('it'));
                for (const s of italian) if (s.id.endsWith('-junction')) junctions += s.options.length;
                compare(`Cineta ${gate.name} ${choice}`, italian, getKineticistPlanChoices(threshold, labelsFor('en')));
            }
        }
    }
    for (const h of getHeritages()) feature(`retaggio ${h.name}`, { heritageId: h.id, ancestryId: (h as { ancestryId?: string }).ancestryId });
    for (const b of getBackgrounds()) feature(`background ${b.name}`, { backgroundId: b.id });
    // Talenti con un riquadro proprio in getFeaturePlanChoices
    const own = ['eternal-guide', 'runic-tattoo', 'deep-lore', 'blessed-blood-sorcerer', 'arcane-evolution', 'occult-evolution', 'crossblooded-evolution', 'sacred-spells', 'greater-crossblooded-evolution', 'ghost-dedication', 'beast-lord-dedication', 'dragon-disciple-dedication', 'animal-companion-ranger', 'animal-companion-druid', 'commanders-companion', 'faithful-steed'];
    for (const id of own) for (const name of ['Sorcerer', 'Cleric', 'Ranger', 'Druid', 'Commander', 'Champion', 'Wizard']) {
        feature(`${name} ${id}`, { classId: classes.find(c => c.name === name)!.id, feats: [{ featId: id, level: 2, source: 'class', slotType: 'class', choices: [] }] });
    }
}

/**
 * Scelte che la scheda vuota non mostra: opzioni legate a un prerequisito e armi dello zaino. Un valore salvato viene rimesso tra le
 * opzioni ed etichettato dallo stesso produttore dello schermo.
 */
let gated = 0;
let junctions = 0;
let originOptions = 0;
const gatedUnread: string[] = [];
function readSavedPicks() {
    const inventory = ['Longsword', 'Longbow', 'Staff'].map((name, i) => ({ id: getWeapons().find(w => w.name === name)!.id, name, instanceId: `arma-${i}`, quantity: 1, invested: false }));
    for (const feat of getFeats()) {
        // Dragon Disciple: il tipo di danno non è un menu, lo scrive il riquadro «Tipo di drago» (letto in readPlans)
        if (feat.id === 'dragon-disciple-dedication') continue;
        const parsed = parseFeatChoices(feat);
        const owned = parsed.some(c => c.optionsSource === 'ownedWeapons' || c.optionsSource === 'designatedWeapon');
        const picks = parsed.flatMap((c, i) => (c.options ?? []).filter(o => o.predicate).map(o => ({ c, i, value: o.value, predicate: o.predicate })));
        if (!owned && !picks.length) continue;
        // La domanda che dipende da un'altra risposta la chiede solo con quella risposta salvata
        const parents = Object.fromEntries(parsed.flatMap(c => {
            const i = parsed.findIndex(p => p.flag === c.showWhen?.flag);
            return c.showWhen && i >= 0 ? [[`${feat.id}_${c.showWhen.flag}_${i}`, c.showWhen.value]] : [];
        }));
        // Le domande oltre la prima di Versatile Mutation le fa solo la seconda copia
        const copyOf = (i: number) => feat.id === 'versatile-mutation' && i > 0 ? 1 : 0;
        const withMap = (choiceMap: Record<string, string>, copy = 0) => ({ ...featCharacter(feat), equipment: inventory,
            feats: Array.from({ length: copy + 1 }, (_, n) => ({ ...featCharacter(feat).feats[0], choiceMap: n === copy ? { ...parents, ...choiceMap } : {} })) }) as unknown as Character;
        if (owned) {
            const character = withMap({});
            compare(`talento ${feat.name} con armi`, getFeatPlanChoices(character, labelsFor('it')), getFeatPlanChoices(character, labelsFor('en')));
        }
        for (const { c, i, value, predicate } of picks) {
            gated++;
            const copy = copyOf(i);
            // Un'opzione di un retaggio (Sprite's Spark, Foxfire freddo) si offre solo con quel retaggio: la scheda di prova lo prende
            const wanted = Array.isArray(predicate) ? predicate.find((p): p is string => typeof p === 'string' && p.startsWith('self:heritage:')) : undefined;
            const heritage = wanted ? getHeritages().find(h => `self:heritage:${foundrySlug(h.name)}` === wanted) : undefined;
            // E l'abilità dello stile dello Spadaccino si offre solo con quello stile salvato
            const styleAt = parsed.findIndex(p => p.flag === 'swashbucklersStyle');
            const style = styleAt >= 0 && Array.isArray(predicate)
                ? (predicate.find(p => typeof p === 'string' && p.startsWith('feature:')) as string | undefined)?.slice('feature:'.length) : undefined;
            const base = withMap({ ...(style ? { [`${feat.id}_swashbucklersStyle_${styleAt}`]: style } : {}), [`${feat.id}_${c.flag}_${i}`]: value }, copy);
            // Elemental Evolution is selected only in BarbarianModal. Read its real list and damage labels.
            if (feat.id === 'elemental-evolution' && c.flag === 'damage') {
                const offered = Object.keys(ELEMENTAL_INSTINCT_DAMAGE_TYPES).flatMap(elementalElement =>
                    getElementalEvolutionOptions({ ...base, barbarianInstinctChoice: { elementalElement } }));
                expect(offered).toContain(value);
                check(feat.name, value, tOf('it')('damage.' + value), tOf('en')('damage.' + value));
                continue;
            }
            if (feat.id === 'mortal-herald-dedication' && c.rollOption === 'sanctification') {
                base.deityId = getDeities().find(d => d.sanctification?.modal === 'can' && d.sanctification.what.some(t => t === value))!.id;
            }
            // Lo stesso per il livello (adamantio di Precious Alloys): il posto del talento è almeno quello chiesto
            const level = Array.isArray(predicate) ? (predicate.find(p => (p as { gte?: unknown[] }).gte?.[0] === 'self:level') as { gte: [string, number] } | undefined)?.gte[1] : undefined;
            // Manifold Modifications: le voci sono quelle dell'innovazione dell'Inventore, e la scelta sta nello slot 8 delle modifiche
            const inventor = feat.id === 'manifold-modifications' ? classes.find(k => k.name === 'Inventor')! : undefined;
            const innovation = inventor && getSpecializationsForClass(inventor.id).flatMap(t => t.options)
                .find(o => o.name === (JSON.stringify(predicate).includes('weapon-innovation') ? 'Weapon Innovation' : 'Armor Innovation'));
            // La sotto-domanda di un Potenziamento (`enhancement:<talento>`) si fa solo se quel talento è posseduto ed è il potenziato
            const enhanced = /^enhancement:([^:]+)$/.exec(c.rollOption ?? '')?.[1];
            const sheet = !enhanced ? base : { ...base, feats: [...base.feats.map(f => ({ ...f, choices: [enhanced] })),
                { featId: enhanced, level: 1, source: 'ancestry' as const, slotType: 'ancestry' as const, choices: [] }] };
            const character = { ...sheet, ...(heritage ? { heritageId: heritage.id } : {}),
                ...(inventor ? { classId: inventor.id, classSpecializationId: innovation!.id, inventorModifications: [{ name: value.split('.').pop()!, level: 8 }] } : {}),
                ...(level ? { feats: sheet.feats.map(f => ({ ...f, level: Math.max(f.level, level) })) } : {}) };
            const ofChoice = (slots: Slot[]) => slots.filter(s => s.id === `feat-${copy}-${c.flag}` || s.id === `feat-${copy}-${c.flag}-${i}`);
            const italian = ofChoice(getFeatPlanChoices(character, labelsFor('it')));
            if (!italian.some(s => s.options.some(o => o.value === value))) gatedUnread.push(`${feat.name}: ${c.flag}=${value}`);
            compare(`talento ${feat.name}`, italian, ofChoice(getFeatPlanChoices(character, labelsFor('en'))));
        }
    }
}

function readOtherMenus() {
    for (const feat of getFeats()) {
        for (const pick of listFeatDailyPicks(featCharacter(feat))) {
            const shownIn = (language: Lang) => pick.options.map(o => pick.optionLabels?.[o]?.[language] ?? dailyPickOptionLabel(o, language, tOf(language)));
            checkOrder(`scelta del giorno di ${feat.name}`, dailyPickOptions(pick, 'it', tOf('it')).map(o => o.label), shownIn('en'));
            for (const o of pick.options) {
                const label = (language: Lang) => pick.optionLabels?.[o]?.[language] ?? dailyPickOptionLabel(o, language, tOf(language));
                check(`scelta del giorno di ${feat.name}`, o, label('it'), label('en'));
            }
        }
    }
    for (const effect of getEffectLibrary()) {
        for (const c of effect.choices ?? []) {
            check(`effetto ${effect.name} (domanda)`, c.flag, effectChoiceTitle(c, tOf('it')), effectChoiceTitle(c, tOf('en')));
            const english = new Map(effectChoiceOptions(c, tOf('en'), 'en').map(o => [o.value, o.label]));
            checkOrder(`effetto ${effect.name}`, effectChoiceOptions(c, tOf('it'), 'it').map(o => o.label), [...english.values()]);
            for (const o of effectChoiceOptions(c, tOf('it'), 'it')) check(`effetto ${effect.name}`, o.value, o.label, english.get(o.value)!);
        }
    }
    for (const item of [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as Array<{ name: string; rules?: unknown }>) {
        for (const c of getItemRuleChoices(item.rules)) {
            checkOrder(`oggetto ${item.name}`, itemChoiceOptions(c.options, 'it', tOf('it')).map(o => o.label), c.options.map(o => localizeChoiceValue(o, 'en', tOf('en'))));
            for (const o of c.options) check(`oggetto ${item.name}`, o, localizeChoiceValue(o, 'it', tOf('it')), localizeChoiceValue(o, 'en', tOf('en')));
        }
    }
    // La finestra delle scelte di retaggio e background (CharacterChoiceModal): tutte le opzioni, anche quelle con prerequisito
    for (const [kind, sources] of [['heritage', getHeritages()], ['background', getBackgrounds()]] as const) {
        for (const source of sources) {
            for (const c of getOriginChoices(kind, source.id)) {
                const prompt = (language: Lang) => foundryChoiceLabel(c.prompt!, language, tOf(language), labelsFor(language).getName);
                if (c.prompt) check(`${kind} ${source.name} (domanda)`, c.flag, prompt('it'), prompt('en'));
                const label = (o: (typeof c.options)[number], language: Lang) => originOptionLabel(o, language, tOf(language), labelsFor(language).getName, c.prompt);
                const listed = originOptionList(c, 'it', tOf('it'), labelsFor('it').getName);
                checkOrder(`${kind} ${source.name}`, listed.map(o => o.label), c.options.map(o => label(o, 'en')));
                for (const o of c.options) {
                    originOptions++;
                    check(`${kind} ${source.name}`, o.value, label(o, 'it'), label(o, 'en'));
                }
            }
        }
    }
    for (const form of getBattleForms()) {
        for (const c of form.choices) {
            checkOrder(`forma ${form.name}`, getBattleFormChoiceOptions(c.options, 'it', tOf('it')).map(o => o.label),c.options.map(o => getBattleFormChoiceOptionLabel(o.key, o.label, 'en', tOf('en'))));
            for (const o of c.options) check(`forma ${form.name}`, o.key, getBattleFormChoiceOptionLabel(o.key, o.label, 'it', tOf('it')), getBattleFormChoiceOptionLabel(o.key, o.label, 'en', tOf('en')));
        }
    }
}

beforeAll(async () => {
    await loadContentTranslations();
    properNames = new Set([
        ...getDeities().flatMap(d => [d.name, (d as { nameIt?: string }).nameIt ?? d.name]).filter(Boolean),
        ...Object.values(DOMAINS).filter(d => d.nameIt === d.name).map(d => d.name),
    ]);
    readPlans();
    readSavedPicks();
    readOtherMenus();
}, 600000);

describe('menu delle scelte in italiano', () => {
    it('nessuna voce o domanda resta in inglese', () => {
        expect(checked).toBeGreaterThan(30000);
        expect([...suspects.values()].sort()).toEqual([]);
    });

    it('gli elenchi alfabetici in inglese lo sono anche in italiano', () => {
        expect(sortedMenus).toBeGreaterThan(0);
        expect([...unsorted].map(([labels, where]) => `${where}: ${labels}`)).toEqual([]);
    });

    it('le opzioni legate a un prerequisito vengono lette', () => {
        expect(junctions).toBeGreaterThan(0);
        expect(originOptions).toBeGreaterThan(100);
        expect(gated).toBeGreaterThan(290); // oggi 298
        expect(gatedUnread).toEqual([]);
    });

    it('SAME non tiene voci che nessun menu mostra più', () => {
        expect([...SAME].filter(name => !seenSame.has(name))).toEqual([]);
    });
});
