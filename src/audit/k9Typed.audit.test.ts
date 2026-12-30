// @vitest-environment happy-dom
/**
 * Audit K9, estensione G4 (docs/report/confronto-audit-bug.md, A8 = B734): il tipo di danno SCRITTO A MANO dal giocatore.
 *
 * Le coppie dei Colpi (k9Strikes) normalizzano le parole italiane nel tipo inglese su tutti e due i lati (`canonicalType`): con «tagliente» passato
 * cosi' com'e' al tiro non vedrebbero niente. Qui il confronto e' col valore GREZZO, e l'atteso e' scritto a mano nella variante (k9Variants.ts).
 *  - Strato 1 (schede della modalita'): ogni tipo di danno che la vista del tiro porta e la parola che la carta mostra.
 *  - Strato 2 (pannello vero): il `damageType` che il pannello consegna alla finestra dei dadi, quello del tiro e la parola nell'etichetta del tiro.
 */
import { createElement, useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, EquippedItem, WeaponCustomization } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { WeaponsPanel } from '../components/desktop/WeaponsPanel';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { buildWeaponStrikeViews } from '../utils/weaponStrikeView';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { activeElementalDice } from '../utils/conditionalDamage';
import { itemKey } from '../utils/equipmentInstance';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { en } from '../i18n/en';
import {
    AUDIT_FULL, CANONICAL_TYPES, Collector, changedCases, classifyFindings, findingLine, fixture, knownOnNonDiscriminating, loadFixtureSubjects, mount, pairDecl, pureSubjects, textOf, writeRaw,
    type Classified, type PairDecl,
} from './k9ParityLib';
import { TYPED_DAMAGE_VARIANTS, TYPED_EXTRA_FLAT, type TypedDamageVariant } from './k9Variants';
import { EXT_EXCEPTIONS, EXT_KNOWN, EXT_KNOWN_CASES } from './k9Ext.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const tEn = (key: string): string => (en as Record<string, string>)[key] || key;
const collector = new Collector('typed');
let result: Classified;

const PAIRS: PairDecl[] = [
    pairDecl('scritto:tipi della vista del tiro', 'guardia', 'i tipi che la vista porta accanto al base (dadi e piatti tipizzati): scatta se un testo non riconosciuto vi finisce; nessuna prova di B734 l\'ha fatta rossa'),
    pairDecl('scritto:un extra dello stesso tipo sta nel totale', 'discrimina', 'strikeDamageSources decide se il piatto extra e\' dello stesso tipo del Colpo: l\'atteso e\' scritto a mano'),
    pairDecl('scritto:carta mostra il tipo atteso', 'discrimina', 'damageBreakdown decide il tipo della carta: l\'atteso e\' la parola scritta a mano nella variante, letta in inglese'),
    pairDecl('scritto:damageType consegnato alla finestra dei dadi', 'discrimina', 'il valore e\' deciso da WeaponsPanel.handleOpenWeaponDiceBox: atteso scritto a mano'),
    pairDecl('scritto:damageType del tiro del danno', 'guardia', 'il tiro porta i dati consegnati alla finestra: scatta se la finestra li riscrive'),
    pairDecl('scritto:etichetta del tiro del danno', 'guardia', 'l\'etichetta localizza il damageType consegnato, in inglese: scatta con lui o se l\'etichetta ne usa un altro'),
];

/**
 * Il testo inglese dice il tipo atteso e, se la parola scritta a mano non e' quella attesa, non la ripete: l'extra piatto «+3 slashing» della
 * variante scriverebbe «slashing» anche accanto a un tipo di base rimasto grezzo
 */
const saysExpected = (text: string, v: TypedDamageVariant): boolean =>
    v.shownInEnglish.test(text) && (v.expected === v.written || !text.toLowerCase().includes(v.written.trim().toLowerCase()));

/** Le armi impugnate che la variante ha riscritto, con la loro chiave */
const rewritten = (c: Character, v: TypedDamageVariant): Set<string> => new Set((c.equipment ?? [])
    .filter(e => (e.customization as WeaponCustomization | undefined)?.customDamageType === v.written).map(e => itemKey(e)));

function comparePure(character: Character, v: TypedDamageVariant, subject: string): void {
    const mine = rewritten(character, v);
    for (const item of getEquippedStrikeItems(character, getWeapons())) {
        const entry = item as unknown as EquippedItem;
        if (!mine.has(itemKey(entry))) continue;
        const line = getStrikeLine(character, item, { language: 'en', t: tEn });
        if (line.inactive) continue;
        const { view } = buildWeaponStrikeViews(character, item.weaponData, entry, item.isTwoHanded, r => activeElementalDice(r, character.activeConditionalDamage, itemKey(entry)));
        const id = { subject, variant: v.name, item: `${item.weaponData.name}|${itemKey(entry)}` };
        const carried = [
            ...(view.diceGroupTypes ?? []), ...(view.extraTypedDice ?? []).map(d => d.damageType),
            ...(view.extraTypedDamage ?? []).map(d => d.damageType), ...(view.labelTypedDamage ?? []).map(d => d.damageType),
        ].filter((type): type is string => !!type);
        const odd = [...new Set(carried.filter(type => !CANONICAL_TYPES.includes(type) && type !== v.expected))];
        collector.check(odd.length === 0, { ...id, pair: 'scritto:tipi della vista del tiro', shown: v.expected, used: odd.join(', ') });
        collector.check(saysExpected(line.damageText, v), { ...id, pair: 'scritto:carta mostra il tipo atteso', shown: line.damageText, used: v.expected });
        if (v.expected === TYPED_EXTRA_FLAT.damageType) {
            const apart = (view.extraTypedDamage ?? []).filter(d => d.damageType === v.expected);
            const inTotal = (view.labelTypedDamage ?? []).some(d => d.damageType === v.expected && d.value === Number(TYPED_EXTRA_FLAT.amount));
            collector.check(apart.length === 0 && inTotal, { ...id, pair: 'scritto:un extra dello stesso tipo sta nel totale', shown: `+${TYPED_EXTRA_FLAT.amount} ${v.expected} nel totale`, used: apart.length ? `a parte: ${apart.map(d => `${d.value} ${d.damageType}`).join(', ')}` : 'non nel totale' });
        }
    }
}

function Harness({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    return createElement('div', null,
        createElement(WeaponsPanel, { character, onCharacterUpdate: (next: Character) => setCharacter(recalculateCharacter(next)) }),
        createElement(GlobalDiceDisplay));
}

async function compareDom(character: Character, v: TypedDamageVariant, subject: string): Promise<number> {
    const mine = rewritten(character, v);
    // in inglese: in italiano il testo grezzo «tagliente» darebbe la stessa etichetta di quello giusto
    const view = await mount('en', createElement(Harness, { initial: character }));
    let seen = 0;
    try {
        const count = view.el.querySelectorAll('.weapon-card').length;
        for (let index = 0; index < count; index++) {
            const card = view.el.querySelectorAll('.weapon-card')[index];
            if (card.classList.contains('granted-inactive')) continue;
            await view.click(card.querySelector('.main-attack'));
            const handed = view.api().pendingWeaponData;
            if (!handed?.scopeKey || !mine.has(handed.scopeKey)) continue;
            seen++;
            const id = { subject, variant: v.name, item: `${textOf(card.querySelector('.weapon-name'))}|${handed.scopeKey}` };
            collector.same(v.expected, String(handed.damageType), { ...id, pair: 'scritto:damageType consegnato alla finestra dei dadi' });
            const before = view.api().rolls.length;
            await view.click(view.el.querySelectorAll('.weapon-actions-grid .weapon-action-btn')[3]);
            const roll = view.api().rolls[view.api().rolls.length - 1];
            if (view.api().rolls.length <= before || !roll.weaponData) throw new Error(`K9 scritto: il pulsante del danno non ha tirato (${id.item})`);
            collector.same(v.expected, String(roll.weaponData.damageType), { ...id, pair: 'scritto:damageType del tiro del danno' });
            collector.check(saysExpected(roll.label, v), { ...id, pair: 'scritto:etichetta del tiro del danno', shown: v.expected, used: roll.label });
        }
    } finally {
        await view.unmount();
    }
    return seen;
}

/** Pannello vero: nella modalita' normale una scheda con un'arma da mischia e una da fuoco, di tipi di base diversi */
const DOM_SUBJECTS = AUDIT_FULL ? ['Q18c-ranger-pistola-pugnale-L8', 'Q01-guerriero-arsenale-L12', 'Q19a-spadaccino-panache-L16'] : ['Q18c-ranger-pistola-pugnale-L8'];

describe(`audit K9: tipo di danno scritto a mano (${AUDIT_FULL ? 'completa' : 'normale'})`, () => {
    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS); });

    it('funzioni pure: tipi della vista del tiro e della carta sulle schede della modalita\'', () => {
        for (const s of pureSubjects(loadFixtureSubjects().subjects)) {
            const character = s.build();
            for (const v of TYPED_DAMAGE_VARIANTS) {
                const next = v.apply(character);
                if (next) comparePure(next, v, s.name);
            }
        }
        expect(collector.compared.get('scritto:tipi della vista del tiro') ?? 0).toBeGreaterThan(20);
    }, 600_000);

    it('pannello vero: il tipo consegnato alla finestra dei dadi e quello del tiro', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        for (const name of DOM_SUBJECTS) {
            for (const v of TYPED_DAMAGE_VARIANTS) {
                const next = v.apply(fixture(name));
                expect(next, `${name}: la variante «${v.name}» non cambia niente`).toBeDefined();
                expect(await compareDom(next!, v, name), `${name}, ${v.name}: nessuna carta con il tipo scritto`).toBeGreaterThan(0);
            }
        }
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Ext.known.ts, nessuna riga e\' superata e i casi sono quelli di EXT_KNOWN_CASES', () => {
        result = classifyFindings('typed', collector.findings, EXT_KNOWN, EXT_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
        expect(result.staleKnown).toEqual([]);
        expect(result.staleExceptions).toEqual([]);
        expect(changedCases(result, EXT_KNOWN_CASES)).toEqual([]);
        expect(knownOnNonDiscriminating(result, PAIRS)).toEqual([]);
    });
});
