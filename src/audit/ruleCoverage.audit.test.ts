/** K16: copertura delle regole Foundry. Rosso se un tipo di regola dei dati non e' classificato in ruleCoverage.json
 * (o se un tipo "partial" non ha rilevatore); le occorrenze non coperte dei tipi "partial" vanno in audit-out/rule-coverage.json
 * e nel riepilogo, senza rendere rosso. Esegui: npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts */
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { data } from '../data/generated/pf2e-data.generated.js';
import { loadClassFeatures } from '../data/classFeatures';
import { getAncestryFeatures, getFeats, getHeritages, getAncestries, getBackgrounds, getGear, getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { getEffectLibrary, effectBaseName } from '../data/effectLibrary';
import classificationJson from './ruleCoverage.json';
import {
    checkRuleCoverage, collectRuleOccurrences, ignoredOccurrenceKey, RULE_DETECTORS,
    type CoverageItem, type RuleClassification, type CoverageDetector,
} from './ruleCoverage';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const CLASSIFICATION = classificationJson as unknown as RuleClassification;

describe('K16 checkRuleCoverage (unit)', () => {
    const cls: RuleClassification = {
        types: {
            FlatModifier: { status: 'partial', ignoredForms: { 'selector:meta': 'metadato' } },
            TokenLight: { status: 'ignored', reason: 'solo VTT' },
            Resistance: { status: 'handled' },
            RollTwice: { status: 'unhandled', note: 'non gestita' },
        },
        sources: { feats: 'read', actions: 'not-read', conditions: 'dedicated' },
    };
    const detectors: Record<string, CoverageDetector> = {
        FlatModifier: o => (typeof o.rule.selector === 'string' && o.rule.selector.startsWith('known') ? null : `selector:${String(o.rule.selector)}`),
    };
    const item = (rules: unknown[], category = 'feats') => ({ category, name: 'Finto', rules });

    it('segnala un tipo non classificato', () => {
        const r = checkRuleCoverage(collectRuleOccurrences([item([{ key: 'MadeUpRule' }, { key: 'MadeUpRule' }, { key: 'Resistance' }])]), cls, detectors);
        expect(r.unclassified).toEqual([{ key: 'MadeUpRule', count: 2, examples: ['feats/Finto', 'feats/Finto'] }]);
    });
    it('un tipo classificato "ignorato" non da errore e non produce occorrenze non coperte', () => {
        const r = checkRuleCoverage(collectRuleOccurrences([item([{ key: 'TokenLight' }, { key: 'Resistance' }])]), cls, detectors);
        expect(r.unclassified).toEqual([]);
        expect(r.uncovered).toEqual([]);
        expect(r.byType.TokenLight.total).toBe(1);
    });
    it('un tipo "unhandled" e\' contato ma non rosso', () => {
        const r = checkRuleCoverage(collectRuleOccurrences([item([{ key: 'RollTwice' }])]), cls, detectors);
        expect(r.unclassified).toEqual([]);
        expect(r.unhandledTotal).toBe(1);
    });
    it('un tipo "partial" elenca le forme non coperte, esclude quelle ignorate di proposito e quelle lette', () => {
        const rules = [
            { key: 'FlatModifier', selector: 'known-a' },
            { key: 'FlatModifier', selector: 'healing-received' },
            { key: 'FlatModifier', selector: 'meta' },
        ];
        const r = checkRuleCoverage(collectRuleOccurrences([item(rules)]), cls, detectors);
        expect(r.byType.FlatModifier).toMatchObject({ total: 3, inReadSources: 3, uncovered: 1, ignoredByDesign: 1 });
        expect(r.uncovered.map(u => u.form)).toEqual(['selector:healing-received']);
        expect(r.partialUncoveredTotal).toBe(1);
    });
    it('ignoredOccurrences: una forma ignorata solo per UNA fonte (categoria/oggetto|forma); le altre fonti con la stessa forma restano non coperte', () => {
        const clsOcc: RuleClassification = {
            types: { FlatModifier: { status: 'partial', ignoredOccurrences: { 'feats/Finto|selector:healing-received': 'motivo scritto' } } },
            sources: { feats: 'read', equipment: 'read' },
        };
        const rules = [{ key: 'FlatModifier', selector: 'healing-received' }, { key: 'FlatModifier', selector: 'healing-received' }];
        const r = checkRuleCoverage(collectRuleOccurrences([item(rules), { category: 'feats', name: 'Altro', rules }, item(rules, 'equipment')]), clsOcc, detectors);
        // entrambe le regole di feats/Finto sono ignorate con motivo; Altro (stessa categoria) ed equipment/Finto no
        expect(r.byType.FlatModifier).toMatchObject({ total: 6, uncovered: 4, ignoredByDesign: 2 });
        expect(r.uncovered.map(u => `${u.category}/${u.item}`).sort()).toEqual(['equipment/Finto', 'equipment/Finto', 'feats/Altro', 'feats/Altro']);
    });
    it('le sorgenti non lette e dedicate non sono valutate per forma', () => {
        const rules = [{ key: 'FlatModifier', selector: 'healing-received' }];
        const r = checkRuleCoverage(collectRuleOccurrences([item(rules, 'actions'), item(rules, 'conditions')]), cls, detectors);
        expect(r.uncovered).toEqual([]);
        expect(r.byType.FlatModifier).toMatchObject({ inNotReadSources: 1, inDedicatedSources: 1, inReadSources: 0 });
        expect(r.notReadByCategory.actions.FlatModifier).toBe(1);
    });
    it('un tipo "partial" senza rilevatore e\' segnalato', () => {
        const r = checkRuleCoverage([], { types: { X: { status: 'partial' } }, sources: {} }, {});
        expect(r.partialWithoutDetector).toEqual(['X']);
    });
    it('un item senza regole o con regole non valide non rompe nulla', () => {
        const occ = collectRuleOccurrences([{ category: 'feats', name: 'a', rules: undefined }, item([null, 3, { nokey: true }])]);
        expect(occ).toEqual([]);
    });
});

describe('K16 detectors (real readers)', () => {
    const occ = (key: string, rule: Record<string, unknown>, category = 'feats') => ({ category, item: 'x', id: 'x', key, index: 0, rule: { key, ...rule } });
    it('FlatModifier: selettori letti coperti, CD e guarigione no', () => {
        expect(RULE_DETECTORS.FlatModifier(occ('FlatModifier', { selector: 'saving-throw', value: 1 }))).toBeNull();
        expect(RULE_DETECTORS.FlatModifier(occ('FlatModifier', { selector: ['fortitude', 'reflex'] }))).toBeNull();
        // the defensive DCs are read by defenseDCs.ts for the GM (always-on numbers + notes of the conditional ones): covered; other `*-dc` are not
        for (const s of ['fortitude-dc', 'reflex-dc', 'will-dc', 'perception-dc', 'athletics-dc', 'deception-dc']) expect(RULE_DETECTORS.FlatModifier(occ('FlatModifier', { selector: s })), s).toBeNull();
        expect(RULE_DETECTORS.FlatModifier(occ('FlatModifier', { selector: 'inline-dc' }))).toBe('selector:inline-dc');
        expect(RULE_DETECTORS.FlatModifier(occ('FlatModifier', { selector: ['ac', 'healing-received'] }))).toBe('selector:healing-received');
    });
    it('Aura (lotto C1): coperta se vuota, applicata su di sé, per i nemici o con offerta agli alleati; restano le non applicate e i soli-alleati senza offerta', () => {
        const A = RULE_DETECTORS.Aura;
        const aura = (item: string, id: string, rule: Record<string, unknown>) => ({ ...occ('Aura', rule), item, id });
        const eff = (name: string, affects?: string, includesSelf?: boolean) => ({ uuid: `Compendium.pf2e.feat-effects.Item.Effect: ${name}`, ...(affects ? { affects } : {}), ...(includesSelf === undefined ? {} : { includesSelf }) });
        // senza effetti (solo raggio): coperta
        expect(A(aura('Champion\'s Aura', 'x', { effects: [], radius: 15 }))).toBeNull();
        // applicata alla scheda di chi emana (Aura of Life: spunta propria)
        expect(A(aura('Aura of Life', 'YawVDUc9uzREIAnO', { effects: [eff('Aura of Life', 'allies')], slug: 'champions-aura' }))).toBeNull();
        // solo nemici: non tocca chi emana ma l'app non ha ne' spunta ne' promemoria -> lacuna (revisione C1)
        expect(A(aura('Aura of Despair', 'x', { effects: [eff('Aura of Despair', 'enemies')], slug: 'champions-aura' }))).toBe('aura:nemici-senza-promemoria');
        // vale anche per gli alleati e il catalogo ha l'offerta (per nome dell'effetto: Overwatch Field; per retaggio, lotto C1d: Hopeful Athamaru da slug e da `_id`) -> coperta
        expect(A(aura('Overwatch Dedication', 'x', { effects: [eff('Overwatch Field', 'allies')], slug: 'overwatch-field' }))).toBeNull();
        for (const id of ['hopeful-athamaru', 'yEQSw61sNRvgPy4T']) expect(A(aura('Hopeful Athamaru', id, { effects: [eff('Hopeful Athamaru', 'allies')], slug: 'hopeful-athamaru' })), id).toBeNull();
        // solo alleati e senza voce nel catalogo (un talento inventato con l'effetto di Undying Conviction): resta da fare
        expect(A(aura('Talento Inventato', 'x', { effects: [eff('Undying Conviction', 'allies', false)], slug: 'champions-aura' }))).toBe('aura:senza-offerta-alleati');
        // Oath of the Defender (B729) e Aura of Faith (B730): ora hanno l'offerta nel catalogo (con la scelta del concedente), per `_id` e per slug del talento -> coperte
        for (const id of ['imBsp1Tg7KMut4Lf', 'oath-of-the-defender']) expect(A(aura('Oath of the Defender', id, { effects: [eff('Oath of the Defender', 'allies', false)], slug: 'champions-aura' })), id).toBeNull();
        for (const id of ['7sFhBYoz5GSBFNbY', 'aura-of-faith']) expect(A(aura('Aura of Faith', id, { effects: [eff('Aura of Faith', 'allies', false)], slug: 'champions-aura' })), id).toBeNull();
        // Undying Conviction (lotto C2): non si modella bene, forma propria, ignorata di proposito (motivo in ruleCoverage.json, ignoredForms)
        expect(A(aura('Undying Conviction', 'x', { effects: [eff('Undying Conviction', 'allies', false)], slug: 'undying-conviction' }))).toBe('aura:non-modellata:undying-conviction');
        // Undying Conviction e il promemoria del Riposo sono ignorati di proposito (con motivo)
        for (const form of ['aura:non-modellata:undying-conviction', 'aura:promemoria-cd-percezione']) {
            expect(CLASSIFICATION.types.Aura.ignoredForms?.[form], form).toMatch(/\S/);
        }
        // effetto non nei dati e non nell'elenco esplicito: lacuna segnalata con l'uuid
        expect(A(aura('Qualcosa', 'x', { effects: [eff('Effetto Inesistente', 'allies')], slug: 'q' }))).toMatch(/^aura:effetto-assente:/);
        // solo alleati con voce di catalogo (Salute Divina, lotto C1): coperta
        expect(A(aura('Divine Health', 'GNMy7NYfF3AQwHpN', { effects: [eff('Divine Health', 'allies', false)], slug: 'champions-aura' }))).toBeNull();
        // regola dell'effetto che la scheda non applica (Wood Gate: PF temporanei) e stendardi non modellati: restano non coperte, con il motivo
        expect(A(aura('Wood Gate', 'x', { effects: [eff('Aura Junction (Wood)', 'allies')], slug: 'wood' }))).toMatch(/^aura:/);
    });
    it('RollTwice (lotto E2): coperta sui tiri che mostrano un d20 raddoppiabile; iniziativa e recupero restano fuori', () => {
        const R = RULE_DETECTORS.RollTwice;
        for (const sel of ['saving-throw', 'will', 'skill-check', 'perception', 'deception', 'lore-skill-check', 'attack-roll', 'attack', 'strike-attack-roll', 'spell-attack-roll', ['attack-roll', 'skill-check']]) {
            expect(R(occ('RollTwice', { keep: 'higher', selector: sel })), String(sel)).toBeNull();
        }
        expect(R(occ('RollTwice', { keep: 'higher', selector: 'initiative' }))).toBe('selector:initiative');
        expect(R(occ('RollTwice', { keep: 'higher', selector: 'pd-recovery-check' }))).toBe('selector:pd-recovery-check');
        expect(CLASSIFICATION.types.RollTwice.ignoredForms?.['selector:pd-recovery-check']).toMatch(/\S/);
        expect(CLASSIFICATION.types.RollTwice.ignoredForms?.['selector:initiative']).toBeUndefined();
    });
    it('EphemeralEffect (lotto E2): tre forme che atterrano su un altro, ognuna ignorata con un motivo; una forma nuova resta non coperta', () => {
        const E = RULE_DETECTORS.EphemeralEffect;
        expect(E(occ('EphemeralEffect', { affects: 'origin', uuid: 'Compendium.pf2e.feat-effects.Item.Effect: Cringe' }))).toBe('ephemeral:origine');
        // Off-Guard: coperta per i talenti con spunta +2 / promemoria, non coperta per un'altra fonte
        // (per slug del talento, non per nome inglese; con `spell-attack-roll` fra i selettori la spunta del Colpo non basta: forma propria, non coperta)
        const og = 'Compendium.pf2e.conditionitems.Item.Off-Guard';
        expect(E({ ...occ('EphemeralEffect', { uuid: og, selectors: ['strike-attack-roll'] }), id: 'opportune-opening' })).toBeNull();
        // Lotto F3: i talenti del primo round sono anche una spunta sull'attacco con incantesimo (getSpellOffGuardTicks); Dread Striker (bersaglio spaventato) no
        expect(E({ ...occ('EphemeralEffect', { uuid: og, selectors: ['strike-attack-roll', 'spell-attack-roll'] }), id: 'solo-dancer' })).toBeNull();
        expect(E({ ...occ('EphemeralEffect', { uuid: og, selectors: ['strike-attack-roll', 'spell-attack-roll'] }), id: 'dread-striker' })).toBe('ephemeral:bersaglio-fuori-guardia:spell-attack-roll');
        expect(E({ ...occ('EphemeralEffect', { uuid: og }), id: 'talento-inventato', item: 'Opportune Opening' })).toBe('ephemeral:bersaglio-fuori-guardia');
        expect(CLASSIFICATION.types.EphemeralEffect.ignoredForms?.['ephemeral:bersaglio-fuori-guardia']).toBeUndefined();
        expect(E(occ('EphemeralEffect', { uuid: "Compendium.pf2e.feat-effects.Item.Effect: Hunter's Aim" }))).toBe('ephemeral:bersaglio-copertura');
        expect(E(occ('EphemeralEffect', { uuid: 'Compendium.pf2e.conditionitems.Item.Frightened' }))).toBe('ephemeral:Frightened');
        for (const form of ['ephemeral:origine', 'ephemeral:bersaglio-copertura']) {
            expect(CLASSIFICATION.types.EphemeralEffect.ignoredForms?.[form]?.length ?? 0, form).toBeGreaterThan(60);
        }
    });
    it('ignoredOccurrences: ogni voce ha un motivo scritto e il formato `categoria/oggetto|forma`', () => {
        for (const [type, cls] of Object.entries(CLASSIFICATION.types)) {
            for (const [key, reason] of Object.entries(cls.ignoredOccurrences ?? {})) {
                expect(key, `${type}: ${key}`).toMatch(/^[A-Za-z]+\/[^|]+\|\S+$/);
                expect(reason.length, `${type}: ${key}`).toBeGreaterThan(20);
            }
        }
    });
    it('Aura degli stendardi magici (C1c, 2a parte): la regola «portata» e la gemella con la scelta del Comandante contano allo stesso modo; lo stendardo del Comandante resta non modellato', () => {
        const A = RULE_DETECTORS.Aura;
        const aura = (item: string, rule: Record<string, unknown>) => ({ ...occ('Aura', rule), item, id: 'VGsfKBMHnz1gDPdg' });
        const eq = (name: string) => ({ uuid: `Compendium.pf2e.equipment-effects.Item.Effect: ${name}`, affects: 'allies' });
        const carried = { effects: [eq('Hexwise Banner')], predicate: [{ not: 'magical-commanders-banner:hexwise-banner' }], radius: 30 };
        const chosen = { effects: [eq('Hexwise Banner')], predicate: ['magical-commanders-banner:hexwise-banner', 'commanders-banner'], radius: 30, slug: 'commanders-banner' };
        // Stendardo delle Fatture: applicato su chi lo porta e offerto agli alleati -> coperte entrambe
        expect(A(aura('Hexwise Banner', carried))).toBeNull();
        expect(A(aura('Hexwise Banner', chosen))).toBeNull();
        // Stendardo del Riposo: la regola di Percezione non e' applicata su chi lo porta -> la lacuna e' la stessa per le due regole, mai «non modellato»
        const restful = (predicate: unknown[]) => aura('Banner of the Restful', { effects: [eq('Banner of the Restful')], predicate, radius: 30 });
        // (lotto C2: la lacuna e' il promemoria della CD di Percezione, forma ignorata di proposito con il motivo in ruleCoverage.json)
        expect(A(restful([{ not: 'magical-commanders-banner:banner-of-the-restful' }]))).toBe('aura:promemoria-cd-percezione');
        expect(A(restful(['magical-commanders-banner:banner-of-the-restful', 'commanders-banner']))).toBe(A(restful([{ not: 'magical-commanders-banner:banner-of-the-restful' }])));
        // lo stendardo del Comandante (privilegio) non e' un oggetto con scelta: resta non modellato...
        expect(A(aura('Glorious Banner', { effects: [eq('Commander\'s Banner')], predicate: ['commanders-banner'], radius: 60, slug: 'commanders-banner' }))).toBe('aura:stendardo-non-modellato');
        // ...salvo il talento Glorious Banner (lotto C2): su di se' lo applica il codice scritto a mano e il catalogo ha l'offerta del talento (grantedBy, slug o `_id`)
        for (const id of ['glorious-banner', 'TrE7lZdKLrWzbyoZ']) {
            expect(A({ ...occ('Aura', { effects: [eq('Commander\'s Banner')], predicate: ['commanders-banner'], radius: 60, slug: 'commanders-banner' }), item: 'Glorious Banner', id, category: 'feats' } as never), id).toBeNull();
        }
    });
    it('ActiveEffectLike: path letti coperti, flanking no', () => {
        expect(RULE_DETECTORS.ActiveEffectLike(occ('ActiveEffectLike', { path: 'system.skills.stealth.rank' }))).toBeNull();
        expect(RULE_DETECTORS.ActiveEffectLike(occ('ActiveEffectLike', { path: 'system.attributes.flanking.canGangUp' }))).toBe('path:system.attributes.flanking.canGangUp');
    });
    it('GrantItem: talenti e oggetti concessi da talenti/patrimoni coperti, oggetti di altri item e condizioni no', () => {
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.feats-srd.Item.Toughness' }))).toBeNull();
        // L-K16-1: l'oggetto concesso da un talento / patrimonio / background entra in inventario
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.equipment-srd.Item.Clan Pistol' }))).toBeNull();
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.equipment-srd.Item.Hardshell Surki Carapace' }, 'heritages'))).toBeNull();
        // un oggetto che concede parti di se' (Pistol Wand) non e' una concessione del personaggio; un oggetto sconosciuto nemmeno
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.equipment-srd.Item.Reinforced Stock' }, 'equipment'))).toBe('pack:equipment-srd');
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.equipment-srd.Item.Nonexistent Thing' }))).toBe('pack:equipment-srd');
        // Lotto F3: Quickened e' un promemoria; le condizioni che cambiano i numeri (Clumsy, Drained...) sono condizioni derivate lette da grantedConditions.ts
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.conditionitems.Item.Quickened' }))).toBe('pack:conditionitems:promemoria:quickened');
        expect(RULE_DETECTORS.GrantItem(occ('GrantItem', { uuid: 'Compendium.pf2e.conditionitems.Item.Clumsy' }))).toBeNull();
    });
    it('ItemAlteration: ac-bonus sull\'armatura concessa dalla stessa fonte coperto (Reinforced Chassis), il resto no', () => {
        const itemId = '{item|flags.system.itemGrants.reinforcedChassis.id}';
        expect(RULE_DETECTORS.ItemAlteration(occ('ItemAlteration', { property: 'ac-bonus', itemId }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ('ItemAlteration', { property: 'ac-bonus', itemId: 'someItem' }))).toBe('property:ac-bonus');
        expect(RULE_DETECTORS.ItemAlteration(occ('ItemAlteration', { property: 'traits', itemId }))).toBe('property:traits');
    });
    it('AdjustDegreeOfSuccess: all/check e le condizioni sul tiro sono coperti; restano le non leggibili e i selettori senza CD (L-K16-3b-5)', () => {
        const rule = { adjustment: { all: 'one-degree-better' }, predicate: ['a-toggle'] };
        const D = RULE_DETECTORS.AdjustDegreeOfSuccess;
        expect(D(occ('AdjustDegreeOfSuccess', { ...rule, selector: 'all' }))).toBeNull();
        expect(D(occ('AdjustDegreeOfSuccess', { ...rule, selector: 'check' }))).toBeNull();
        expect(D(occ('AdjustDegreeOfSuccess', { ...rule, selector: 'skill-check', predicate: ['x', 'check:total:natural:1', { gte: ['check:total:delta', -9] }] }))).toBeNull();
        expect(D(occ('AdjustDegreeOfSuccess', { ...rule, selector: 'skill-check', predicate: [{ or: ['check:total:natural:1', 'check:total:natural:20'] }] }))).toBe('d20-condition:skill-check');
        expect(D(occ('AdjustDegreeOfSuccess', { ...rule, selector: 'pd-recovery-check' }))).toBe('reminder-only:pd-recovery-check');
        // senza predicato: applicata da sola per un effetto o un oggetto, scartata per un talento
        expect(D(occ('AdjustDegreeOfSuccess', { adjustment: { all: 'one-degree-better' }, selector: 'perception' }, 'effects'))).toBeNull();
        expect(D(occ('AdjustDegreeOfSuccess', { adjustment: { all: 'one-degree-better' }, selector: 'perception' }, 'equipment'))).toBeNull();
        expect(D(occ('AdjustDegreeOfSuccess', { adjustment: { all: 'one-degree-better' }, selector: 'perception' }, 'feats'))).toBe('no-predicate:perception');
    });
    it('SubstituteRoll: iniziativa coperta, salvezza no', () => {
        expect(RULE_DETECTORS.SubstituteRoll(occ('SubstituteRoll', { selector: 'initiative' }))).toBeNull();
        expect(RULE_DETECTORS.SubstituteRoll(occ('SubstituteRoll', { selector: 'saving-throw' }))).toBe('selector:saving-throw');
    });
    it('DamageDice: il danno dell\'arma e\' letto, quello degli incantesimi no', () => {
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'strike-damage', diceNumber: 1, dieSize: 'd6' }))).toBeNull();
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'spell-damage', diceNumber: 1, dieSize: 'd6' }))).toBe('selector:spell-damage');
        // lotto F1: il dado di un Colpo concesso (`<colpo>-damage`) e quello della presa (`strike-damage`) sono letti; l'override degli incantesimi no
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'strike-damage', override: { dieSize: 'd8' } }))).toBeNull();
        // un override `<colpo>-damage` conta solo per le fonti provate su un Colpo reale (STRIKE_OVERRIDE_PROVEN): una fonte sconosciuta resta non coperta
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'jaws-damage', override: { dieSize: 'd8' } }))).toBe('override');
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'spell-damage', override: { dieSize: 'd10' } }))).toBe('override');
        expect(RULE_DETECTORS.DamageDice(occ('DamageDice', { selector: 'strike-damage', override: { damageType: 'void' } }))).toBe('override');
    });
    it('DamageDice senza dado: Magnetic Shot e\' coperta dal lettore di H6 (l\'eccezione viene PRIMA di `ammo-dice-without-die`); una munizione senza lettore no; un\'arma (Piston Gauntlets) si', () => {
        const rulesOf = (g: { rules?: unknown[] }) => (g.rules ?? []).find(r => (r as { key?: string }).key === 'DamageDice' && (r as { dieSize?: unknown }).dieSize === undefined) as Record<string, unknown>;
        const shot = getGear().find(g => g.name === 'Magnetic Shot (Lesser)')!;
        const shotRule = rulesOf(shot as never);
        expect(shotRule).toBeDefined();
        // con l'ordine sbagliato (il ramo senza dado per primo) questa riga darebbe `ammo-dice-without-die`
        expect(RULE_DETECTORS.DamageDice({ category: 'equipment', item: shot.name, id: shot.id, key: 'DamageDice', index: 0, rule: shotRule } as never)).toBeNull();
        // una munizione che H6 non legge (qui Rhino Shot con una regola senza dado inventata) resta non coperta
        const rhino = getGear().find(g => g.name === 'Rhino Shot')!;
        expect(RULE_DETECTORS.DamageDice({ category: 'equipment', item: rhino.name, id: rhino.id, key: 'DamageDice', index: 0, rule: shotRule } as never)).toBe('ammo-dice-without-die');
        const gauntlets = getWeapons().find(w => w.name === 'Piston Gauntlets')!;
        const gRule = rulesOf(gauntlets as never);
        expect(RULE_DETECTORS.DamageDice({ category: 'equipment', item: gauntlets.name, id: gauntlets.id, key: 'DamageDice', index: 0, rule: gRule } as never)).toBeNull();
    });
});

describe('K16 copertura delle regole (dati reali)', () => {
    it('ogni tipo di regola dei dati e\' classificato; riepilogo dei tipi parziali', () => {
        for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m as 'log').mockImplementation(() => {});
        const items: CoverageItem[] = [];
        // Categorie che il loader trasforma e corregge (errata, supplementi): si contano le regole come le vede l'app
        type Loaded = { id: string; name: string; level?: number; rules?: unknown };
        const loaded: Array<[string, Loaded[]]> = [
            ['feats', getFeats() as unknown as Loaded[]], ['heritages', getHeritages() as unknown as Loaded[]],
            ['ancestries', getAncestries() as unknown as Loaded[]], ['backgrounds', getBackgrounds() as unknown as Loaded[]],
            ['equipment', [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as unknown as Loaded[]],
        ];
        for (const [category, list] of loaded) for (const x of list) items.push({ category, name: x.name, id: x.id, level: x.level, rules: x.rules });
        const fromLoader = new Set(loaded.map(([c]) => c));
        // Il resto (azioni, incantesimi, condizioni, classi, libreria effetti, forme di battaglia) dal bundle grezzo
        for (const [category, mods] of Object.entries(data as Record<string, Record<string, { default?: unknown }>>)) {
            // `class-features` are counted below through loadClassFeatures (category `classfeature`); `deities` have no rules
            if (!mods || typeof mods !== 'object' || fromLoader.has(category) || category === 'class-features' || category === 'deities') continue;
            for (const m of Object.values(mods)) {
                const raw = (m.default ?? m) as { _id?: string; name?: string; system?: { level?: { value?: number }; rules?: unknown } };
                items.push({ category, name: raw.name ?? '?', id: raw._id, level: raw.system?.level?.value, rules: raw.system?.rules });
            }
        }
        const seen = new Set<string>();
        for (const f of loadClassFeatures().values()) {
            if (seen.has(f.id)) continue;
            seen.add(f.id);
            items.push({ category: 'classfeature', name: f.name, id: f.id, level: f.level, rules: f.rules });
        }
        for (const f of getAncestryFeatures()) items.push({ category: 'ancestryfeatures', name: f.name, level: f.level, rules: f.rules });
        // Effetti con una condizione concessa che la libreria NON ospita (taglia, Strike, PF temporanei: lotto F3, effetti con taglia a parte): le loro GrantItem restano non coperte
        for (const file of ['enlarge', 'enlarge-companion', 'divine-vessel', 'divine-vessel-9th-level']) {
            const raw = JSON.parse(fs.readFileSync(path.join('src/data/pf2e/spell-effects', `spell-effect-${file}.json`), 'utf8')) as { name: string; _id: string; system: { rules: Array<{ key?: string; uuid?: string }> } };
            if (getEffectLibrary().some(e => e.name === effectBaseName(raw.name))) continue;
            items.push({ category: 'effects', name: raw.name, id: raw._id, rules: raw.system.rules.filter(r => r.key === 'GrantItem' && /conditionitems/.test(r.uuid ?? '')) });
        }

        const report = checkRuleCoverage(collectRuleOccurrences(items), CLASSIFICATION, RULE_DETECTORS);
        const summary = Object.entries(report.byType)
            .sort((a, b) => b[1].total - a[1].total)
            .map(([k, s]) => ({ type: k, status: s.status, total: s.total, inReadSources: s.inReadSources, inDedicatedSources: s.inDedicatedSources, inNotReadSources: s.inNotReadSources, uncovered: s.uncovered, ignoredByDesign: s.ignoredByDesign, topForms: Object.entries(s.uncoveredByForm).sort((x, y) => y[1] - x[1]).slice(0, 12) }));
        fs.writeFileSync(path.join(OUT, 'rule-coverage.json'), JSON.stringify({ totalRules: report.totalRules, unhandledTotal: report.unhandledTotal, partialUncoveredTotal: report.partialUncoveredTotal, unclassified: report.unclassified, partialWithoutDetector: report.partialWithoutDetector, stale: report.stale, notReadByCategory: report.notReadByCategory, summary, uncovered: report.uncovered }, null, 1));
        // Riepilogo per il giocatore del log (non rosso)
        vi.restoreAllMocks();
        console.log(`[K16] regole: ${report.totalRules}; non coperte nei tipi parziali: ${report.partialUncoveredTotal}; tipi non gestiti (occorrenze): ${report.unhandledTotal}; dettaglio in ${OUT}/rule-coverage.json`);

        // ignoredOccurrences (lotto D7): solo le forme lette altrove o decise dal GM; ognuna trova davvero occorrenze (ignoredByDesign sale), le altre restano non coperte
        const ignoredKeys = Object.values(CLASSIFICATION.types).flatMap(c => Object.keys(c.ignoredOccurrences ?? {})).sort();
        // (dal lotto F3 ce ne sono altre, di FlatModifier, ActiveEffectLike, SubstituteRoll, TempHP, RollTwice ed EphemeralEffect, ognuna con il suo motivo; il lotto F1 ha le sue di DamageDice)
        expect(ignoredKeys).toEqual(expect.arrayContaining([
            'equipment/Chimera Flail|override',
            'feats/Aerial Piledriver|selector:strike-damage',
            'feats/Agile Shield Grip|override',
            'feats/Cutthroat Grapple|persistent',
            'feats/Persistent Boost|persistent',
            'feats/Bleeding Finisher|persistent',
            'feats/Blazing Talon Surge|persistent',
            "feats/Culvert's Collapse|persistent",
            'feats/Dazing Blow|override',
            'feats/Goring Charge|selector:horns-damage',
            'feats/Improvised Critical|crit-spec:solo-spunta-manuale',
            'feats/Secrets of Steel|crit-spec:solo-spunta-manuale',
            'feats/Magical Trickster|selector:spell-damage',
            'feats/Megaton Strike|not-read:read-elsewhere:traits',
            'feats/Sanctified Soul|not-read:read-elsewhere:traits',
            'feats/Stasian Smash|selector:sterling-dynamo-damage',
            'feats/Tiger Slash|selector:tiger-claw-damage',
            // triage 251 (classe B): una per tipo, l'elenco completo e' in docs/report/triage-251.md
            'feats/Blood Rising|property:traits',
            'feats/Animal Strength|selector:jaws-damage',
            'backgrounds/Art Tutor|pack:campaign-effects',
            'feats/Elemental Spark|not-read:item-choice:traits',
            // lotto R3: `-inline-damage` senza un tiro da alterare o con il tipo scelto al tavolo
            'feats/Versatile Mutation|not-read:inline-alteration',
            'feats/Pass Vengeful Judgment|not-read:inline-alteration',
            'feats/Explosion of Power|not-read:inline-alteration',
            'feats/Kobold Breath|not-read:inline-alteration',
            'feats/Essence Overflow|not-read:inline-alteration',
            'feats/Energized Spark|not-read:inline-alteration',
        ]));
        // occorrenze per chiave: ognuna ne ha almeno una (una voce obsoleta diventa rossa), non solo il totale per tipo
        const perKey = new Map<string, number>();
        for (const o of collectRuleOccurrences(items)) {
            if ((CLASSIFICATION.sources[o.category] ?? 'read') !== 'read') continue;
            const form = RULE_DETECTORS[o.key]?.(o);
            if (form === null || form === undefined) continue;
            const key = ignoredOccurrenceKey(o, form);
            perKey.set(key, (perKey.get(key) ?? 0) + 1);
        }
        // (tutte le voci obsolete in una volta sola: una voce che non trova piu' occorrenze non coperte va tolta da ruleCoverage.json)
        expect(ignoredKeys.filter(key => (perKey.get(key) ?? 0) < 1), 'voci di ignoredOccurrences senza occorrenze non coperte').toEqual([]);
        // Lotto D8: arma designata (Signature Weapon, Pristine Weapon, Aristocratic Arms, Tengu), munizione caricata, Shield Augmentation e Aura of Faith (offerta del catalogo)
        // sono lette; resta Secrets of Steel (specializzazione critica: Bespell Strikes non e' un effetto della scheda, lotto L4 del triage 251).
        // Elemental Spark (AdjustStrike) e' ignorata con motivo dal triage 251 (tipo versatile scelto al tiro, il tratto non cambia numeri)
        // + Conductive Weapon: la runa Folgorante e' resa dai suoi dadi (errata)
        expect(report.byType.AdjustStrike).toMatchObject({ uncovered: 0, ignoredByDesign: 4 });
        expect(report.byType.CriticalSpecialization).toMatchObject({ uncovered: 0, ignoredByDesign: 2 });
        // Lotto R3b (2026-11-24): le 14 fonti non coperte (17 occorrenze) scendono a 4 (4): sei `-inline-damage` ignorate con motivo, On Borrowed Time (dadi per Cursebound), Artokus's Fire
        // (tick sulla bomba), Energy Blessed (dadi di Energy Emanation) ed Elemental Wrath (tipo e tratto di Acid Splash) lette (docs/report/lotto-r3-k16.md); restano DamageAlteration 1 (Dokkaebi
        // Fire: tipo di danno e tratti di Ignition), DamageDice 2 (Stonebane, Gird Champion) e Secrets of Steel. Il tetto scende solo: una regola nuova non coperta lo fa fallire.
        // Lotto R4a: Stonebane (Colpo di Stonestrike Stance + spunta sul bersaglio) e Gird Champion (arma preferita e 1d6 del dominio) sono letti.
        // Lotto R4b: Dokkaebi Fire letto (elementalWrath.ts `withDokkaebiFire`: Ignition mentale, tratti illusione e mentale). Resta solo Secrets of Steel (Bespell Strikes non modellata): totale 1.
        expect(report.byType.DamageAlteration.uncovered, 'DamageAlteration non coperte').toBeLessThanOrEqual(0);
        expect(report.byType.DamageDice.uncovered, 'DamageDice non coperte').toBeLessThanOrEqual(0);
        // Lotto R5: Bespell Strikes (spunta del Colpo con il +1d6 e il tipo) e Secrets of Steel (spunta del +1d8 sul critico) letti; la specializzazione critica di Secrets of Steel resta la spunta manuale
        // dell'arma (ignorata con motivo): nessuna regola K16 non coperta.
        expect(report.partialUncoveredTotal, 'regole non coperte nei tipi parziali').toBeLessThanOrEqual(0);
        expect(report.unclassified, 'tipi di regola non classificati: aggiungili a src/audit/ruleCoverage.json').toEqual([]);
        expect(report.partialWithoutDetector, 'tipi "partial" senza rilevatore in ruleCoverage.ts').toEqual([]);
    });
});
