// @vitest-environment happy-dom
/**
 * Audit K9, famiglia SCUDO (storici B144, B148, B150, B152): Durezza, PF, Soglia di Rottura e bonus alla CA dello stesso scudo in
 * Difesa ↔ «Opzioni scudo» ↔ stampa ↔ calcolo della CA (`getAC` / soglia usata per togliere il bonus) ↔ riga del catalogo.
 *
 * Si montano il pannello Difesa vero e la sua finestra «Opzioni scudo»; la stampa e' `buildPrintPage1`. L'«Equipaggiamento» (GearPanel) per lo scudo
 * non mostra ne' Durezza ne' PF: l'unico secondo posto dell'inventario e' il catalogo (`EquipmentBrowser`, `getCatalogShieldStats`).
 * Grezzo in audit-out/k9-shield.json.
 */
import { createElement } from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Character, EquippedItem } from '../types';
import type { CustomMaterial } from '../types/customMaterials';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from '../utils/customPack';
import { getShields } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { DefensePanel } from '../components/desktop/DefensePanel';
import { buildPrintPage1 } from '../utils/printSheet';
import { getAC } from '../utils/sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';
import { getCatalogShieldStats } from '../utils/shieldStats';
import { equipShieldFromInventory } from '../utils/defenseEquip';
import { buyDefenseCopy } from '../utils/sheetCharacterActions';
import { itemKey } from '../utils/equipmentInstance';
import { TAKE_COVER_TOGGLE } from '../utils/itemToggleStats';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import {
    Collector, changedCases, classifyFindings, findingLine, knownOnNonDiscriminating, pairDecl, type PairDecl,loadFixtureSubjects, mount, textOf, writeRaw, type Classified,
} from './k9ParityLib';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const collector = new Collector('shield');
let result: Classified;

/** Le coppie dichiarate della famiglia: ognuna deve avere almeno un confronto. Questa famiglia e' identica nelle due modalita' (dura pochi secondi) */
const SAME_SHIELD = 'getShieldDisplayStats da entrambi i lati (anche «Opzioni scudo», con getShieldDraftStats): scatta se un lettore si stacca (B150)';
const PAIRS: PairDecl[] = [
    pairDecl('scudo:presenza Difesa↔stampa', 'guardia', 'lo stesso scudo equipaggiato'),
    pairDecl('scudo:durezza Difesa↔stampa', 'guardia', SAME_SHIELD),
    pairDecl('scudo:PF massimi Difesa↔stampa', 'guardia', SAME_SHIELD),
    pairDecl('scudo:durezza Difesa↔Opzioni scudo', 'guardia', SAME_SHIELD),
    pairDecl('scudo:PF Difesa↔Opzioni scudo', 'guardia', SAME_SHIELD),
    pairDecl('scudo:soglia di rottura Difesa↔stampa', 'guardia', SAME_SHIELD),
    pairDecl('scudo:soglia di rottura Difesa↔calcolo della CA', 'guardia', 'la CA legge la soglia di getShieldDisplayStats: scatta se un lettore si stacca (K9-03)'),
    pairDecl('scudo:bonus di Alzare lo Scudo Difesa↔CA', 'guardia', 'getRaisedShieldAcBonus da entrambi i lati: scatta se un lettore si stacca (K9-02)'),
    pairDecl('scudo:riga di catalogo↔scheda', 'discrimina', 'getCatalogShieldStats e getShieldDisplayStats sono due calcoli'),
];

const acOf = (c: Character): number => getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));

/** PF attuali dello scudo equipaggiato (stesso campo che il pannello aggiorna con i pulsanti dei danni) */
const withShieldHp = (c: Character, currentHp: number, raised: boolean): Character => ({ ...c, shieldState: { ...(c.shieldState ?? {}), currentHp, raised } as Character['shieldState'] });

/** Uno scudo del catalogo su un Guerriero di prova, con le rune / il materiale dati */
function shieldBearer(shieldName: string, patch?: (entry: EquippedItem) => EquippedItem): Character {
    const shield = getShields().find(s => s.name === shieldName);
    if (!shield) throw new Error(`scudo assente dai dati: ${shieldName}`);
    const base = recalculateCharacter({ ...createEmptyCharacter(), id: 'k9-scudo', name: 'K9 scudo', level: 12, classId: getClassIdByName('Fighter')!, abilityScores: { str: 18, dex: 14, con: 14, int: 10, wis: 12, cha: 10 } });
    // come «Aggiungi gratis» del pannello Difesa: prima la voce in inventario, poi si equipaggia proprio quella
    const added = buyDefenseCopy(base, shield, 'shield', false);
    if (!added) throw new Error(`scudo non aggiunto: ${shieldName}`);
    const equipped = equipShieldFromInventory(added.character, shield, added.entryKey);
    if (!patch) return recalculateCharacter(equipped);
    let patched = 0;
    const equipment = (equipped.equipment ?? []).map(e => (itemKey(e) === added.entryKey ? (patched++, patch(e)) : e));
    if (patched !== 1) throw new Error(`voce dello scudo non trovata: ${shieldName}`);
    return recalculateCharacter({ ...equipped, equipment });
}

/** Lo stesso portatore, Taumaturgo con lo scudo come primo implemento */
const thaumaturge = (shieldName: string): Character => recalculateCharacter({
    ...shieldBearer(shieldName), classId: getClassIdByName('Thaumaturge')!, thaumaturgeImplements: { implements: ['shield', 'amulet'], esotericaPool: 0 },
} as Character);

/**
 * Lo scudo in mano è un implemento, letto qui dalla scheda e non dalla funzione dell'app. Class feature Shield (Thaumaturge): «If your shield implement would
 * be reduced to 0 Hit Points, it's instead reduced to 1 Hit Point, its circumstance bonus to AC when you Raise a Shield is reduced by 1 (this can't reduce
 * the bonus below 0)»; «You can choose only shields with a Bulk of 1 or less as an implement». Il secondo implemento arriva al 5°, il terzo al 15°.
 */
function isShieldImplement(character: Character): boolean {
    const at = character.classId === getClassIdByName('Thaumaturge') ? (character.thaumaturgeImplements?.implements ?? []).indexOf('shield') : -1;
    const bulk = getShields().find(s => s.id === character.equippedShield)?.bulk ?? Infinity;
    return at >= 0 && character.level >= [1, 5, 15][at] && bulk <= 1;
}

/** Scudi costruiti in memoria: liscio, specifico con runa incorporata, runa di rinforzo, materiale, materiale personalizzato con soglia propria */
const BUILT: Array<{ name: string; build: () => Character }> = [
    { name: 'memoria:Steel Shield', build: () => shieldBearer('Steel Shield') },
    { name: 'memoria:Buckler', build: () => shieldBearer('Buckler') },
    { name: 'memoria:Tower Shield', build: () => shieldBearer('Tower Shield') },
    // Taumaturgo: implemento +2 -> +1, implemento +1 -> 0, e uno scudo troppo ingombrante per essere un implemento
    { name: 'memoria:Taumaturgo, Steel Shield implemento', build: () => thaumaturge('Steel Shield') },
    { name: 'memoria:Taumaturgo, Buckler implemento', build: () => thaumaturge('Buckler') },
    { name: 'memoria:Taumaturgo, Tower Shield', build: () => thaumaturge('Tower Shield') },
    { name: 'memoria:Steel Shield + runa di rinforzo 3', build: () => shieldBearer('Steel Shield', e => ({ ...e, runes: { reinforcingRune: 3 } as EquippedItem['runes'] })) },
    { name: 'memoria:Sturdy Shield (Greater)', build: () => shieldBearer('Sturdy Shield (Greater)') },
    { name: 'memoria:Steel Shield adamantio', build: () => shieldBearer('Steel Shield', e => ({ ...e, customization: { material: 'adamantine', materialGrade: 'high' } as EquippedItem['customization'] })) },
    { name: 'memoria:Steel Shield con override', build: () => shieldBearer('Steel Shield', e => ({ ...e, customization: { hardnessOverride: 9, maxHPOverride: 70 } as EquippedItem['customization'] })) },
    // materiale di un Custom Pack con Soglia di Rottura PROPRIA (18 su 30 PF, non la meta')
    { name: 'memoria:Steel Shield materiale personalizzato', build: () => shieldBearer('Steel Shield', e => ({ ...e, customization: { material: HOMEBREW.id, materialGrade: 'low' } as EquippedItem['customization'] })) },
];

const HOMEBREW: CustomMaterial = {
    id: 'custom:k9-lega', name: 'K9 Alloy', nameIt: 'Lega K9', description: 'Audit.', descriptionIt: 'Audit.', traits: [], level: 8, rarity: 'rare',
    grades: { low: { minLevel: 8, priceGp: 100, pricePerBulkGp: 10, hardness: 5, hp: 30, bt: 18 } },
};

/** I numeri dello scudo letti dalla carta del pannello Difesa */
interface PanelShield { hardness: string; hp: string; maxHp: string; bt: string; raisedBonus: string; broken: boolean }

function readPanel(el: HTMLElement): PanelShield | null {
    const section = el.querySelector('.shield-hp-section');
    if (!section) return null;
    const hp = /(\d+)\s*\/\s*(\d+)/.exec(textOf(section.querySelector('.shield-hp-header span')));
    const bt = /(\d+)/.exec(textOf(section.querySelector('.broken-threshold')));
    const slot = section.closest('.equipment-slot')!;
    // la Durezza e' il numero accanto all'icona nell'intestazione dello slot, prima dei distintivi
    const stats = slot.querySelector('.slot-header .slot-stats');
    const hardness = /\d+/.exec(Array.from(stats?.childNodes ?? []).filter(n => !(n as Element).classList?.contains('raised-badge')).map(n => n.textContent ?? '').join(' '));
    // il distintivo «+N CA» c'e' solo a scudo alzato
    const bonus = Array.from(slot.querySelectorAll('.slot-header .raised-badge')).map(b => /^\+(\d+)\s*(?:CA|AC)$/.exec(textOf(b))?.[1]).find(Boolean);
    return {
        hardness: hardness?.[0] ?? '(assente)', hp: hp?.[1] ?? '(assente)', maxHp: hp?.[2] ?? '(assente)', bt: bt?.[1] ?? '(assente)',
        raisedBonus: bonus ?? '(non alzato)', broken: !!slot.querySelector('.status-badge.broken, .status-badge.destroyed'),
    };
}

async function compareShield(character: Character, subject: string, variant: string): Promise<boolean> {
    const view = await mount('it', createElement(DefensePanel, { character, ac: acOf(character), onCharacterUpdate: () => { /* sola lettura */ } }));
    try {
        const panel = readPanel(view.el);
        const printed = buildPrintPage1(character, 'it').ac.shield;
        if (!panel) {
            collector.same('(nessuno scudo)', printed ? `${printed.name} Durezza ${printed.hardness}` : '(nessuno scudo)', { pair: 'scudo:presenza Difesa↔stampa', subject, variant, item: 'scudo' });
            return false;
        }
        const id = { subject, variant, item: 'scudo' };
        collector.same(panel.hardness, String(printed?.hardness ?? '(assente)'), { ...id, pair: 'scudo:durezza Difesa↔stampa' });
        collector.same(panel.maxHp, String(printed?.maxHp ?? '(assente)'), { ...id, pair: 'scudo:PF massimi Difesa↔stampa' });
        collector.same(panel.bt, String(printed?.breakThreshold ?? '(assente)'), { ...id, pair: 'scudo:soglia di rottura Difesa↔stampa' });

        // La soglia che il pannello DICE e il comportamento della CA: scudo alzato, 1 PF sopra la soglia dà il bonus; alla soglia niente, o un punto in
        // meno se è lo scudo implemento
        const bt = Number(panel.bt);
        const lowered = acOf(withShieldHp(character, Number(panel.maxHp), false));
        const above = acOf(withShieldHp(character, bt + 1, true)) - lowered;
        const atThreshold = acOf(withShieldHp(character, bt, true)) - lowered;
        const broken = isShieldImplement(character) ? Math.max(0, above - 1) : 0;
        collector.check(above > 0 && atThreshold === broken, {
            ...id, pair: 'scudo:soglia di rottura Difesa↔calcolo della CA',
            shown: `soglia ${bt}: bonus sopra, ${broken || 'niente'} alla soglia`, used: `bonus alla CA a ${bt + 1} PF ${above}, a ${bt} PF ${atThreshold}`,
        });
        if (panel.raisedBonus !== '(non alzato)') {
            collector.same(panel.raisedBonus, String(Number(panel.hp) > bt ? above : atThreshold), { ...id, pair: 'scudo:bonus di Alzare lo Scudo Difesa↔CA' });
        }

        // «Opzioni scudo»: due voci, «PF attuali: x / max» e «Durezza: n»
        const options = view.el.querySelector('.shield-hp-section')?.closest('.equipment-slot')?.querySelector<HTMLButtonElement>('button.options-btn');
        if (options) {
            await view.click(options);
            const [hpRow, hardnessRow] = Array.from(document.querySelectorAll('.shield-stats-grid .shield-stat .stat-value')).map(textOf);
            const modalHp = /(\d+)\s*\/\s*(\d+)/.exec(hpRow ?? '');
            collector.same(panel.hardness, hardnessRow ?? '(assente)', { ...id, pair: 'scudo:durezza Difesa↔Opzioni scudo' });
            collector.same(`${panel.hp}/${panel.maxHp}`, modalHp ? `${modalHp[1]}/${modalHp[2]}` : '(assente)', { ...id, pair: 'scudo:PF Difesa↔Opzioni scudo' });
        }
        return true;
    } finally {
        await view.unmount();
    }
}

describe('audit K9: Scudo, Difesa ↔ Opzioni scudo ↔ stampa ↔ CA ↔ catalogo', () => {
    let withShield = 0;
    beforeAll(async () => {
        await loadContentTranslations();
        resetCustomPackCache();
        setCustomPack({ ...emptyCustomPack(), materials: [HOMEBREW] });
    });
    afterAll(() => {
        // isolate:false: il pacchetto di prova non deve restare agli altri file
        localStorage.clear();
        resetCustomPackCache();
        if (result) writeRaw(collector, result, PAIRS, { subjectsWithShield: withShield });
    });

    it('scudi delle fixture e costruiti in memoria, intatti, danneggiati alla soglia e distrutti', async () => {
        const subjects = [...loadFixtureSubjects().subjects.map(s => ({ name: s.name, build: s.build })), ...BUILT];
        for (const s of subjects) {
            const character = s.build();
            if (!character.equippedShield) continue;
            if (!await compareShield(character, s.name, 'base')) continue;
            withShield++;
            const maxHp = buildPrintPage1(character, 'it').ac.shield?.maxHp ?? 0;
            await compareShield(recalculateCharacter(withShieldHp(character, maxHp, true)), s.name, 'alzato');
            if (!s.name.startsWith('memoria:')) continue;
            if (s.name === 'memoria:Tower Shield') {
                await compareShield(recalculateCharacter({ ...withShieldHp(character, maxHp, true), activeToggles: [...(character.activeToggles ?? []), TAKE_COVER_TOGGLE] }), s.name, 'al-riparo');
            }
            await compareShield(recalculateCharacter(withShieldHp(character, Math.floor(maxHp / 2), true)), s.name, 'danneggiato-alla-soglia');
        }
        expect(withShield).toBeGreaterThan(8);
    }, 600_000);

    it('catalogo ↔ scheda: lo scudo appena equipaggiato dal catalogo ha Durezza e PF della sua riga di catalogo', () => {
        for (const shield of getShields()) {
            if ((shield as { temporary?: boolean }).temporary) continue;
            const character = shieldBearer(shield.name);
            if (character.equippedShield !== shield.id) continue;
            const catalog = getCatalogShieldStats(shield);
            const printed = buildPrintPage1(character, 'en').ac.shield;
            collector.same(`Durezza ${catalog.hardness}, PF ${catalog.maxHp}, soglia ${catalog.brokenThreshold}`,
                `Durezza ${printed?.hardness}, PF ${printed?.maxHp}, soglia ${printed?.breakThreshold}`,
                { pair: 'scudo:riga di catalogo↔scheda', subject: shield.name, variant: 'base', item: 'scudo' });
        }
        expect(collector.compared.get('scudo:riga di catalogo↔scheda') ?? 0).toBeGreaterThan(50);
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Parity.known.ts (difetto) o nelle eccezioni (voluta): una differenza nuova e\' rossa', () => {
        result = classifyFindings('shield', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente (difetto corretto: togliere la riga)', () => {
        const r = classifyFindings('shield', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.staleKnown).toEqual([]);
        expect(r.staleExceptions).toEqual([]);
    });

    it('ogni riga nota ha esattamente i casi di KNOWN_CASES, e sta su coppie che discriminano', () => {
        const r = classifyFindings('shield', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(changedCases(r, KNOWN_CASES), 'di piu\' = difetto nuovo sotto una riga nota; di meno = corretto in parte, aggiorna KNOWN_CASES').toEqual([]);
        expect(knownOnNonDiscriminating(r, PAIRS)).toEqual([]);
    });
});
