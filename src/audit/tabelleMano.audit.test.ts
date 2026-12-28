// @vitest-environment happy-dom
// Audit «tabelle scritte a mano» (gruppo G6 del confronto audit-bug: A7, C6, C7, C14). Gira con `npm run audit:effects`. Le finestre si
// montano e si leggono come le legge il giocatore. Un difetto aperto sta in tabelleRicalcolo.known.ts col numero di casi (confronto `!==`):
// un caso nuovo, anche sotto una riga nota, è rosso; una riga corretta diventa vecchia e va tolta. Il riepilogo va in $AUDIT_OUT/tabelle-mano.json.
import React, { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { data } from '../data/generated/pf2e-data.generated.js';
import equipmentIt from '../data/i18n/equipment.it.json';
import { getArmor, getFeats, getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { SHIELD_PROPERTY_RUNES } from '../data/shieldRunes';
import { ALL_MATERIALS } from '../data/weaponMaterials';
import { LanguageProvider } from '../hooks/useLanguage';
import { WeaponOptionsModal } from '../components/desktop/WeaponOptionsModal';
import { ArmorOptionsModal } from '../components/desktop/ArmorOptionsModal';
import { ShieldOptionsModal } from '../components/desktop/ShieldOptionsModal';
import { WerecreatureArchetypeModal } from '../components/desktop/WerecreatureArchetypeModal';
import { WERECREATURE_TYPES, changeShape, setArchetypeType, type WerecreatureType } from '../utils/werecreatureArchetype';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getMaterialUpgradeCost, type MaterialItemContext } from '../utils/materialCost';
import { defaultOfficialGrade } from '../data/materialPrices';
import { metersToFeet } from '../utils/formatDistance';
import { selectableEquipmentEntries } from '../utils/equipmentSelection';
import { categoriaDaUsage, confrontaBasi, confrontaNumeri, movimentiDiversi, nomeDiCatalogo, offerteSenzaCatalogo, prezzoInOro, runeFuoriPosto, velocitaDaRighe, NESSUNA, type RunaDiCatalogo, type RunaDiTabella, type Velocita } from './tabelleManoLib';
import { changedCases, ratchet } from './ruleFieldsLib';
import { KNOWN_CASES, MATERIALI_GRATIS, MATERIALI_SENZA_PREZZO, RUNE_BASI_DIVERSE, RUNE_NUMERI_DIVERSI, RUNE_OFFERTE_SENZA_CATALOGO, RUNE_SENZA_CATALOGO, RUNE_SENZA_PREZZO, RUNE_TROVATE_PER_NOME, VELOCITA_DIVERSE } from './tabelleRicalcolo.known';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const OUT = process.env.AUDIT_OUT ?? path.resolve('audit-out');
/** Il testo che il giocatore deve leggere al posto del prezzo. Scritto qui e non preso dal dizionario: «Standard» rimesso lì passerebbe */
const SENZA_PREZZO = 'prezzo non indicato';

beforeAll(() => {
    localStorage.setItem('pf2e-language', 'it');
    for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation(() => {});
});
const summary: Record<string, unknown> = {};
afterAll(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'tabelle-mano.json'), JSON.stringify(summary, null, 1));
});

async function mounted<T>(node: React.ReactElement, run: (box: HTMLElement) => Promise<T> | T): Promise<T> {
    const box = document.createElement('div');
    document.body.appendChild(box);
    const root = createRoot(box);
    await act(async () => { root.render(h(LanguageProvider, null, node)); });
    try {
        return await run(document.body);
    } finally {
        await act(async () => { root.unmount(); });
        document.body.innerHTML = '';
    }
}

async function choose(select: HTMLSelectElement, value: string): Promise<void> {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
}

const rich = (): Character => ({ ...createEmptyCharacter(), level: 20, currency: { cp: 0, sp: 0, gp: 1_000_000, pp: 0 } } as Character);

// ------------------------------------------------------------------ materiali (A7, C6)

/** Una finestra delle opzioni su un oggetto liscio: `nome` finisce nelle righe degli elenchi */
interface Finestra { nome: string; oggetto: MaterialItemContext; potenziamentoIncluso?: number; node: () => React.ReactElement }
const noop = () => {};
const entry = (item: { id: string; name: string; bulk: number }): EquippedItem => ({ id: item.id, instanceId: 'audit', name: item.name, bulk: item.bulk, runes: {} } as unknown as EquippedItem);
const named = <T extends { name: string }>(list: T[], name: string): T => {
    const found = list.find(x => x.name === name);
    if (!found) throw new Error(`oggetto di prova assente: ${name}`);
    return found;
};

function windows(): Finestra[] {
    const weapon = named(getWeapons(), 'Longsword');
    const shield = named(getShields(), 'Steel Shield');
    // una armatura per ogni gruppo: il gruppo decide quali materiali si offrono
    const grouped = getArmor().filter(a => a.group);
    const armors = [...new Map(grouped.map(a => [a.group, a])).values()].map(armor => {
        // A mythic +4 has no paid potency upgrade. Keep its group in the sample.
        if (armor.baseRunes?.potencyRune !== 4) return armor;
        const replacement = grouped.find(a => a.group === armor.group && !a.baseRunes?.potencyRune);
        if (!replacement) throw new Error(`manca un'armatura senza potenziamento: ${armor.group}`);
        return replacement;
    });
    return [
        { nome: 'arma', oggetto: { kind: 'weapon', bulk: weapon.bulk, basePrice: weapon.priceGp }, node: () => h(WeaponOptionsModal, { character: rich(), weapon, equippedWeapon: entry(weapon), onClose: noop, onSave: noop, onBuyRunes: noop }) },
        { nome: 'scudo', oggetto: { kind: 'shield', bulk: shield.bulk, basePrice: shield.priceGp, itemName: shield.name }, node: () => h(ShieldOptionsModal, { character: rich(), shield, equippedShield: entry(shield), onClose: noop, onSave: noop, onBuyRunes: noop }) },
        ...armors.map(armor => ({ nome: `armatura ${armor.group}`, potenziamentoIncluso: armor.baseRunes?.potencyRune, oggetto: { kind: 'armor' as const, bulk: armor.bulk, basePrice: armor.priceGp }, node: () => h(ArmorOptionsModal, { character: rich(), armor, equippedArmor: entry(armor), onClose: noop, onSave: noop, onBuyRunes: noop }) })),
    ];
}

const selects = (box: HTMLElement) => [...box.querySelectorAll('select')];
const materialSelect = (box: HTMLElement) => {
    const found = selects(box).find(s => [...s.options].some(o => o.value === 'adamantine'));
    if (!found) throw new Error('menù del materiale non trovato');
    return found;
};
const buyButton = (box: HTMLElement) => {
    const button = box.querySelector<HTMLButtonElement>('button.buy-btn');
    if (!button) throw new Error('pulsante «Compra» non trovato');
    const cost = /\(([\d.,\s]+)\s*mo\)/.exec(button.textContent ?? '');
    if (!cost) throw new Error(`prezzo non leggibile in «${button.textContent}»`);
    return { enabled: !button.disabled, cost: Number(cost[1].replace(/[.\s]/g, '').replace(',', '.')) };
};

/** Prezzi indipendenti dalla finestra e da runePrice. Verifica anche i gradi già compresi prima di provare i materiali. */
async function pickPaidRune(box: HTMLElement, sample: Finestra): Promise<number> {
    const kind = sample.oggetto.kind;
    const prices = kind === 'armor' ? [0, 160, 1060, 20560, 70000] : kind === 'shield' ? [0, 75] : [0, 35];
    const included = sample.potenziamentoIncluso ?? 0;
    const select = selects(box).find(s => [...s.options].some(o => o.value === '1'));
    if (!select) throw new Error(`menù delle rune assente: ${sample.nome}`);
    for (let grade = 1; grade <= included + 1; grade++) {
        await choose(select, String(grade));
        const cost = Math.max(0, prices[grade] - prices[included]);
        expect(buyButton(box), `${sample.nome}, grado ${grade}`).toEqual({ cost, enabled: cost > 0 });
        if (cost > 0) return cost;
    }
    throw new Error(`nessuna runa a pagamento trovata: ${sample.nome}`);
}

interface Offerta { finestra: string; id: string; etichetta: string; prezzo: number; compraConRuna?: { enabled: boolean; cost: number; soloRuna: number } }
const offers: Offerta[] = [];

describe('materiali offerti nelle finestre delle opzioni (A7, C6)', () => {
    beforeAll(async () => {
        for (const window_ of windows()) {
            await mounted(window_.node(), async box => {
                const options = [...materialSelect(box).options].filter(o => o.value !== 'none').map(o => ({ id: o.value, etichetta: (o.textContent ?? '').trim() }));
                const soloRuna = await pickPaidRune(box, window_);
                for (const { id, etichetta } of options) {
                    await choose(materialSelect(box), id);
                    offers.push({ finestra: window_.nome, id, etichetta, prezzo: getMaterialUpgradeCost(undefined, id, { ...window_.oggetto, newGrade: defaultOfficialGrade(id, rich().level, window_.oggetto.kind!, window_.oggetto.itemName) }), compraConRuna: { ...buyButton(box), soloRuna } });
                }
            });
        }
        summary.materiali = offers;
    }, 120_000);

    it('il campione è sensato: arma, scudo e armature di più gruppi (con e senza legno), con materiali a pagamento e senza prezzo', () => {
        const names = new Set(offers.map(o => o.finestra));
        expect([names.has('arma'), names.has('scudo'), names.has('armatura wood'), names.size >= 5]).toEqual([true, true, true, true]);
        expect(offers.some(o => o.id === 'duskwood' && o.finestra === 'armatura wood')).toBe(true);
        expect(offers.filter(o => o.prezzo > 0).length).toBeGreaterThan(20);
        expect(offers.filter(o => o.prezzo === 0).length).toBeGreaterThan(0);
    });

    it('un materiale a pagamento aggiunge il suo prezzo a «Compra»', () => {
        const wrong = offers.filter(o => o.prezzo > 0 && o.compraConRuna!.cost !== o.compraConRuna!.soloRuna + o.prezzo);
        expect(wrong.map(o => `${o.finestra} ${o.id}: ${o.compraConRuna!.cost} invece di ${o.compraConRuna!.soloRuna} + ${o.prezzo}`)).toEqual([]);
    });

    it('i materiali senza prezzo sono quelli dichiarati', () => {
        const free = [...new Set(offers.filter(o => o.prezzo === 0).map(o => o.id))];
        const { unregistered, stale } = ratchet(free, MATERIALI_SENZA_PREZZO);
        expect(unregistered, 'materiali offerti senza un prezzo e non dichiarati: dagli il prezzo o dichiarali').toEqual([]);
        expect(stale, 'dichiarati senza prezzo ma ora col prezzo (o non più offerti): togli la riga').toEqual([]);
    });

    it('senza prezzo l\'etichetta lo dice («prezzo non indicato»), e non mostra monete (A7)', () => {
        const wrong = offers.filter(o => o.prezzo === 0 && (!o.etichetta.includes(SENZA_PREZZO) || /\d\s*mo\b/.test(o.etichetta)));
        expect(wrong.map(o => `${o.finestra}: «${o.etichetta}»`)).toEqual([]);
    });

    it('col prezzo l\'etichetta mostra le monete e non dice «prezzo non indicato»', () => {
        const wrong = offers.filter(o => o.prezzo > 0 && (o.etichetta.includes(SENZA_PREZZO) || !/\d\s*mo\b/.test(o.etichetta)));
        expect(wrong.map(o => `${o.finestra}: «${o.etichetta}»`)).toEqual([]);
    });

    /** Con una runa a pagamento «Compra» è acceso: se il materiale senza prezzo viene insieme, si prende gratis (C6) */
    const freeWithRune = () => offers.filter(o => o.prezzo === 0 && o.compraConRuna!.enabled && o.compraConRuna!.cost === o.compraConRuna!.soloRuna);

    it('un materiale senza prezzo non si compra a 0, o la riga è nota (C6)', () => {
        const { unregistered, stale } = ratchet([...new Set(freeWithRune().map(o => o.id))], MATERIALI_GRATIS);
        expect(unregistered, '«Compra» applica il materiale senza farlo pagare').toEqual([]);
        expect(stale, 'ora non si compra più a 0: togli la riga').toEqual([]);
    });

    const freeCases = (list: readonly Offerta[]) => {
        const cases: Record<string, number> = {};
        for (const o of list) cases[`gratis ${o.id}`] = (cases[`gratis ${o.id}`] ?? 0) + 1;
        return cases;
    };

    it('i casi noti dei materiali sono quelli contati: finestre in cui il materiale si prende gratis', () => {
        expect(changedCases(freeCases(freeWithRune()), only('gratis '))).toEqual([]);
    });

    it('una finestra che tornasse ad applicare gratis un materiale è rossa: riga non registrata e caso in più', () => {
        // offerta alterata: un materiale senza prezzo con «Compra» acceso al solo prezzo della runa, com'era prima della correzione
        const spento = offers.find(o => o.prezzo === 0 && !o.compraConRuna!.enabled);
        expect(spento, 'serve un materiale senza prezzo con «Compra» spento').toBeDefined();
        const acceso = { ...spento!, compraConRuna: { ...spento!.compraConRuna!, enabled: true } };
        const found = [...freeWithRune(), acceso];
        expect(ratchet([...new Set(found.map(o => o.id))], MATERIALI_GRATIS).unregistered).toEqual([acceso.id]);
        expect(changedCases(freeCases(found), only('gratis '))).toEqual([expect.stringContaining(`gratis ${acceso.id}: 1 casi`)]);
    });
});

const only = (prefix: string) => Object.fromEntries(Object.entries(KNOWN_CASES).filter(([k]) => k.startsWith(prefix)));

// ------------------------------------------------------------------ rune di proprietà (C14)

describe('basi dei nomi delle rune di proprietà: tabelle e catalogo (C14)', () => {
    const tables = (): RunaDiTabella[] => (
        [['armi', PROPERTY_RUNES], ['armature', ARMOR_PROPERTY_RUNES], ['scudi', SHIELD_PROPERTY_RUNES]] as const
    ).flatMap(([tabella, rows]) => {
        const all = Object.values(rows) as Array<{ id: string; name: string; nameIt?: string; level: number; price: number; unsupported?: string }>;
        // «offerta» come la decidono le finestre: tutte e tre filtrano con selectableEquipmentEntries
        const offered = new Set(selectableEquipmentEntries(all).map(r => r.id));
        return Object.entries(rows as Record<string, (typeof all)[number]>)
            .map(([id, r]) => ({ tabella, id, en: r.name, it: r.nameIt ?? r.name, livello: r.level, prezzo: r.price, nonOfferta: !offered.has(r.id), numeriDa: perEnergia(tabella, id) }));
    });
    /** Il catalogo ha una sola runa «Energy-Resistant» (e la superiore); l'app ne ha una per tipo di energia, con lo stesso livello e prezzo */
    const perEnergia = (tabella: string, id: string): string | undefined => {
        const found = tabella === 'armature' ? /^(greater)?(acid|cold|electricity|fire)Resistant$/i.exec(id) : null;
        return found ? `${found[1] ? 'Greater ' : ''}Energy-Resistant` : undefined;
    };
    // le rune si riconoscono dall'`usage` del file Foundry (il loader degli oggetti non lo conserva); il nome italiano è quello del catalogo.
    // Alcune rune hanno un altro `usage` (Kin-Warding, Serrating: `held-in-one-hand`): per le sole voci non trovate vale l'oggetto con lo
    // stesso nome inglese
    type FileOggetto = { name: string; system?: { usage?: { value?: string }; level?: { value?: number }; price?: { value?: Record<string, number> } } };
    const equipmentFiles = () => Object.values((data as Record<string, Record<string, { default?: unknown }>>).equipment)
        .map(m => (m.default ?? m) as FileOggetto);
    const translated = (item: FileOggetto): RunaDiCatalogo => ({
        en: item.name, it: (equipmentIt.names as Record<string, string>)[item.name] ?? item.name,
        livello: item.system?.level?.value, prezzo: prezzoInOro(item.system?.price?.value), categoria: categoriaDaUsage(item.system?.usage?.value),
    });
    const etched = (): RunaDiCatalogo[] => equipmentFiles().filter(item => item.system?.usage?.value?.startsWith('etched-onto')).map(translated);
    const byName = (rows: RunaDiTabella[] = tables()): RunaDiCatalogo[] => {
        const have = new Set(etched().map(r => r.en.toLowerCase()));
        const wanted = new Set(rows.map(r => nomeDiCatalogo(r.en).toLowerCase()).filter(n => !have.has(n)));
        return equipmentFiles().filter(item => wanted.has(item.name.toLowerCase())).map(translated);
    };
    const catalogue = (): RunaDiCatalogo[] => [...etched(), ...byName()];

    it('il campione è sensato, e le coppie già viste a mano escono', () => {
        const result = confrontaBasi(tables(), catalogue());
        summary.rune = {
            tabelle: tables().length, catalogoIncise: etched().length, abbinatePerNome: byName().map(r => r.en), abbinate: result.abbinate, diverse: [...result.diverse],
            senzaCatalogo: result.senzaCatalogo.map(k => ({ chiave: k, en: tables().find(r => `${r.tabella}|${r.id}` === k)!.en })),
        };
        expect(etched().length).toBeGreaterThan(150);
        expect(result.abbinate).toBeGreaterThan(150);
        // le quattro coppie di docs/report/fix-qa-e1-7.md, rimesse com'erano nelle tabelle vere: se non escono è sbagliato l'abbinamento
        const before: Record<string, string> = { 'armi|flaming': 'Fiammante', 'armi|impactful': 'Impattante', 'armi|fearsome': 'Spaventoso', 'armature|quenching': 'Spegnefuoco' };
        const old = tables().map(r => ({ ...r, it: before[`${r.tabella}|${r.id}`] ?? r.it }));
        expect([...confrontaBasi(old, catalogue()).diverse.keys()].sort()).toEqual(['Fiammante / Infuocata', 'Impattante / Incisiva', 'Spaventoso / Terrificante', 'Spegnefuoco / Estinzione']);
    });

    it('ogni base diversa dal catalogo è nota (e nessuna riga è vecchia)', () => {
        const { unregistered, stale } = ratchet([...confrontaBasi(tables(), catalogue()).diverse.keys()], RUNE_BASI_DIVERSE);
        expect(unregistered, 'base del nome diversa dal catalogo (tabella / catalogo)').toEqual([]);
        expect(stale, 'ora uguali (o sparite): togli la riga').toEqual([]);
    });

    it('le voci delle tabelle senza una runa del catalogo sono quelle dichiarate', () => {
        const { unregistered, stale } = ratchet(confrontaBasi(tables(), catalogue()).senzaCatalogo, { ...RUNE_SENZA_CATALOGO, ...RUNE_OFFERTE_SENZA_CATALOGO });
        expect(unregistered, 'voci non abbinate: il loro nome italiano non è controllato').toEqual([]);
        expect(stale).toEqual([]);
    });

    const offeredCases = (rows: RunaDiTabella[]) => Object.fromEntries(offerteSenzaCatalogo(rows, catalogue())
        .filter(key => !RUNE_OFFERTE_SENZA_CATALOGO[key]?.startsWith('eccezione:')).map(key => [`offerta ${key}`, 1]));

    it('ogni runa offerta ha la sua nel catalogo, o è un\'eccezione motivata o un difetto noto', () => {
        const found = offerteSenzaCatalogo(tables(), catalogue());
        summary.runeOfferteSenzaCatalogo = found;
        const { unregistered, stale } = ratchet(found, RUNE_OFFERTE_SENZA_CATALOGO);
        expect(unregistered, 'runa in vendita che il catalogo non ha').toEqual([]);
        expect(stale, 'ora ha la sua nel catalogo, o non è più in vendita: togli la riga').toEqual([]);
        expect(changedCases(offeredCases(tables()), only('offerta '))).toEqual([]);
        // l'eccezione delle «Resistente a…» vale finché la runa unica da cui prendono livello e prezzo esiste
        const names = new Set(catalogue().map(r => r.en.toLowerCase()));
        expect(tables().filter(r => r.numeriDa && !names.has(nomeDiCatalogo(r.numeriDa).toLowerCase())).map(r => r.id)).toEqual([]);
    });

    it('una runa inventata in vendita, o una tolta dalla vendita che ci torna, è rossa', () => {
        const rows = tables().map(r => (r.tabella === 'armi' && r.id === 'anarchic' ? { ...r, nonOfferta: false } : r));
        const flaming = rows.find(r => r.tabella === 'armi' && r.id === 'flaming')!;
        const found = offerteSenzaCatalogo([...rows, { ...flaming, id: 'inventata', en: 'Inventata' }], catalogue());
        expect(ratchet(found, RUNE_OFFERTE_SENZA_CATALOGO).unregistered.sort()).toEqual(['armi|anarchic', 'armi|inventata']);
        // anche il conteggio dei casi le vede: oggi non ci sono difetti noti, quindi una runa in più è rossa da sola
        expect(changedCases(offeredCases([...rows, { ...flaming, id: 'inventata', en: 'Inventata' }]), only('offerta ')).length).toBe(2);
    });

    it('nel catalogo con cui si confronta ogni nome c\'è una volta sola (rune incise e trovate per nome)', () => {
        const names = catalogue().map(r => r.en.toLowerCase());
        expect(names.filter((n, i) => names.indexOf(n) !== i), 'nome doppio: l\'abbinamento per nome ne prenderebbe uno a caso').toEqual([]);
    });

    const nameOnly = (rows?: RunaDiTabella[]) => ratchet(byName(rows).map(r => r.en), Object.fromEntries(Object.entries(RUNE_TROVATE_PER_NOME).map(([k, v]) => [k, v.motivo])));
    /** Le voci che stanno in una tabella diversa da quella su cui la loro runa si incide; una runa dichiarata senza voci esce anch'essa */
    const wrongTable = (rows: RunaDiTabella[]) => Object.entries(RUNE_TROVATE_PER_NOME).flatMap(([name, { tabella }]) => {
        const found = rows.filter(r => nomeDiCatalogo(r.en) === name);
        return found.length ? found.filter(r => r.tabella !== tabella).map(r => `${r.tabella}|${r.id}: la runa si incide su ${tabella}`) : [`${name}: nessuna voce nelle tabelle`];
    });

    it('le rune trovate nel catalogo solo per nome sono quelle dichiarate, ognuna nella tabella giusta', () => {
        const { unregistered, stale } = nameOnly();
        expect(unregistered, 'abbinata a un oggetto che non si incide su niente: controlla che sia davvero la runa').toEqual([]);
        expect(stale).toEqual([]);
        expect(wrongTable(tables()), 'il file non dice dove si incide: vale la categoria dichiarata').toEqual([]);
    });

    it('una voce col nome di un oggetto che non è una runa, o una runa trovata per nome nella tabella sbagliata, è rossa', () => {
        const bloodbane = tables().find(r => r.tabella === 'armi' && r.id === 'bloodbane')!;
        expect(nameOnly([...tables(), { ...bloodbane, id: 'diProva', en: 'Longsword' }]).unregistered).toEqual(['Longsword']);
        const moved = tables().map(r => (r.id === 'bloodbane' ? { ...r, tabella: 'armature' } : r));
        expect(wrongTable(moved)).toEqual(['armature|bloodbane: la runa si incide su armi']);
    });

    const runeCases = (rows: RunaDiTabella[]) => Object.fromEntries([...confrontaBasi(rows, catalogue()).diverse].map(([k, v]) => [`runa ${k}`, v.length]));

    it('i casi noti delle rune sono quelli contati: voci di tabella per ogni base diversa', () => {
        expect(changedCases(runeCases(tables()), only('runa '))).toEqual([]);
    });

    it('una base che torna diversa dal catalogo è rossa', () => {
        const flaming = tables().find(r => r.tabella === 'armi' && r.id === 'flaming')!;
        const rows = [...tables(), { ...flaming, id: 'flamingDiProva', it: 'Fiammante' }];
        expect(changedCases(runeCases(rows), only('runa '))).toEqual([expect.stringMatching(/^runa Fiammante \/ Infuocata: 1 casi/)]);
        expect(ratchet([...confrontaBasi(rows, catalogue()).diverse.keys()], RUNE_BASI_DIVERSE).unregistered).toEqual(['Fiammante / Infuocata']);
    });

    const numberCases = (rows: RunaDiTabella[]) => Object.fromEntries(confrontaNumeri(rows, catalogue()).diverse.map(k => [`numero ${k}`, 1]));

    it('livello e prezzo di ogni runa offerta sono quelli del catalogo, o la riga è nota', () => {
        const result = confrontaNumeri(tables(), catalogue());
        summary.runeNumeri = result;
        // il confronto non è vuoto: quasi tutte le rune offerte di armi e armature hanno l'omonimo, con livello e prezzo
        expect(result.confrontate).toBeGreaterThan(160);
        // le otto «Resistente a…» entrano nel confronto con la runa unica del catalogo
        expect(tables().filter(r => r.numeriDa).length).toBe(8);
        const senzaPrezzo = ratchet(result.senzaNumero, RUNE_SENZA_PREZZO);
        expect(senzaPrezzo.unregistered, 'oggetto del catalogo senza livello o prezzo: il confronto non c\'è').toEqual([]);
        expect(senzaPrezzo.stale, 'ora ha il suo prezzo (o non è più in vendita): togli la riga').toEqual([]);
        // senza un prezzo nel catalogo la riga non ne inventa uno
        expect(tables().filter(r => `${r.tabella}|${r.id}` in RUNE_SENZA_PREZZO).map(r => r.prezzo)).toEqual(Object.keys(RUNE_SENZA_PREZZO).map(() => 0));
        const { unregistered, stale } = ratchet(result.diverse, RUNE_NUMERI_DIVERSI);
        expect(unregistered, 'livello o prezzo diverso dal catalogo').toEqual([]);
        expect(stale, 'ora uguale (o cambiato): togli o aggiorna la riga').toEqual([]);
        expect(changedCases(numberCases(tables()), only('numero '))).toEqual([]);
    });

    it('un prezzo che si scosta in una runa oggi giusta è rosso', () => {
        const rows = tables().map(r => (r.tabella === 'armi' && r.id === 'flaming' ? { ...r, prezzo: r.prezzo! + 1 } : r));
        expect(ratchet(confrontaNumeri(rows, catalogue()).diverse, RUNE_NUMERI_DIVERSI).unregistered).toEqual([expect.stringMatching(/^armi\|flaming: prezzo /)]);
    });

    it('nessuna runa di proprietà è offerta per lo scudo (GM Core), né a un\'armatura o a un\'arma da un\'altra categoria', () => {
        // la tabella degli scudi non è vuota: sono le finestre a non offrirla
        expect(tables().filter(r => r.tabella === 'scudi').length).toBeGreaterThan(0);
        expect(runeFuoriPosto(tables(), catalogue())).toEqual([]);
    });
});

// ------------------------------------------------------------------ finestra del Mutaforma (C7)

type Forma = 'hybrid' | 'animal';
const FORMA_IT: Record<Forma, string> = { hybrid: 'ibrida', animal: 'animale' };

/** Un umano senza altro, con la Dedizione (tipo scelto), nella forma impostata come fa la finestra, e se serve Animal Fleetness */
function werecreature(type: WerecreatureType, form: Forma, fleetness: boolean): Character {
    const dedication = named(getFeats(), 'Werecreature Dedication');
    const base: Character = {
        ...createEmptyCharacter(), level: 20, ancestryId: named(ancestries, 'Human').id,
        feats: [
            { featId: dedication.rawId || dedication.id, level: 2, source: 'class', slotType: 'class', choices: [type], choiceMap: { werecreature: type } },
            ...(fleetness ? [{ featId: named(getFeats(), 'Animal Fleetness').id, level: 8, source: 'class', slotType: 'class', choices: [] }] : []),
        ],
    } as Character;
    return recalculateCharacter(changeShape(setArchetypeType(base, type), form));
}

const sheetSpeed = (c: Character): Velocita => ({ land: c.speed?.land ?? 0, swim: c.speed?.swim ?? 0, fly: c.speed?.fly ?? 0 });

async function openTab(box: HTMLElement, label: string): Promise<void> {
    const tab = [...box.querySelectorAll<HTMLButtonElement>('button.werecreature-archetype-tab')].find(b => (b.textContent ?? '').includes(label));
    if (!tab) throw new Error(`scheda «${label}» non trovata`);
    await act(async () => { tab.click(); });
}

interface Lettura { tipo: WerecreatureType; forma: Forma; fleetness: boolean; riepilogo: Velocita; scheda: Velocita; cartaDelTipo?: Velocita }
const readings: Lettura[] = [];
const typeIds = Object.keys(WERECREATURE_TYPES) as WerecreatureType[];
/** Le Velocità concesse dalla forma animale di ogni tipo, scritte qui a mano e non lette dalle tabelle dell'app o dalle regole del talento */
const CONCEDE: Record<WerecreatureType, ReadonlyArray<keyof Velocita>> = {
    werebat: ['land', 'fly'], werebear: ['land'], wereboar: ['land'], werecrocodile: ['land', 'swim'], weremoose: ['land'],
    wererat: ['land'], wereshark: ['swim'], weretiger: ['land'], werewolf: ['land'],
};
const MOVIMENTI = Object.keys(NESSUNA) as Array<keyof Velocita>;

describe('Velocità della finestra del Mutaforma e Velocità della scheda (C7)', () => {
    beforeAll(async () => {
        for (const tipo of typeIds) {
            for (const forma of ['hybrid', 'animal'] as const) {
                for (const fleetness of [false, true]) {
                    const character = werecreature(tipo, forma, fleetness);
                    await mounted(h(WerecreatureArchetypeModal, { isOpen: true, onClose: noop, character, onCharacterUpdate: noop }), async box => {
                        await openTab(box, 'Trasformazione');
                        const rows = [...box.querySelectorAll('.speed-bonus')].map(r => (r.textContent ?? '').trim());
                        const reading: Lettura = { tipo, forma, fleetness, riepilogo: velocitaDaRighe(rows, metersToFeet), scheda: sheetSpeed(character) };
                        // le carte dei tipi scrivono le Velocità della forma ibrida (per lo squalo, che ne ha due, quella ibrida)
                        if (forma === 'hybrid') {
                            await openTab(box, 'Tipo');
                            const card = box.querySelector('.type-grid .type-card.selected');
                            if (!card) throw new Error(`carta del tipo ${tipo} non trovata`);
                            reading.cartaDelTipo = velocitaDaRighe([...card.querySelectorAll('.type-speed')].map(r => (r.textContent ?? '').trim()), metersToFeet);
                        }
                        readings.push(reading);
                    });
                }
            }
        }
        summary.mutaforma = readings;
    }, 120_000);

    /**
     * Animal Fleetness (descrizione nel file del talento; Howl of the Wild, talento 4): in forma animale le Velocità concesse da quella
     * forma crescono di 10 piedi. La scheda attesa è quella senza il talento, più 10 in forma animale su ognuna di quelle Velocità;
     * senza talento non c'è niente da aggiungere, e vale la scheda
     */
    const attesa = (r: Lettura, list: readonly Lettura[]): Velocita => {
        if (!r.fleetness) return r.scheda;
        const without = list.find(o => o.tipo === r.tipo && o.forma === r.forma && !o.fleetness)!.scheda;
        const plus = (move: keyof Velocita) => without[move] + (r.forma === 'animal' && CONCEDE[r.tipo].includes(move) ? 10 : 0);
        return { land: plus('land'), swim: plus('swim'), fly: plus('fly') };
    };
    const sheetsNotAsText = (list: readonly Lettura[]) => list.filter(r => r.fleetness).flatMap(r => movimentiDiversi(attesa(r, list), r.scheda)
        .map(move => `${r.tipo}, forma ${FORMA_IT[r.forma]}, ${move}: scheda ${r.scheda[move]}, dal testo ${attesa(r, list)[move]}`));

    /** `<forma> <movimento>`, con o senza Animal Fleetness: quali tipi la finestra scrive diversi dalla Velocità attesa */
    const differences = (list: readonly Lettura[]) => {
        const out = new Map<string, string[]>();
        for (const r of list) {
            for (const [where, shown] of [['riepilogo', r.riepilogo], ['carta del tipo', r.cartaDelTipo]] as const) {
                if (!shown) continue;
                const expected = attesa(r, list);
                for (const move of movimentiDiversi(shown, expected)) {
                    const key = `${where}, forma ${FORMA_IT[r.forma]}${r.fleetness ? ' con Animal Fleetness' : ''}, ${move}`;
                    out.set(key, [...(out.get(key) ?? []), `${r.tipo}: finestra ${shown[move]}, attesa ${expected[move]}`]);
                }
            }
        }
        return out;
    };

    it('il campione è sensato: nove tipi, due forme, con e senza; le forme cambiano davvero la scheda', () => {
        expect([typeIds.length, readings.length]).toEqual([9, 36]);
        // tipo e forma arrivano davvero alla scheda (valori delle regole del talento; l'umano senza forma ha solo terra 25)
        const sheet = (tipo: WerecreatureType, forma: Forma) => readings.find(r => r.tipo === tipo && r.forma === forma && !r.fleetness)!.scheda;
        expect(sheet('werewolf', 'hybrid')).toEqual({ ...NESSUNA, land: 30 });
        expect(sheet('wereshark', 'animal')).toEqual({ ...NESSUNA, swim: 35 });
        expect(sheet('werebat', 'hybrid')).toEqual({ land: 10, swim: 0, fly: 15 });
        for (const tipo of typeIds) {
            const [without, with_] = [false, true].map(f => readings.find(r => r.tipo === tipo && r.forma === 'animal' && r.fleetness === f)!.scheda);
            expect(movimentiDiversi(without, with_).length, `${tipo}: Animal Fleetness non cambia la scheda`).toBeGreaterThan(0);
        }
        expect(readings.some(r => r.cartaDelTipo && r.cartaDelTipo.land > 0)).toBe(true);
    });

    it('le Velocità che ogni forma animale concede sono quelle scritte qui', () => {
        for (const tipo of typeIds) {
            const without = readings.find(r => r.tipo === tipo && r.forma === 'animal' && !r.fleetness)!.scheda;
            expect(MOVIMENTI.filter(move => without[move] > 0), tipo).toEqual(CONCEDE[tipo]);
        }
    });

    it('con Animal Fleetness la scheda è quella senza il talento, più 10 piedi in forma animale su ogni Velocità della forma', () => {
        expect(readings.filter(r => r.fleetness).length).toBe(18);
        expect(sheetsNotAsText(readings)).toEqual([]);
    });

    it('una scheda che perde il +10 è rossa, e il confronto con la finestra non cambia', () => {
        const broken = readings.map(r => (r.tipo === 'werewolf' && r.forma === 'animal' && r.fleetness ? { ...r, scheda: { ...r.scheda, land: r.scheda.land - 10 } } : r));
        expect(sheetsNotAsText(broken)).toEqual(['werewolf, forma animale, land: scheda 30, dal testo 40']);
        expect(speedCases(broken)).toEqual(speedCases(readings));
    });

    it('ogni Velocità scritta dalla finestra è quella attesa, o la riga è nota', () => {
        const found = differences(readings);
        const { unregistered, stale } = ratchet([...found.keys()], VELOCITA_DIVERSE);
        expect(unregistered.map(k => `${k}: ${found.get(k)!.join('; ')}`)).toEqual([]);
        expect(stale, 'ora la finestra scrive la Velocità attesa: togli la riga').toEqual([]);
    });

    const speedCases = (list: readonly Lettura[]) => Object.fromEntries([...differences(list)].map(([k, v]) => [`velocità ${k}`, v.length]));

    it('i casi noti delle Velocità sono quelli contati: tipi diversi per ogni riga', () => {
        expect(changedCases(speedCases(readings), only('velocità '))).toEqual([]);
    });

    it('un riepilogo che perde il +10 è rosso: riga non registrata e caso in più', () => {
        // lettura alterata: il lupo in forma animale con Animal Fleetness, col riepilogo di prima della correzione (senza i 10 piedi)
        const broken = readings.map(r => (r.tipo === 'werewolf' && r.forma === 'animal' && r.fleetness ? { ...r, riepilogo: { ...r.riepilogo, land: r.riepilogo.land - 10 } } : r));
        const key = 'riepilogo, forma animale con Animal Fleetness, land';
        expect(ratchet([...differences(broken).keys()], VELOCITA_DIVERSE).unregistered).toEqual([key]);
        expect(changedCases(speedCases(broken), only('velocità '))).toEqual([expect.stringContaining(`velocità ${key}: 1 casi`)]);
    });
});

describe('elenchi noti delle tabelle a mano', () => {
    it('ogni motivo è scritto, e ogni riga con casi ha il suo numero', () => {
        for (const [key, why] of Object.entries({ ...MATERIALI_GRATIS, ...RUNE_BASI_DIVERSE, ...RUNE_NUMERI_DIVERSI, ...VELOCITA_DIVERSE })) expect(why, key).toMatch(/^da correggere \((alta|media|bassa)\): .{10,}$/);
        for (const [key, why] of Object.entries({ ...MATERIALI_SENZA_PREZZO, ...RUNE_SENZA_CATALOGO, ...RUNE_SENZA_PREZZO })) expect(why.length, key).toBeGreaterThan(10);
        for (const [key, { motivo }] of Object.entries(RUNE_TROVATE_PER_NOME)) expect(motivo.length, key).toBeGreaterThan(10);
        for (const [key, why] of Object.entries(RUNE_OFFERTE_SENZA_CATALOGO)) expect(why, key).toMatch(/^(eccezione|da correggere \((alta|media|bassa)\)): .{10,}$/);
        // una riga sta in un solo elenco: fra le offerte o fra quelle non in vendita
        expect(Object.keys(RUNE_OFFERTE_SENZA_CATALOGO).filter(k => k in RUNE_SENZA_CATALOGO)).toEqual([]);
        const offered = Object.entries(RUNE_OFFERTE_SENZA_CATALOGO).filter(([, why]) => !why.startsWith('eccezione:')).map(([k]) => `offerta ${k}`);
        const rows = [...Object.keys(MATERIALI_GRATIS).map(k => `gratis ${k}`), ...Object.keys(RUNE_BASI_DIVERSE).map(k => `runa ${k}`), ...Object.keys(RUNE_NUMERI_DIVERSI).map(k => `numero ${k}`), ...offered, ...Object.keys(VELOCITA_DIVERSE).map(k => `velocità ${k}`)];
        expect(Object.keys(KNOWN_CASES).sort()).toEqual(rows.sort());
        // un materiale gratis è per forza fra quelli senza prezzo, e ha un prezzo mancante anche nella tabella
        for (const id of Object.keys(MATERIALI_GRATIS)) expect([id in MATERIALI_SENZA_PREZZO, ALL_MATERIALS[id]?.price ?? 0], id).toEqual([true, 0]);
    });
});
