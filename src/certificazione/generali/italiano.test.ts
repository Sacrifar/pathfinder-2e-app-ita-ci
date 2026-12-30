import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { it as italiano } from '../../i18n/it';
import { dictionaryStrings, findViolations, flattenStrings, loadJsonStrings, type TextRule } from '../../i18n/glossarioLib';
import glossario from '../../i18n/glossario-vietati.json';
import * as dati from '../../data/pf2e-loader';
import * as traduzioni from '../../data/translations';
import { getDeities } from '../../data/deities';
import { DEITY_BLOCKS } from '../../data/deityTranslations';
import { classFeatureNamesIt } from '../../data/classFeatureNamesIt';
import { CLASS_FEATURE_DESCRIPTIONS_IT } from '../../data/classFeatureDescriptionsIt';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../../data/classSpecializationDescriptionsIt';
import { heritageDescriptionsIt } from '../../data/heritageDescriptionsIt';
import { ancestryDescriptionsIt } from '../../data/ancestryDescriptionsIt';
import { getEffectLibrary, effectNameIt } from '../../data/effectLibrary';
import { createEmptyCharacter } from '../../types/character';
import { localizeSpellDamage } from '../../utils/spellText';
import { TRAIT_IT, localizeTrait } from '../../utils/traitLabel';
import { describeSpeedEffect, formatSpeedLine, signedModifierValue } from '../../utils/speedLabel';
import * as piano from '../../utils/featPlanCache';
import { buildLevelSections } from '../../components/desktop/levelSections';
import { grezzi } from '../dati/grezzi';
import { verifica } from './noti';

const t = (k: string) => (italiano as Record<string, string>)[k] ?? k;
const normalizza = (s: string) => s.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
type Voce = { name: string; nameIt?: string; id: string; rawId?: string };

function collisioni(categoria: string, voci: Voce[]) {
    const gruppi = new Map<string, Map<string, string>>();
    for (const v of voci) {
        const nome = normalizza(v.nameIt || v.name);
        const gruppo = gruppi.get(nome) ?? new Map<string, string>();
        gruppo.set(v.rawId || v.id, v.name);
        gruppi.set(nome, gruppo);
    }
    return [...gruppi].filter(([, g]) => g.size > 1).map(([nome, gruppo]) =>
        categoria + ' ' + nome + ' ' + [...gruppo].map(([id, en]) => en + '/' + id).sort().join(', '));
}

// Il guardiano del glossario legge già dizionario e JSON. Qui si estende alle
// tabelle laterali e alle etichette visibili dei link, mai alle chiavi/alias.
function vietati() {
    const tabelle = { ...traduzioni, classFeatureNamesIt, CLASS_FEATURE_DESCRIPTIONS_IT,
        FOUNDRY_SPEC_DESCRIPTIONS_IT, heritageDescriptionsIt, ancestryDescriptionsIt,
        divinita: DEITY_BLOCKS.map(b => b.data), TRAIT_IT };
    const manuali = flattenStrings(tabelle, 'tabelle');
    // Le descrizioni grezze hanno distanze non ancora convertite. Sono già verificate
    // con tutte le regole dopo la conversione in glossarioVietati.test.ts.
    const extra = flattenStrings({ ...traduzioni, classFeatureNamesIt, TRAIT_IT }, 'tabelle');
    const errori = findViolations(extra, glossario.terms as TextRule[]).map(v => [v.key, v.rule, v.match].join(' '));
    const famiglie: TextRule[] = [{ id: 'famiglia', flags: 'giu', motivo: 'Glossario, altri termini e meccaniche',
        pattern: '\\b(?:negroman[tz]|dedicazion|runefabbr|contromagi|contraincantesim|contro-incantesim)\\p{L}*', testoDeiCollegamenti: true }];
    const tutte = [...manuali, ...dictionaryStrings(italiano), ...loadJsonStrings()];
    for (const v of findViolations(tutte, famiglie)) errori.push([v.file, v.key, v.match].join(' '));
    return errori;
}

function termini() {
    const danni = { fire: 'fuoco', cold: 'freddo', acid: 'acido', electricity: 'elettricità', sonic: 'sonoro',
        spirit: 'spirituale', vitality: 'vitalità', void: 'vuoto', force: 'forza', mental: 'mentale', poison: 'veleno',
        bludgeoning: 'contundente', piercing: 'perforante', slashing: 'tagliente', precision: 'precisione',
        bleed: 'sanguinamento', untyped: 'senza tipo' };
    const errori: string[] = [];
    for (const [k, atteso] of Object.entries(danni)) {
        const ui = normalizza(t('damage.' + k));
        const contenuto = localizeSpellDamage(k, 'it');
        if (ui !== atteso || contenuto !== atteso) errori.push([k, atteso, ui, contenuto].join(' / '));
    }
    const lotto = readFileSync('docs/GLOSSARIO-IT.md', 'utf8').split('\n').find(l => l.includes('**Tratti (lotto 3b,'))!;
    const oracolo = new Map([...lotto.matchAll(/([a-z-]+) = ([^;.(]+)/g)].map(m => [m[1], normalizza(m[2])]));
    expect(oracolo.size).toBeGreaterThan(30);
    for (const k of new Set([...oracolo.keys(), ...Object.keys(TRAIT_IT), ...Object.keys(italiano).filter(k => k.startsWith('traits.')).map(k => k.slice(7))])) {
        const atteso = oracolo.get(k);
        const ui = normalizza(localizeTrait(k, 'it', t));
        const contenuto = normalizza(TRAIT_IT[k] ?? ui);
        if (ui !== contenuto || (atteso && ui !== atteso)) errori.push([k, atteso, ui, contenuto].join(' / '));
    }
    return errori;
}

function titoli() {
    // Solo i dati d'ingresso sono sintetici. Il compositore è quello del Piano.
    const scelte = Object.entries(italiano).filter(([, s]) => /[.:]\s*$/.test(s)).map(([k, label]) => ({
        id: 'titolo-' + k, parentId: 'generale', level: 1, prompt: 'Scelta', label, value: '', options: [], select: () => createEmptyCharacter(),
    }));
    const spia = vi.spyOn(piano, 'getFeatPlanChoicesCached').mockReturnValue(scelte);
    try {
        const sezioni = buildLevelSections({ character: createEmptyCharacter(), t, language: 'it', getName: e => e.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedClass: undefined, selectedBackground: undefined,
            onOpenSelection: () => undefined, openChoiceModal: () => undefined });
        const righe = sezioni.flatMap(s => s.choices).filter(r => r.id.startsWith('titolo-'));
        expect(righe.length).toBe(scelte.length);
        expect(righe.length).toBeGreaterThan(10);
        return righe.filter(r => /[.:]\s*—/.test(r.label)).map(r => r.id + ' ' + r.label);
    } finally { spia.mockRestore(); }
}

const metri = (n: number) => String(n * 3 / 10).replace('.', ',') + ' m';
const tipi = { land: 'Terra', burrow: 'Scavo', climb: 'Scalata', fly: 'Volo', swim: 'Nuoto' };

function velocita() {
    const errori: string[] = [];
    const distanze = new Set([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
    for (const a of dati.getAncestries()) distanze.add(a.speed);
    for (const e of [...getEffectLibrary(), ...dati.getFeats()]) for (const r of e.rules ?? []) {
        if (r.key === 'BaseSpeed' && typeof r.value === 'number') distanze.add(r.value);
    }
    for (const n of distanze) for (const tipo of ['land', 'burrow', 'climb', 'fly', 'swim'] as const) {
        const m = metri(n);
        const voce = tipi[tipo] + ' ' + m;
        const terra = tipo === 'land' ? n : n === 25 ? 20 : 25;
        const riga = describeSpeedEffect(tipo, n, t, 'it', { prefix: 'Velocità' });
        const scheda = formatSpeedLine(terra, tipo === 'land' ? {} : { [tipo]: n }, t, 'it');
        const semplice = describeSpeedEffect(tipo, n, t, 'it');
        const linea = metri(terra) + (tipo === 'land' || !n ? '' : ', ' + voce);
        for (const [testo, atteso] of [[scheda, linea], [semplice, voce], [riga, 'Velocità ' + voce]]) {
            if (testo !== atteso) errori.push([tipo, n, atteso, testo].join(' / '));
        }
        for (const s of tipo === 'land' ? ['speed', 'all-speeds', 'land-speed'] : [tipo + '-speed']) {
            for (const segno of n === 0 ? [1] : [1, -1]) {
                const bonus = signedModifierValue(n * segno, [s], 'it');
                if (bonus !== (segno === 1 ? '+' : '-') + m) errori.push([s, n, m, bonus].join(' / '));
            }
        }
    }
    return errori;
}

afterEach(() => { vi.restoreAllMocks(); });
it('verifica lessico, nomi dopo la fusione, titoli del piano e velocità in metri', () => {
    const gruppi: Record<string, Voce[]> = {
        privilegi: grezzi('class-features').map(v => ({ id: v._id, name: v.name, nameIt: classFeatureNamesIt[v.name] })),
        ascendenza: grezzi('ancestry-features').map(v => ({ id: v._id, name: v.name, nameIt: traduzioni.ancestryFeatureTranslations[v.name]?.nameIt })),
        talenti: dati.getFeats(), incantesimi: dati.getSpells(), azioni: dati.getActions(), condizioni: dati.getConditions(),
        oggetti: [...dati.getWeapons(), ...dati.getArmor(), ...dati.getShields(), ...dati.getGear()],
        background: dati.getBackgrounds(), divinità: getDeities(), famigli: dati.getFamiliarAbilities(),
        effetti: getEffectLibrary().map(e => ({ ...e, nameIt: effectNameIt(e) })),
        stirpi: dati.getAncestries().map(e => ({ ...e, nameIt: traduzioni.ancestryTranslations[e.name]?.nameIt })),
        lignaggi: dati.getHeritages().map(e => ({ ...e, nameIt: traduzioni.heritageTranslations[e.name]?.nameIt })),
        classi: dati.getClasses().map(e => ({ ...e, nameIt: traduzioni.classTranslations[e.name]?.nameIt })),
    };
    const insieme = formatSpeedLine(25, { swim: 10, climb: 15, fly: 30, burrow: 5 }, t, 'it');
    expect(insieme).toBe('7,5 m, Nuoto 3 m, Scalata 4,5 m, Volo 9 m, Scavo 1,5 m');
    const nomi = Object.entries(gruppi).flatMap(([k, v]) => collisioni(k, v));
    const rotti = collisioni('prova', [{ id: 'a', name: 'A', nameIt: 'Copia' }, { id: 'b', name: 'B', nameIt: 'Copia' }]);
    expect(() => verifica('italiano', rotti)).toThrow('prova copia');
    verifica('italiano', [...nomi, ...termini(), ...titoli(), ...velocita(), ...vietati()]);
}, 60_000);
