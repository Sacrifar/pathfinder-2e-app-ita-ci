import { beforeAll, describe, expect, it } from 'vitest';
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
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { listFeatDailyPicks } from './featDailyPicks';
import { dailyPickOptionLabel } from './dailyPickOptionLabel';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';
import { getItemRuleChoices } from './itemRuleChoices';
import { localizeChoiceValue } from './choiceLabel';
import { getBattleFormChoiceOptionLabel } from './battleFormTab';

/*
 * Guardia: nessuna voce (né domanda) dei menu delle scelte esce in inglese nell'interfaccia italiana. Legge gli stessi produttori dello
 * schermo: piano di costruzione (talenti, privilegi, retaggi, background, Cineta), scelte del giorno e al momento, effetti della
 * libreria, oggetti, forme di battaglia. Una voce è sospetta se in italiano è uguale all'inglese, è il valore grezzo dei dati o una
 * chiave Foundry. Passa solo se l'italiano è davvero quello: il nome tradotto nei dati è identico, è un nome di divinità, o sta in SAME.
 * Ogni talento è provato da solo, su una scheda di livello 20: le voci che dipendono da altre scelte o dall'inventario restano fuori.
 */
type Lang = 'en' | 'it';
const tOf = (language: Lang) => { const d = (language === 'it' ? itDict : enDict) as Record<string, string>; return (k: string) => d[k] ?? k; };
const labelsFor = (language: Lang) => ({ language, t: tOf(language), getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) });

/** Parole e nomi propri che in italiano si scrivono come in inglese, senza una voce di traduzione che lo dica */
const SAME = new Set<string>([
    // animale dell'istinto, specialità e linee: stessa parola o nome già deciso nella scheda
    'Orca', 'Medium', 'Esoterica', 'Enigma', 'Maestro', 'Regalia', 'Harrow', 'Aesir', 'Baba Yaga', 'Cobyslarni',
    // geni
    'Janni', 'Jaathoom', 'Ifrit', 'Faydhaan', 'Jabali',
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

type Slot = { id: string; prompt: string; options: Array<{ value: string; label: string }> };
function compare(where: string, italian: Slot[], english: Slot[]) {
    for (const slot of italian) {
        const other = english.find(s => s.id === slot.id);
        if (!other) continue;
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

function readOtherMenus() {
    for (const feat of getFeats()) {
        for (const pick of listFeatDailyPicks(featCharacter(feat))) {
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
            for (const o of effectChoiceOptions(c, tOf('it'), 'it')) check(`effetto ${effect.name}`, o.value, o.label, english.get(o.value)!);
        }
    }
    for (const item of [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as Array<{ name: string; rules?: unknown }>) {
        for (const c of getItemRuleChoices(item.rules)) {
            for (const o of c.options) check(`oggetto ${item.name}`, o, localizeChoiceValue(o, 'it', tOf('it')), localizeChoiceValue(o, 'en', tOf('en')));
        }
    }
    for (const form of getBattleForms()) {
        for (const c of form.choices) {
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
    readOtherMenus();
}, 600000);

describe('menu delle scelte in italiano', () => {
    it('nessuna voce o domanda resta in inglese', () => {
        expect(checked).toBeGreaterThan(30000);
        expect([...suspects.values()].sort()).toEqual([]);
    });

    it('SAME non tiene voci che nessun menu mostra più', () => {
        expect([...SAME].filter(name => !seenSame.has(name))).toEqual([]);
    });
});
