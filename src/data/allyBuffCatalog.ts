/**
 * Catalogo dei buff che un giocatore puo' offrire agli alleati nella sessione remota (fase 7, lotto L1).
 *
 * Solo dati scritti a mano, accanto al loader (mai in src/data/pf2e). La chiave e' stabile: viaggia in rete e non va
 * rinominata. Preferire voci gia' presenti in effect-library.json (`source.type === 'library'`, id Foundry dell'effetto);
 * le regole scritte a mano (`source.type === 'rules'`) servono solo dove la libreria non ha l'effetto.
 * I nomi italiani sono quelli gia' in translations/i18n (un test li confronta con `effectNameIt`).
 * Distanze italiane in metri (1,5 m = 5 ft).
 */

import type { AllyBuffEntry } from '../utils/allyOffers';
import type { EffectDef } from './effectLibrary';
import { ALLY_BUFF_DESCRIPTIONS_IT } from './allyBuffDescriptionsIt';

// Condividi Cacciatore (Share Hunter's Edge): Shared Prey (Ranger 14), Warden's Boon (8) e Triple Threat (20) danno a un alleato «i benefici di Hunt Prey e il tuo hunter's edge».
// Il bersaglio marcato e' un atomo del tiro (`target:mark:share-hunters-edge`): la scheda non ha bersagli, la spunta sul tiro e' la conferma «e' la preda condivisa».
// La gittata (ignora la penalita' del 2° incremento) non e' una regola qui: la legge `getRangePenaltyRules` mentre l'effetto e' attivo (sharedHuntersEdge.ts).
const SHARED_PREY_MARK = 'target:mark:share-hunters-edge';
/** Seek +2 e Track +2 (circostanza) contro la preda: i benefici di Hunt Prey che l'alleato riceve */
const SHARED_HUNT_PREY_RULES = [
    { key: 'FlatModifier', selector: 'perception', type: 'circumstance', value: 2, predicate: ['action:seek', SHARED_PREY_MARK] },
    { key: 'FlatModifier', selector: 'survival', type: 'circumstance', value: 2, predicate: ['action:track', SHARED_PREY_MARK] },
];
/** I talenti che concedono la preda a un alleato (slug e `_id` Foundry): basta averne uno al livello raggiunto */
const SHARED_PREY_FEATS = [
    { featSlug: 'shared-prey', featRawId: 'Aqhsx5duEpBgaPB0' },
    { featSlug: "warden's-boon", featRawId: 'oHra9QanDFpAZ4hh' }, // lo slug del loader tiene l'apostrofo
    { featSlug: 'triple-threat', featRawId: 'EHorYedQ8r05qAtk' },
] as const;
/** Campi comuni delle quattro voci: il numero (grado) e' il livello del Ranger, dal 8° (Warden's Boon) al 20° */
const SHARED_EDGE_COMMON = {
    category: 'ability',
    ownedBy: SHARED_PREY_FEATS,
    extraRuleKeys: true,
    rankIsLevel: true,
    minRank: 8,
    maxRank: 20,
    range: 'an ally of the ranger (the marked prey)',
    rangeIt: 'un alleato del Ranger (la preda marcata)',
} as const;

// B729, Giuramento del Difensore (Champion 2): «Allies in your champion's aura, not including you, get resistance 2 to damage dealt by creatures with the chosen trait [...]
// The resistance increases to 3 at 7th level, 4 at 12th level, and 5 at 17th level. [...] If a creature with the chosen trait triggers your champion's reaction and your champion's
// reaction grants resistance against the triggering damage, the resistance increases by 5.» Il tratto lo sceglie il Campione ogni giorno (scelta del talento, pannello situazionale)
// e viaggia nell'offerta (`choices.trait`); `@item.level` e' il livello del Campione (rankIsLevel). La resistenza e' sempre «condizionata» sulla scheda (vale solo contro quel tratto).
// Il +5 della reazione e' una SPUNTA di chi riceve (`OATH_REACTION_TOGGLE`, solo contro il danno che ha innescato la reazione; da spegnere dopo). Le resistenze contro lo stesso danno non si
// sommano: la reazione del Campione da' resistenza 2 + livello e il Giuramento la alza di 5 (come nell'effetto Foundry: `7 + @item.origin.level`), quindi con la spunta accesa il valore e'
// 7 + livello del Campione (non 3 + 5), e sostituisce quello base. Due regole per tratto con predicato opposto: mai due resistenze insieme.
const OATH_DEFENDER_TRAITS = ['aberration', 'celestial', 'dragon', 'fiend', 'undead'] as const;
/** La spunta del pannello situazionale di chi riceve: «la reazione del Campione mi da' resistenza» (atomo `self:effect:` come in Foundry: una spunta vera, mai un fatto della scheda) */
export const OATH_REACTION_TOGGLE = 'self:effect:champions-resistance';
const OATH_DEFENDER_RULES = OATH_DEFENDER_TRAITS.flatMap(trait => [false, true].map(boosted => ({
    key: 'Resistance', type: 'custom', definition: [`origin:trait:${trait}`],
    value: boosted ? '7 + @item.level' : '2 + floor((@item.level - 2) / 5)',
    predicate: [`oath-trait:${trait}`, boosted ? OATH_REACTION_TOGGLE : { not: OATH_REACTION_TOGGLE }],
})));

export const ALLY_BUFF_CATALOG: readonly AllyBuffEntry[] = [
    {
        // Courageous Anthem (trucchetto di composizione del Bardo): «You and all allies in the area gain a +1 status bonus to attack rolls, damage rolls, and saves against fear effects.»
        key: 'composition:courageous-anthem',
        traits: ['mental'],
        name: 'Courageous Anthem',
        nameIt: 'Inno di Coraggio',
        category: 'composition',
        source: { type: 'library', effectId: 'beReeFroAx24hj83' },
        range: '60-foot emanation',
        rangeIt: 'emanazione di 18 m',
        rounds: 1,
        lingers: true, // Lingering Composition: 3 o 4 round (B466)
    },
    {
        // Bless: «You and your allies gain a +1 status bonus to attack rolls while within the emanation.»
        key: 'spell:bless',
        traits: ['mental'],
        name: 'Bless',
        nameIt: 'Benedizione',
        category: 'spell',
        source: { type: 'library', effectId: 'Gqy7K6FnbLtwGpud' },
        includesSelf: true,
        range: '15-foot emanation',
        rangeIt: 'emanazione di 4,5 m',
        rounds: 10,
    },
    {
        // Aura of Life: «You and all allies in your champion's aura gain resistance 5 to void damage and a +1 status bonus to saves against void effects.»
        key: 'aura:champion:aura-of-life',
        name: 'Aura of Life',
        nameIt: 'Aura di Vita',
        category: 'aura',
        source: { type: 'library', effectId: 'FPuICuxBLiDaEbDX' },
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'aura-of-life', featRawId: 'YawVDUc9uzREIAnO' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // Aura of Righteousness: «You and all allies in your champion's aura gain resistance 5 to unholy spells, unholy Strikes, and other unholy effects.»
        key: 'aura:champion:aura-of-righteousness',
        name: 'Aura of Righteousness',
        nameIt: 'Aura di Rettitudine',
        category: 'aura',
        source: { type: 'library', effectId: 'L0hDj8vFk1IWh01L' },
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'aura-of-righteousness', featRawId: 'erCOcFZJPT2O3gwC' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // Aura of Determination: «You and all allies in your champion's aura gain a +1 status bonus to saving throws against mental, morph, and polymorph effects.»
        // Lotto C1: la scheda del campione la ha gia' come spunta propria (auraSelfEffects); qui l'offerta agli alleati.
        key: 'aura:champion:aura-of-determination',
        name: 'Aura of Determination',
        nameIt: 'Aura di Determinazione',
        category: 'aura',
        description: "You and all allies in your champion's aura gain a +1 status bonus to saving throws against mental, morph, and polymorph effects.",
        source: { type: 'rules', level: 14, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: [{ or: ['item:trait:mental', 'item:trait:morph', 'item:trait:polymorph'] }] }] },
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'aura-of-determination', featRawId: 'z7kwVNaCB4oJs3Fe' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // Divine Health (Champion 2): l'effetto «Granted by» dice «You gain a +1 status bonus to saves against diseases and poisons»; la regola Aura ha includesSelf falso,
        // quindi vale solo per gli alleati (il campione ha gia' il suo +1 dal privilegio) e non compare mai sulla scheda di chi la emana.
        key: 'aura:champion:divine-health',
        noteKeys: ['effects.note.divineHealthFlat'],
        name: 'Divine Health',
        nameIt: 'Salute Divina',
        category: 'aura',
        description: "You gain a +1 status bonus to saves against diseases and poisons (the champion's aura grants it to allies in the aura). It also applies to flat checks to recover from persistent poison damage: the sheet has no roll for those checks, so add it by hand.",
        source: { type: 'rules', level: 2, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: [{ or: ['item:trait:disease', 'item:trait:poison'] }] }] },
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'divine-health', featRawId: 'GNMy7NYfF3AQwHpN' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        key: 'aura:champion:oath-of-the-defender',
        name: 'Oath of the Defender',
        nameIt: 'Giuramento del Difensore',
        description: "Allies in your champion's aura (not including you) get resistance to damage dealt by creatures with the sworn trait: 2, 3 at 7th level, 4 at 12th, 5 at 17th (the level of the champion). If a creature with that trait triggers the champion's reaction and the reaction grants resistance against the triggering damage, the resistance increases by 5. If the creature deals more than one damage type at once, apply it only to the highest amount.",
        category: 'aura',
        source: { type: 'rules', level: 2, rules: OATH_DEFENDER_RULES },
        noteKeys: ['allyOffer.oathHighestNote'],
        choices: [{ flag: 'trait', rollOption: 'oath-trait', options: OATH_DEFENDER_TRAITS.map(value => ({ value })) }],
        offerChoicesFrom: 'oath-trait',
        rankFrom: 'level',
        rankIsLevel: true,
        minRank: 2,
        maxRank: 20,
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'oath-of-the-defender', featRawId: 'imBsp1Tg7KMut4Lf' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // B730, Aura di Fede (Champion 12): «Each willing ally in your champion's aura adds the holy trait to their Strikes if you're holy or adds the unholy trait to their Strikes if you're unholy.»
        // Il tratto dipende dalla santificazione del Campione (viaggia nell'offerta, `choices.trait`); chi accetta e' «alleato consenziente»: l'effetto aggiunge il tratto ai suoi Colpi (allyStrikeTraits.ts).
        key: 'aura:champion:aura-of-faith',
        name: 'Aura of Faith',
        nameIt: 'Aura di Fede',
        description: "You add the holy trait to your Strikes (the unholy trait, if the champion is unholy) while you are in the champion's aura.",
        category: 'aura',
        source: { type: 'rules', level: 12, rules: [
            { key: 'AdjustStrike', mode: 'add', property: 'traits', value: 'holy', predicate: ['faith-trait:holy'] },
            { key: 'AdjustStrike', mode: 'add', property: 'traits', value: 'unholy', predicate: ['faith-trait:unholy'] },
        ] },
        choices: [{ flag: 'trait', rollOption: 'faith-trait', options: [{ value: 'holy' }, { value: 'unholy' }] }],
        offerChoicesFrom: 'sanctification',
        extraRuleKeys: true,
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedBy: { featSlug: 'aura-of-faith', featRawId: '7sFhBYoz5GSBFNbY' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // Aura of Confidence (archetipo Cavaliere Aquila, 12): «You gain a +2 status bonus to saving throws against mental effects.» a te e agli alleati entro 15 ft.
        key: 'aura:eagle-knight:aura-of-confidence',
        traits: ['mental'],
        name: 'Aura of Confidence',
        nameIt: 'Aura di Fiducia',
        category: 'aura',
        description: 'You gain a +2 status bonus to saving throws against mental effects.',
        source: { type: 'rules', level: 12, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 2, predicate: ['item:trait:mental'] }] },
        range: '15-foot emanation',
        rangeIt: 'emanazione di 4,5 m',
        grantedBy: { featSlug: 'aura-of-confidence', featRawId: 'RXs4YB6Kie4MbgDs' },
    },
    // ── Lotto C1b: aure di talento e di oggetto che prima non avevano offerta. Le voci `rules` sono copiate dagli effetti Foundry (nome dell'effetto = nome della voce
    //    solo dove l'italiano esiste gia': per Overwatch Field e Ascended Celestial Nimbus la voce porta il nome del talento che la concede).
    {
        // Enlightened Presence (Monaco 16): «You and allies within 15 feet of you gain a +2 status bonus to Will saving throws against mental effects.»
        key: 'aura:monk:enlightened-presence',
        traits: ['mental'],
        name: 'Enlightened Presence',
        nameIt: 'Presenza Illuminata',
        description: 'You and allies within 15 feet of you gain a +2 status bonus to Will saving throws against mental effects.',
        category: 'aura',
        source: { type: 'rules', level: 16, rules: [{ key: 'FlatModifier', selector: 'will', type: 'status', value: 2, predicate: ['item:trait:mental'] }] },
        range: '15-foot emanation',
        rangeIt: 'emanazione di 4,5 m',
        grantedBy: { featSlug: 'enlightened-presence', featRawId: 'ROnjdPMvH0vkkWjQ' },
    },
    {
        // Overwatch Dedication (archetipo Overwatch 2) → effetto «Overwatch Field»: «You gain a +2 circumstance bonus to initiative rolls.» Raggio 30 ft (60 ft con Wide Overwatch, che richiede la Dedication).
        key: 'aura:overwatch:overwatch-field',
        name: 'Overwatch Field',
        nameIt: 'Campo di Sorveglianza',
        description: 'Overwatch field: when you roll Perception for initiative, you gain a +2 circumstance bonus to the initiative roll while within the overwatch field.',
        category: 'aura',
        // Testo: «When you roll Perception for initiative, you and allies within your overwatch field receive a +2 circumstance bonus on your initiative rolls»:
        // il predicato `perception` lega il bonus all'iniziativa tirata con Percezione (selettore «initiative-perception», come Battlefield Surveyor).
        source: { type: 'rules', level: 2, rules: [{ key: 'FlatModifier', selector: 'initiative', type: 'circumstance', value: 2, predicate: ['perception'] }] },
        range: '30-foot overwatch field (60 feet with Wide Overwatch)',
        rangeIt: "campo di sorveglianza di 9 m (18 m con Sorveglianza Ampia)",
        grantedBy: { featSlug: 'overwatch-dedication', featRawId: 't03Tc5I4B8RHsyqs' },
    },
    {
        // Ascended Celestial Dedication (12) → «Ascended Celestial Nimbus»: «You gain a +1 status bonus to saves against fear.» Solo gli alleati (includesSelf falso); l'aura e' il nimbo di luce di 30 ft.
        key: 'aura:ascended-celestial:nimbus',
        name: 'Ascended Celestial Nimbus',
        nameIt: 'Nimbo del Celeste Asceso',
        description: 'Ascended celestial nimbus: you gain a +1 status bonus to saves against fear while within the nimbus of bright light.',
        category: 'aura',
        source: { type: 'rules', level: 12, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: ['item:trait:fear'] }] },
        range: '30-foot radius of bright light (the nimbus)',
        rangeIt: 'raggio di 9 m di luce intensa (il nimbo)',
        grantedBy: { featSlug: 'ascended-celestial-dedication', featRawId: 'zDmc6JlvdVzHEtcE' },
    },
    {
        // Blessed Swiftness (benedizione del Campione, 3): «when the movement of one of your allies triggers an enemy's reaction while the ally is in your champion's aura, the ally gains
        // a +2 status bonus to all defenses against that reaction.» L'effetto Foundry (aura solo alleati, includesSelf falso) e' un +2 di stato a CA e tiri salvezza dietro un'opzione di tiro;
        // sulla scheda dell'alleato il predicato `movement-reaction` e' la conferma «la reazione e' scatenata dal mio movimento» (mai sempre attivo). La parte «+1,5 m di velocita'» e' su di se' (non e' dell'alleato).
        key: 'aura:champion:blessed-swiftness',
        name: 'Blessed Swiftness',
        nameIt: 'Rapidità Benedetta',
        description: "When your movement triggers an enemy's reaction while you are in the champion's aura, you gain a +2 status bonus to all defenses (AC and saving throws) against that reaction.",
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: ['ac', 'fortitude', 'reflex', 'will'], type: 'status', value: 2, predicate: ['movement-reaction'] }] },
        range: "champion's aura (15 feet; 30 feet with Expand Aura)",
        rangeIt: "aura del campione (4,5 m; 9 m con Espandere l'Aura)",
        grantedByFeature: { blessing: 'blessed-swiftness' },
        requiresToggle: 'self:effect:champions-aura',
    },
    {
        // Hopeful Athamaru (retaggio): «a 10-foot aura that grants any ally in it a +1 circumstance bonus to saving throws against fear» (aura solo alleati: per Player Core non sei alleato di te stesso).
        key: 'aura:heritage:hopeful-athamaru',
        traits: ['mental'],
        name: 'Hopeful Athamaru',
        nameIt: 'Athamaru Aspirante',
        description: 'Any ally in the 10-foot aura gains a +1 circumstance bonus to saving throws against fear (an emotion and mental effect).',
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', value: 1, predicate: ['item:trait:fear'] }] },
        range: '10-foot aura',
        rangeIt: 'aura di 3 m',
        grantedByHeritage: { heritageSlug: 'hopeful-athamaru', heritageRawId: 'yEQSw61sNRvgPy4T' },
    },
    // Undying Conviction (condiviso 4) NON ha voce: «Undead creatures under your control» sono i non morti al comando del concedente, non i PG alleati, e il canale
    // delle offerte non distingue i destinatari ne' modella i compagni/evocati non morti come bersagli. Resta testo del talento (report lotto C1b).
    {
        // Primal Aegis (Druido 18): «You gain resistance to acid, cold, electricity, fire, vitality, and void damage» pari al modificatore di Saggezza del druido (il grado pubblicato = quel modificatore, letto come @item.level).
        key: 'aura:druid:primal-aegis',
        name: 'Primal Aegis',
        nameIt: 'Egida Primeva',
        description: "You gain resistance to acid, cold, electricity, fire, vitality, and void damage equal to the druid's Wisdom modifier (the rank of this effect is that value).",
        category: 'aura',
        source: {
            type: 'rules',
            level: 1, // il numero e' il grado pubblicato (`@item.level` = modificatore di Saggezza), non il livello del talento
            rules: ['acid', 'cold', 'electricity', 'fire', 'vitality', 'void'].map(type => ({ key: 'Resistance', type, value: '@item.level' })),
        },
        range: '30-foot emanation',
        rangeIt: 'emanazione di 9 m',
        grantedBy: { featSlug: 'primal-aegis', featRawId: 'AbjVJIBdNjbQbVnV' },
        rankFrom: 'wisdom-mod',
        minRank: 1,
        maxRank: 10,
    },
    {
        // Area Armor (Guardiano 4): «While you're wearing medium or heavy armor, allies adjacent to you gain a +1 circumstance bonus to Reflex saves against area effects. If you're a master in your armor, the bonus is +2 instead.»
        // Il grado pubblicato (1 o 2) e' il bonus; senza armatura media o pesante non c'e' offerta. «Effetto ad area» e' una conferma sul tiro dell'alleato.
        key: 'aura:guardian:area-armor',
        name: 'Area Armor',
        nameIt: "Armatura d'Area",
        description: "Allies adjacent to you gain a +1 circumstance bonus to Reflex saves against area effects (+2 if you are a master in your armor; the rank of this effect is the bonus).",
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'reflex', type: 'circumstance', value: '@item.level', predicate: ['area-effect'] }] },
        range: 'adjacent allies',
        rangeIt: 'alleati adiacenti',
        grantedBy: { featSlug: 'area-armor', featRawId: 'hzJl9iJzKvPcvZcI' },
        rankFrom: 'armor-mastery',
        minRank: 1,
        maxRank: 2,
    },
    {
        // Forge Warden (scudo 10): «You and any adjacent allies have fire resistance 5 while you have the shield raised.»
        key: 'aura:item:forge-warden',
        name: 'Forge Warden',
        nameIt: 'Guardiano della Forgia',
        description: 'You and any adjacent allies have fire resistance 5 while the bearer has the shield raised.',
        category: 'aura',
        source: { type: 'rules', level: 10, rules: [{ key: 'Resistance', type: 'fire', value: 5 }] },
        range: 'adjacent allies (shield raised)',
        rangeIt: 'alleati adiacenti (scudo alzato)',
        grantedByItem: { itemId: 'NoTUhKkiTY5BQU5T', raisedShield: true },
    },
    {
        // Shield of the Unified Legion (scudo 20): «You gain a +2 circumstance bonus to AC so long as you are within 30 feet of the shield's wielder and they have the shield raised.» Solo gli alleati.
        key: 'aura:item:shield-of-the-unified-legion',
        name: 'Shield of the Unified Legion',
        nameIt: 'Scudo della Legione Unificata',
        description: "You gain a +2 circumstance bonus to AC so long as you are within 30 feet of the shield's wielder and they have the shield raised.",
        category: 'aura',
        source: { type: 'rules', level: 20, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 2 }] },
        range: '30 feet of the wielder (shield raised)',
        rangeIt: "entro 9 m da chi impugna lo scudo (scudo alzato)",
        grantedByItem: { itemId: 'PlYr5AhYwHIztMw2', raisedShield: true },
    },
    // ── Bonus di scudo dati a un alleato (lotto fix-scudi-effetti). Solo offerte: chi concede non e' alleato di se stesso, e in libreria l'effetto verrebbe suggerito proprio a lui.
    //    «Il bonus del tuo scudo» e' il numero dell'offerta (`rankFrom: 'shield-bonus'`, letto come `@item.level`). Senza lo scudo richiesto l'offerta cade
    //    (`dropAllyOffersWithoutShield`) e chi l'aveva accettata perde l'effetto (`reconcileAllyEffects`); non vale per le voci `shieldOnlyToOffer`.
    //    «Fino all'inizio del tuo prossimo turno» = `rounds: 1`: il conto cala all'inizio del turno di chi offre.
    {
        // Difesa a Tappeto (Guardiano 14, impeto): «Raise a Shield. Until the start of your next turn or until you no longer have your shield raised, each ally that ends their turn adjacent to you gains the benefits of your raised shield.»
        key: 'ability:guardian:blanket-defense',
        noteKeys: ['effects.note.allyShieldBlock'],
        name: 'Blanket Defense',
        nameIt: 'Difesa a Tappeto',
        description: "You gain the circumstance bonus to AC of the guardian's raised shield, if you ended your turn adjacent to the guardian. The guardian can Shield Block a hit against you.",
        category: 'ability',
        // `level: 1` perche' il numero e' il bonus dello scudo, non il livello del talento (il livello base e' il minimo del numero)
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: '@item.level' }] },
        range: 'allies that end their turn adjacent, shield raised',
        rangeIt: 'alleati che finiscono il turno adiacenti, a scudo alzato',
        ownedBy: [{ featSlug: 'blanket-defense', featRawId: 'wbKzD4D3VHbD6OiL' }],
        requiresShield: 'raised',
        rankFrom: 'shield-bonus',
        minRank: 1,
        maxRank: 6,
        rounds: 1,
    },
    {
        // Scudo dalle Frecce (Guardiano 8, reazione): «Your adjacent ally gains a +4 circumstance bonus to AC against the triggering attack.» Con Scudo dagli Incantesimi (18) anche contro gli attacchi a distanza non fisici.
        // Un solo attacco: la spunta della CA di chi riceve (`shield-from-arrows-attack`), mai sempre attivo.
        key: 'ability:guardian:shield-from-arrows',
        name: 'Shield from Arrows',
        nameIt: 'Scudo dalle Frecce',
        description: "You gain a +4 circumstance bonus to AC against the triggering ranged attack.",
        category: 'ability',
        source: { type: 'rules', level: 8, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 4, predicate: ['shield-from-arrows-attack'] }] },
        range: 'an adjacent ally, shield raised',
        rangeIt: 'un alleato adiacente, a scudo alzato',
        ownedBy: [{ featSlug: 'shield-from-arrows', featRawId: 'wzJnJI6d2PaoTZIZ' }],
        requiresShield: 'raised',
        rounds: 1,
    },
    // ── Tattiche del Comandante che cambiano un numero sulla scheda del compagno (le altre danno solo azioni o reazioni: niente offerta).
    //    Si offrono se la tattica e' preparata e, se il testo la chiede, con l'aura dello stendardo accesa. «Fino alla fine del tuo prossimo turno» = due round:
    //    l'offerta perde un round a inizio turno, quindi resta per tutto il turno dopo e cade all'inizio di quello seguente (con 1 cadrebbe prima del turno utile).
    //    `includesSelf` solo dove il segnale va a TUTTI i compagni (il comandante e' uno di loro): spegnere la propria carta ritira l'offerta.
    {
        key: 'ability:commander:mountaineering-training',
        name: 'Mountaineering Training',
        nameIt: 'Addestramento Alpinistico',
        description: 'You have a climb Speed of 20 feet until the end of the commander\'s next turn.',
        category: 'ability',
        source: { type: 'rules', level: 1, rules: [{ key: 'BaseSpeed', selector: 'climb', value: 20 }] },
        range: 'all squadmates of the commander',
        rangeIt: 'tutti i compagni di squadra del comandante',
        ownedBy: { tactic: 'Mountaineering Training' },
        includesSelf: true,
        rounds: 2,
    },
    {
        key: 'ability:commander:naval-training',
        name: 'Naval Training',
        nameIt: 'Addestramento Navale',
        description: 'You have a swim Speed of 20 feet until the end of the commander\'s next turn.',
        category: 'ability',
        source: { type: 'rules', level: 1, rules: [{ key: 'BaseSpeed', selector: 'swim', value: 20 }] },
        range: 'all squadmates of the commander',
        rangeIt: 'tutti i compagni di squadra del comandante',
        ownedBy: { tactic: 'Naval Training' },
        includesSelf: true,
        rounds: 2,
    },
    {
        // «until the end of your next turn, you and each ally count as Following the Expert for any checks to hide or sneak and can ignore the noisy trait»: facoltativo sul tiro (solo
        // Nascondersi e Muoversi Furtivamente). Il testo non dice chi è l'esperto: il grado lo sceglie chi offre. Come l'effetto Seguire l'Esperto: +2/+3/+4, +1 con Keen Follower
        // a esperto e maestro, e il proprio livello per chi non è addestrato. La scelta ha un rollOption suo: quello di Seguire l'Esperto si sovrascriverebbe.
        key: 'ability:commander:shadows-in-the-moonlight',
        name: 'Shadows in the Moonlight',
        nameIt: 'Ombre al Chiaro di Luna',
        description: 'You are Following the Expert for checks to Hide and Sneak until the end of the commander\'s next turn: add the bonus on the roll (if you are untrained in Stealth, also add your level) and ignore the noisy trait of your armor.',
        category: 'ability',
        source: {
            type: 'rules', level: 1,
            rules: [
                ...([['expert', 2], ['master', 3], ['legendary', 4]] as const).flatMap(([rank, bonus]) => {
                    const rule = (value: number, ...keen: unknown[]) => ({
                        key: 'FlatModifier', selector: 'stealth', type: 'circumstance', value,
                        predicate: [`shadows-in-the-moonlight:proficiency:rank:fte-${rank}`, { or: ['action:hide', 'action:sneak'] }, ...keen],
                    });
                    return rank === 'legendary' ? [rule(bonus)] : [rule(bonus, { not: 'feat:keen-follower' }), rule(bonus + 1, 'feat:keen-follower')];
                }),
                { key: 'FlatModifier', selector: 'stealth', type: 'proficiency', value: '@actor.level', predicate: [{ not: 'skill:stealth:rank:1' }, { or: ['action:hide', 'action:sneak'] }] },
            ],
        },
        noteKeys: ['effects.note.shadowsInTheMoonlight'],
        choices: [{ flag: 'followTheExpertProficiency', rollOption: 'shadows-in-the-moonlight:proficiency:rank', options: [{ value: 'fte-expert' }, { value: 'fte-master' }, { value: 'fte-legendary' }] }],
        range: 'all squadmates in the banner aura',
        rangeIt: 'tutti i compagni nell\'aura dello stendardo',
        ownedBy: { tactic: 'Shadows in the Moonlight' },
        includesSelf: true,
        rounds: 2,
    },
    {
        // «While Delaying or Readying, they gain a +1 circumstance bonus to AC and saving throws until the end of your next turn»
        key: 'ability:commander:wait-for-it',
        name: 'Wait For It...',
        nameIt: 'Aspetta...',
        description: 'While you are Delaying or have an action Readied, you gain a +1 circumstance bonus to AC and saving throws. Remove this effect when you stop Delaying or use the Readied action.',
        category: 'ability',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: ['ac', 'fortitude', 'reflex', 'will'], type: 'circumstance', value: 1 }] },
        range: 'up to two squadmates in the banner aura who are Delaying or Readying',
        rangeIt: 'fino a due compagni nell\'aura dello stendardo che stanno Ritardando o hanno Preparato un\'azione',
        ownedBy: { tactic: 'Wait For It...' },
        rounds: 2,
    },
    {
        // «a circumstance bonus to their check equal to the number of squadmates that used their reaction to assist (maximum +4)»
        key: 'ability:commander:the-bigger-they-are',
        name: 'The Bigger They Are',
        nameIt: 'Più Grandi Sono',
        description: 'A circumstance bonus to your check to Reposition, Shove or Trip, equal to the number of squadmates assisting (maximum +4).',
        category: 'ability',
        source: {
            type: 'rules',
            level: 1,
            rules: [1, 2, 3, 4].map(n => ({
                key: 'FlatModifier', selector: 'athletics', type: 'circumstance', value: n,
                predicate: [`assisting:${n}`, { or: ['action:reposition', 'action:shove', 'action:trip'] }],
            })),
        },
        choices: [{ flag: 'assisting', rollOption: 'assisting', options: [{ value: '1' }, { value: '2' }, { value: '3' }, { value: '4' }] }],
        range: 'one squadmate in the banner aura',
        rangeIt: 'un compagno nell\'aura dello stendardo',
        ownedBy: { tactic: 'The Bigger They Are' },
        rounds: 1,
    },
    {
        // «a bonus to precision damage equal to half your level on their next successful Strike before the end of your next turn»: facoltativo sul tiro (solo contro la creatura appena scoperta)
        key: 'ability:commander:seek-and-destroy',
        name: 'Seek and Destroy',
        nameIt: 'Cercare e Distruggere',
        description: 'Precision damage equal to half the commander\'s level on your next successful Strike against a creature newly observed with Seek and Destroy.',
        category: 'ability',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'damage', type: 'untyped', damageCategory: 'precision', value: 'floor(@item.level/2)', predicate: ['seek-and-destroy-target'] }] },
        rankFrom: 'level',
        rankIsLevel: true,
        minRank: 1,
        maxRank: 20,
        range: 'up to two squadmates in the banner aura',
        rangeIt: 'fino a due compagni nell\'aura dello stendardo',
        ownedBy: { tactic: 'Seek and Destroy' },
        rounds: 2,
    },
    {
        // Recupero Schermato (Comandante 4): «When you use Battle Medicine on an ally while wielding a shield, they gain a +1 circumstance bonus to AC and Reflex saves that lasts until the start of your next turn or until they are no longer adjacent to you.»
        // Basta lo scudo in mano (rotto non vale) quando si usa Medicina di Combattimento; dopo, riporlo o romperlo non toglie nulla (`shieldOnlyToOffer`).
        key: 'ability:commander:shielded-recovery',
        name: 'Shielded Recovery',
        nameIt: 'Recupero Schermato',
        description: 'You gain a +1 circumstance bonus to AC and Reflex saves while you are adjacent to the commander.',
        category: 'ability',
        source: { type: 'rules', level: 4, rules: [{ key: 'FlatModifier', selector: ['ac', 'reflex'], type: 'circumstance', value: 1 }] },
        range: 'the ally you used Battle Medicine on, while adjacent',
        rangeIt: "l'alleato su cui hai usato Medicina di Combattimento, finché adiacente",
        ownedBy: [{ featSlug: 'shielded-recovery', featRawId: 'xhqteilfGucKMGkU' }],
        requiresShield: 'held',
        shieldOnlyToOffer: true,
        rounds: 1,
    },
    {
        // Scudi dello Spirito (focalizzazione del Campione): «While one of your allies is in your champion's aura, the shields grant them a +1 status bonus to AC, and each time an enemy makes an attack against the ally, the enemy takes 1d4 spirit damage.»
        // Il danno e' contro il nemico: riga di promemoria sulla carta, nessuna regola.
        key: 'spell:shields-of-the-spirit',
        areaAllies: true,
        name: 'Shields of the Spirit',
        nameIt: 'Scudi dello Spirito',
        description: "You gain a +1 status bonus to AC while in the champion's aura. Each time an enemy attacks you, it takes spirit damage.",
        category: 'spell',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 }] },
        noteKeys: ['effects.note.shieldsOfTheSpirit'],
        range: "champion's aura, 15 feet (30 with Expand Aura), shield raised",
        rangeIt: "aura del campione, 4,5 m o 9 m con Espandere l'Aura, a scudo alzato",
        ownedBy: { spell: 'Shields of the Spirit' },
        requiresShield: 'raised',
        rounds: 1,
    },
    {
        // Sicurezza (Campione 4): «you can choose one ally in your champion's aura to gain a spirit shield that accompanies it. For 1 minute, that ally gains the benefits of shields of the spirit, even while the ally isn't in your champion's aura and even if your shield isn't raised.»
        key: 'ability:champion:security',
        name: 'Security',
        nameIt: 'Sicurezza',
        description: "A spirit shield accompanies you for 1 minute: a +1 status bonus to AC, and each time an enemy attacks you it takes spirit damage.",
        category: 'ability',
        source: { type: 'rules', level: 4, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 }] },
        noteKeys: ['effects.note.shieldsOfTheSpirit'],
        range: 'one ally, companion shield',
        rangeIt: 'un solo alleato, scudo compagno',
        ownedBy: [{ featSlug: 'security', featRawId: 'YAr465ZVQ4blqDzT' }],
        rounds: 10,
    },
    {
        // Sicurezza Superiore (Campione 8): «While the companion shield is in effect, if your shield is raised, the ally with the companion shield gets the same bonus to AC your shield grants, and you can trigger Shield Block if that ally would meet the trigger.»
        key: 'ability:champion:greater-security',
        noteKeys: ['effects.note.allyShieldBlock'],
        name: 'Greater Security',
        nameIt: 'Sicurezza Superiore',
        description: "While the champion's shield is raised, you get the same bonus to AC it grants, and the champion can Shield Block for you.",
        category: 'ability',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: '@item.level' }] },
        range: 'the ally with the companion shield, shield raised',
        rangeIt: "l'alleato con lo scudo compagno, a scudo alzato",
        ownedBy: [{ featSlug: 'greater-security', featRawId: '3aolZmAj0ue8vc6q' }],
        requiresShield: 'raised',
        // Dura quanto lo scudo compagno (1 minuto): abbassando lo scudo si ferma, rialzandolo torna
        pausesWithoutShield: true,
        rankFrom: 'shield-bonus',
        minRank: 1,
        maxRank: 6,
        rounds: 10,
    },
    {
        // Beneficio Paragone (Scudo), Taumaturgo 17: «When you have your shield implement raised, the circumstance bonuses from your shield (both to AC and to saves against spells and other magic effects) also apply to all your allies within 15 feet.»
        // Ai tiri salvezza il bonus e' di stato, come il beneficio da adepto del Taumaturgo stesso e l'effetto Foundry; contro la magia: spunta sul tiro.
        key: 'aura:thaumaturge:shield-paragon',
        noteKeys: ['effects.note.allyShieldBlock'],
        name: 'Paragon Benefit (Shield)',
        nameIt: 'Beneficio Paragone (Scudo)',
        description: "You gain the thaumaturge's shield bonus to AC and, against spells and other magic effects, to saving throws. The thaumaturge can Shield Block for you.",
        category: 'aura',
        source: {
            type: 'rules',
            level: 1,
            rules: [
                { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: '@item.level' },
                { key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: '@item.level', predicate: ['defend-against-magic'] },
            ],
        },
        range: 'allies within 15 feet, shield raised',
        rangeIt: 'alleati entro 4,5 m, a scudo alzato',
        grantedByParagon: 'shield',
        requiresShield: 'raised',
        rankFrom: 'shield-bonus',
        minRank: 1,
        maxRank: 6,
    },
    {
        // Shadowpiercer (arma 23): «You gain a +2 status bonus to saving throws against darkness and shadow effects.» Aura di 60 ft per gli alleati.
        key: 'aura:item:shadowpiercer',
        name: 'Shadowpiercer',
        nameIt: 'Perforaombre',
        description: 'You gain a +2 status bonus to saving throws against darkness and shadow effects.',
        category: 'aura',
        source: { type: 'rules', level: 23, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 2, predicate: [{ or: ['item:trait:darkness', 'item:trait:shadow'] }] }] },
        range: '60-foot aura',
        rangeIt: 'aura di 18 m',
        grantedByItem: { itemId: 'ehvsr3D5tgdyUF4E', wieldedOnly: true }, // arma: vale solo impugnata (held-in-one-hand), non basta averla addosso
    },
    {
        // Standard of the Primeval Howl (oggetto 10): «Creatures in a 20-foot emanation gain a +1 item bonus to initiative checks.» Chi lo regge non la riceve (includesSelf falso).
        key: 'aura:item:standard-of-the-primeval-howl',
        traits: ['mental'],
        name: 'Standard of the Primeval Howl',
        nameIt: "Stendardo dell'Ululato Primordiale",
        description: 'Creatures in a 20-foot emanation gain a +1 item bonus to initiative checks.',
        category: 'aura',
        source: { type: 'rules', level: 10, rules: [{ key: 'FlatModifier', selector: 'initiative', type: 'item', value: 1 }] },
        range: '20-foot emanation',
        rangeIt: 'emanazione di 6 m',
        grantedByItem: { itemId: 'isWSWeuJR2cYVdfi' },
    },
    {
        // The Hollow Star (oggetto 9): «Any creature within the bright light of the Hollow Star gains a +1 item bonus to Occultism checks.» (La parte sui Dero, stordimento 1, e' una condizione sul nemico: non modellata.)
        key: 'aura:item:the-hollow-star',
        name: 'The Hollow Star',
        nameIt: 'La Stella Cava',
        description: 'Any creature within the bright light of the Hollow Star gains a +1 item bonus to Occultism checks.',
        category: 'aura',
        source: { type: 'rules', level: 9, rules: [{ key: 'FlatModifier', selector: 'occultism', type: 'item', value: 1 }] },
        range: '60-foot radius of bright light',
        rangeIt: 'raggio di 18 m di luce intensa',
        grantedByItem: { itemId: 'MPwrN4KBPycME0tl' },
    },
    {
        // Demon's Knot (artefatto 15, maledetto): «Creatures within 30 feet of the demon's knot feel a subtle urge to acquire the necklace and take a –1 status penalty to Will saves.» L'effetto «Aura: Demon's Knot» e' una penalita' -1 di stato ai TS di Volonta'
        // per chiunque sia nel raggio, anche chi lo indossa (includesSelf). Collana: vale se e' indossata.
        key: 'aura:item:demons-knot',
        name: "Demon's Knot",
        nameIt: 'Nodo del Demone',
        description: 'Creatures within 30 feet of the demon\'s knot take a -1 status penalty to Will saves.',
        category: 'aura',
        source: { type: 'rules', level: 15, rules: [{ key: 'FlatModifier', selector: 'will', type: 'status', value: -1 }] },
        range: '30-foot radius',
        rangeIt: 'raggio di 9 m',
        grantedByItem: { itemId: '2TANKQXO6xntX5MT' },
    },
    // ── Lotto C1c: stendardi magici del Comandante (oggetti `aura, magical`, «affixed or held in one hand»). Valgono per chi li regge e per gli alleati entro 30 ft,
    //    anche senza essere Comandante (la prima regola Aura dell'oggetto ha `not magical-commanders-banner`); l'offerta nasce dall'oggetto in uso, come le altre aure di oggetto.
    {
        // Dawnfire Beacon (Major, 13): «a +1 status bonus to saving throws against unholy effects to all creatures within the banner's aura.»
        key: 'aura:item:dawnfire-beacon-major',
        name: 'Dawnfire Beacon (Major)',
        nameIt: "Faro del Fuoco dell'Alba (Maggiore)",
        description: "A +1 status bonus to saving throws against unholy effects to all creatures within the banner's aura.",
        category: 'aura',
        source: { type: 'rules', level: 13, rules: [{ key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, predicate: ['item:trait:unholy'] }] },
        range: "30-foot aura of the banner",
        rangeIt: "aura di 9 m dello stendardo",
        grantedByItem: { itemId: 'a0qkmzbhgq6o1eSU' },
    },
    {
        // Hexwise Banner (10): «You and allies within the banner's aura gain resistance 5 to damage from spells» (la Maggiore, 20, 10): voce per grado, ognuna con l'oggetto suo.
        key: 'aura:item:hexwise-banner',
        noteKeys: ['effects.note.hexwiseFirstInstance'],
        name: 'Hexwise Banner',
        nameIt: 'Stendardo delle Fatture',
        description: "You and allies within the banner's aura gain resistance 5 to damage from spells; for spells that apply multiple instances of damage this applies only to the first instance.",
        category: 'aura',
        source: { type: 'rules', level: 10, rules: [{ key: 'Resistance', type: 'spells', value: 5 }] },
        range: "30-foot aura of the banner",
        rangeIt: "aura di 9 m dello stendardo",
        grantedByItem: { itemId: 'VGsfKBMHnz1gDPdg' },
    },
    {
        key: 'aura:item:hexwise-banner-major',
        noteKeys: ['effects.note.hexwiseFirstInstance'],
        name: 'Hexwise Banner (Major)',
        nameIt: 'Stendardo delle Fatture (Maggiore)',
        description: "You and allies within the banner's aura gain resistance 10 to damage from spells; for spells that apply multiple instances of damage this applies only to the first instance.",
        category: 'aura',
        source: { type: 'rules', level: 20, rules: [{ key: 'Resistance', type: 'spells', value: 10 }] },
        range: "30-foot aura of the banner",
        rangeIt: "aura di 9 m dello stendardo",
        grantedByItem: { itemId: 'DIabdidLZbSbq767' },
    },
    // Blazing Banner (4 / Greater 12 / Major 19): «Whenever you or an ally within the banner's aura critically succeeds with a Strike, the Strike deals an additional 1d4 [1d6, 1d8] persistent fire damage.»
    // Knave's Standard (4 / 12 / 19): «[...] critically succeeds with a Strike against an off-guard target, the Strike deals an additional 1d4 [1d6, 1d8] precision damage.»
    // Il persistente e' un promemoria sul tiro (`persistentReminder`, mai nel totale); «fuori guardia» e' la spunta sul tiro (`target:condition:off-guard`): la scheda non ha bersagli.
    ...([
        ['blazing-banner', 'Blazing Banner', 'Stendardo Ardente', 'LTepkOAQfuMKj401', 4, 'd4', ''],
        ['blazing-banner-greater', 'Blazing Banner (Greater)', 'Stendardo Ardente (Superiore)', 'WZjEGBpI5evPkZTj', 12, 'd6', ''],
        ['blazing-banner-major', 'Blazing Banner (Major)', 'Stendardo Ardente (Maggiore)', '6ULZ5To69HSNrfzE', 19, 'd8', ''],
        ['knaves-standard', "Knave's Standard", 'Stendardo del Furfante', 'itn5hOuobNvNaHw1', 4, 'd4', 'knave'],
        ['knaves-standard-greater', "Knave's Standard (Greater)", 'Stendardo del Furfante (Superiore)', 'EMll5weE2BlIic2a', 12, 'd6', 'knave'],
        ['knaves-standard-major', "Knave's Standard (Major)", 'Stendardo del Furfante (Maggiore)', '1BOmEKzD9ADuAn55', 19, 'd8', 'knave'],
    ] as const).map(([slug, name, nameIt, itemId, level, die, kind]): AllyBuffEntry => ({
        key: `aura:item:${slug}`,
        name,
        nameIt,
        description: kind === 'knave'
            ? `Whenever you or an ally within the banner's aura critically succeeds with a Strike against an off-guard target, the Strike deals an additional 1${die} precision damage.`
            : `Whenever you or an ally within the banner's aura critically succeeds with a Strike, the Strike deals an additional 1${die} persistent fire damage.`,
        category: 'aura',
        source: {
            type: 'rules',
            level,
            rules: [kind === 'knave'
                ? { key: 'DamageDice', selector: 'strike-damage', category: 'precision', diceNumber: 1, dieSize: die, critical: true, slug, predicate: ['target:condition:off-guard'] }
                : { key: 'DamageDice', selector: 'strike-damage', category: 'persistent', damageType: 'fire', diceNumber: 1, dieSize: die, critical: true, slug, persistentReminder: true }],
        },
        range: '30-foot aura of the banner',
        rangeIt: 'aura di 9 m dello stendardo',
        extraRuleKeys: true,
        grantedByItem: { itemId },
    })),
    // Banner of the Restful (4 / Greater 12 / Major 19): «You and allies within the banner's aura gain a +1 [+2, +3] item bonus to Perception DCs and protection from severe cold and heat.»
    // La scheda non mostra la CD di Percezione (nessun consumatore legge `perception-dc`): niente regola inerte, l'effetto e' solo un PROMEMORIA con il numero del grado e il
    // freddo/caldo intenso, scritto (EN/IT) come riga della carta dell'effetto ricevuto (`noteKeys`), da aggiungere a mano alla CD di Percezione.
    ...([
        ['banner-of-the-restful', 'Banner of the Restful', 'Stendardo del Riposo', 'xldy59c3WDGYlAYs', 4, 1],
        ['banner-of-the-restful-greater', 'Banner of the Restful (Greater)', 'Stendardo del Riposo (Superiore)', 'gIzTEarIzmm037vP', 12, 2],
        ['banner-of-the-restful-major', 'Banner of the Restful (Major)', 'Stendardo del Riposo (Maggiore)', 'NpyFguDxjWng8MLU', 19, 3],
    ] as const).map(([slug, name, nameIt, itemId, level, bonus]): AllyBuffEntry => ({
        key: `aura:item:${slug}`,
        name,
        nameIt,
        description: `Reminder (the sheet does not show the Perception DC): you gain a +${bonus} item bonus to your Perception DC, and protection from severe cold and heat, while you are within the banner's aura. Add it by hand.`,
        category: 'aura',
        source: { type: 'rules', level, rules: [] },
        noteKeys: [`effects.note.restfulBanner${bonus}`],
        range: '30-foot aura of the banner',
        rangeIt: 'aura di 9 m dello stendardo',
        grantedByItem: { itemId },
    })),
    {
        // Stendardo del Comandante (privilegio): «a +1 status bonus to Will saves and DCs against fear effects» a te e agli alleati nell'emanazione di 30 ft, finche' lo stendardo e' visibile
        // e in tuo possesso (o piantato: l'origine passa allo stendardo, vale lo stesso). Si offre con la spunta `commanders-banner` accesa («sospendi/riprendi» del testo, o stendardo tolto dal nemico).
        // Con Glorious Banner (20) la voce cede il posto a quella del talento.
        key: 'aura:commander:commanders-banner',
        traits: ['mental'],
        name: "Commander's Banner",
        nameIt: 'Stendardo del Comandante',
        description: "A +1 status bonus to Will saves and DCs against fear effects, while your banner is visible and in the commander's possession (or planted).",
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'will', type: 'status', value: 1, predicate: ['item:trait:fear'] }] },
        range: "30-foot emanation of the banner (40-foot burst if planted with Plant Banner)",
        rangeIt: "emanazione di 9 m dello stendardo (esplosione di 12 m se piantato con Pianta Stendardo)",
        grantedByClass: 'Commander',
        requiresToggle: 'commanders-banner',
        replacedByFeat: { featSlug: 'glorious-banner', featRawId: 'TrE7lZdKLrWzbyoZ' },
    },
    {
        // Glorious Banner (20): «+2 status bonus to Will saves and DCs against fear effects [...] you and affected allies gain a +1 status bonus to AC, Fortitude saves, and Reflex saves» (emanazione di 60 ft, 80 ft piantato).
        key: 'aura:commander:glorious-banner',
        traits: ['mental'],
        name: 'Glorious Banner',
        nameIt: 'Stendardo Glorioso',
        description: "A +2 status bonus to Will saves and DCs against fear effects, and a +1 status bonus to AC, Fortitude saves and Reflex saves.",
        category: 'aura',
        source: { type: 'rules', level: 20, rules: [
            { key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 },
            { key: 'FlatModifier', selector: ['fortitude', 'reflex'], type: 'status', value: 1 },
            { key: 'FlatModifier', selector: 'will', type: 'status', value: 2, predicate: ['item:trait:fear'] },
        ] },
        range: "60-foot emanation of the banner (80-foot burst if planted with Plant Banner)",
        rangeIt: "emanazione di 18 m dello stendardo (esplosione di 24 m se piantato con Pianta Stendardo)",
        grantedBy: { featSlug: 'glorious-banner', featRawId: 'TrE7lZdKLrWzbyoZ' },
        requiresToggle: 'commanders-banner',
    },
    {
        // Marshal Dedication: «you're surrounded by a marshal's aura in a 15-foot emanation. [...] grants you and allies within the aura a +1 status bonus to saving throws against fear.»
        key: 'aura:marshal:marshals-aura',
        traits: ['mental'],
        name: "Marshal's Aura",
        nameIt: 'Aura del Maresciallo',
        category: 'aura',
        source: { type: 'library', effectId: 'Ru4BNABCZ0hUbX7S' },
        range: '15-foot emanation',
        rangeIt: 'emanazione di 4,5 m',
        grantedBy: { featSlug: 'marshal-dedication', featRawId: 'MYzRfNExDYp25rro' },
    },
    {
        // Cavalier's Banner: «You and all allies within 30 feet gain a +1 circumstance bonus to Will saves and DCs against fear effects.»
        // Non e' un'aura derivata dal possesso: serve lo stendardo issato dalla cavalcatura (e un giuramento), e se lo stendardo
        // e' perso gli alleati diventano spaventati 1. Si offre solo con un gesto esplicito («Offri agli alleati», lotto L6).
        key: 'ability:cavalier:cavaliers-banner',
        traits: ['mental'],
        name: "Cavalier's Banner",
        nameIt: 'Stendardo del Cavaliere',
        category: 'ability',
        source: { type: 'library', effectId: 'xDT10fUWp8UStSZR' },
        includesSelf: true,
        range: 'within 30 feet',
        rangeIt: 'entro 9 m',
    },
    // ── Lotto L7a: incantesimi persistenti a piu' bersagli con effetto in libreria (C2, «persistente = si'», D5: niente bersaglio singolo).
    //    Round = durata dell'incantesimo (1 round, 1 minuto = 10 round, 10 minuti = 100 round). Solo chiavi separate per le voci legacy (D7).
    {
        // Call to Arms (focus dell'Oracolo, pre-remaster): «Each ally in the area gains a +2 status bonus to their initiative roll and gains temporary Hit Points equal to the spell's rank; these temporary Hit Points last for the spell's duration. Heightened (6th) The bonus increases to +3. Heightened (9th) The bonus increases to +4.»
        // I PF temporanei = grado vengono impostati una volta all'accettazione (activateEffect), il bonus all'iniziativa segue il grado.
        key: 'spell:call-to-arms',
        areaAllies: true,
        traits: ['mental'],
        name: 'Call to Arms',
        nameIt: 'Chiamata alle Armi',
        category: 'spell',
        source: { type: 'library', effectId: 'PNEGSVYhMKf6kQZ6' },
        range: '20-foot emanation',
        rangeIt: 'emanazione di 6 m',
        rounds: 10,
        minRank: 1,
        maxRank: 10,
        legacy: true,
    },
    {
        // Downpour (focus del Chierico): «Creatures in the area are Concealed and gain fire resistance 10. [...] Heightened (+1) The fire resistance increases by 2.»
        // La condizione Occultato non e' modellata dall'effetto della libreria: qui si applica solo la resistenza al fuoco (10 al grado 4, +2 per grado).
        key: 'spell:downpour',
        name: 'Downpour',
        nameIt: 'Nubifragio',
        category: 'spell',
        source: { type: 'library', effectId: 'LMXxICrByo7XZ3Q3' },
        range: '30-foot burst (range 120 feet)',
        rangeIt: 'esplosione di 9 m (gittata 36 m)',
        rounds: 10,
        minRank: 4,
        maxRank: 10,
    },
    {
        // Blessing of Defiance: «Choose one saving throw: Fortitude, Reflex, or Will. The target gains a +4 status bonus to that saving throw for 1 round. [...] 3 (concentrate) The spell targets you and all willing allies within 30 feet.»
        // Solo la versione a 3 azioni e' a piu' bersagli (D5) e non porta i vantaggi extra delle 2 azioni: «azioni» e' fissata a «three», qualunque cosa arrivi dalla rete.
        // Il tiro salvezza (blessingOfDefianceSave) arriva invece dall'offerta.
        key: 'spell:blessing-of-defiance',
        name: 'Blessing of Defiance',
        nameIt: 'Benedizione della Sfida',
        category: 'spell',
        source: { type: 'library', effectId: 'FD9Ce5pqcZYstcMI' },
        includesSelf: true,
        range: 'within 30 feet (3 actions: you and all willing allies)',
        rangeIt: 'entro 9 m (3 azioni: te e tutti gli alleati consenzienti)',
        rounds: 1,
        fixedChoices: { blessingOfDefianceActions: 'three' },
    },
    {
        // Zealous Conviction: «The targets each gain 12 temporary Hit Points and a +2 status bonus to Will saves against mental effects [...] Heightened (9th) The temporary Hit Points increase to 18, and the status bonus to Will saves increases to +3.»
        // Il +2/+3 ai TS su Volonta' contro gli effetti mentali e' un modificatore opzionale sul tiro; i PF temporanei si impostano all'accettazione.
        key: 'spell:zealous-conviction',
        traits: ['mental'],
        name: 'Zealous Conviction',
        nameIt: 'Convincimento Zelante',
        category: 'spell',
        source: { type: 'library', effectId: 'nemThuhp3praALY6' },
        range: 'within 30 feet, up to 10 willing creatures',
        rangeIt: 'entro 9 m, fino a 10 creature consenzienti',
        rounds: 100,
        minRank: 6,
        maxRank: 10,
    },
    {
        // Resist Energy: «The target and its gear gain resistance 5 against the damage type you chose. Heightened (4th) The resistance increases to 10, and you can target up to two creatures. Heightened (7th) The resistance increases to 15, and you can target up to five creatures.»
        // Dal rango 4 e' a piu' bersagli (D5 esclude il bersaglio singolo): il grado minimo e' 4.
        key: 'spell:resist-energy',
        name: 'Resist Energy',
        nameIt: "Resistere all'Energia",
        category: 'spell',
        source: { type: 'library', effectId: 'con2Hzt47JjpuUej' },
        range: 'touch (up to 2 creatures at rank 4, up to 5 at rank 7+)',
        rangeIt: 'contatto (fino a 2 creature al grado 4, fino a 5 dal grado 7)',
        rounds: 100,
        minRank: 4,
        maxRank: 10,
    },
    {
        // Protection: «The target gains a +1 status bonus to Armor Class and saving throws. Heightened (3rd) You can choose to have the benefits also affect all your allies in a 10-foot emanation around the target.»
        // Dal rango 3 e' un'emanazione sugli alleati (D5): grado minimo 3. Il bonus non cambia col grado (effetto non scalabile).
        key: 'spell:protection',
        name: 'Protection',
        nameIt: 'Protezione',
        category: 'spell',
        source: { type: 'library', effectId: 'RawLEPwyT5CtCZ4D' },
        range: 'touch; at rank 3+ also allies in a 10-foot emanation around the target',
        rangeIt: 'contatto; dal grado 3 anche gli alleati in un\'emanazione di 3 m attorno al bersaglio',
        rounds: 10,
        minRank: 3,
        maxRank: 10,
    },
    // ── Lotto L7b: voci con regole scritte a mano (`source.type === 'rules'`), senza effetto in libreria. Persistenti, a piu' bersagli (D5).
    //    Solo le chiavi di regola che la scheda applica (EFFECT_RULE_KEYS); cio' che non e' un modificatore (Durezza, attacchi dei nemici...) resta fuori e lo dice il commento.
    {
        // Rallying Anthem (trucchetto di composizione del Bardo, focus): «You and all allies in the area gain a +1 status bonus to AC and saving throws, as well as resistance equal to half the spell's rank to physical damage.»
        // Trucchetto: si potenzia da solo al grado ceil(livello/2); il talento si prende al 4° livello, quindi il grado parte da 2. Resistenza = meta' del grado (arrotondata per difetto, come l'effetto Foundry).
        key: 'composition:rallying-anthem',
        traits: ['mental'],
        ownedBy: { spell: 'Rallying Anthem' },
        name: 'Rallying Anthem',
        nameIt: 'Inno di Raduno',
        description: "You and all allies in the area gain a +1 status bonus to AC and saving throws, as well as resistance equal to half the spell's rank to physical damage.",
        category: 'composition',
        source: {
            type: 'rules',
            level: 2,
            rules: [
                { key: 'FlatModifier', selector: ['ac', 'saving-throw'], type: 'status', value: 1 },
                { key: 'Resistance', type: 'physical', value: 'floor(( @item.level ) / 2 )' },
            ],
        },
        range: '60-foot emanation',
        rangeIt: 'emanazione di 18 m',
        rounds: 1,
        lingers: true,
        minRank: 2,
        maxRank: 10,
    },
    {
        // Song of Strength (trucchetto di composizione del Bardo): «You and your allies gain a +1 status bonus to Athletics checks and to their DCs against Athletics skill actions such as Disarm, Reposition, Shove, and Trip.»
        key: 'composition:song-of-strength',
        traits: ['mental'],
        ownedBy: { spell: 'Song of Strength' },
        name: 'Song of Strength',
        nameIt: 'Canto di Forza',
        description: "You and your allies gain a +1 status bonus to Athletics checks and to their DCs against Athletics skill actions such as Disarm, Reposition, Shove, and Trip.",
        category: 'composition',
        source: {
            type: 'rules',
            level: 1,
            rules: [
                { key: 'FlatModifier', selector: 'athletics', type: 'status', value: 1 },
                // Le CD contro Disarmare/Riposizionare/Spingere/Sbilanciare: Foundry le tratta come modificatore di Tempra e Riflessi con questo predicato (opzionale sul tiro)
                { key: 'FlatModifier', selector: ['fortitude', 'reflex'], type: 'status', value: 1, predicate: [{ or: ['action:disarm', 'action:reposition', 'action:trip', 'action:shove'] }] },
            ],
        },
        range: '60-foot emanation',
        rangeIt: 'emanazione di 18 m',
        rounds: 1,
        lingers: true,
    },
    {
        // Triple Time (trucchetto di composizione del Bardo): «You and all allies in the area gain a +10-foot status bonus to all Speeds for 1 round.»
        key: 'composition:triple-time',
        traits: ['mental'],
        ownedBy: { spell: 'Triple Time' },
        name: 'Triple Time',
        nameIt: 'Tempo Triplo',
        description: 'You and all allies in the area gain a +10-foot status bonus to all Speeds for 1 round.',
        category: 'composition',
        source: { type: 'rules', level: 2, rules: [{ key: 'FlatModifier', selector: 'all-speeds', type: 'status', value: 10 }] },
        range: '60-foot emanation',
        rangeIt: 'emanazione di 18 m',
        rounds: 1,
        lingers: true,
    },
    {
        // Valiant Anthem (incantesimo di focalizzazione, tratti auditory/emotion/mental, SENZA il tratto composition): «Your allies in the area gain a +10-foot status bonus to all Speeds and a +1 status bonus to attack rolls.»
        // Non e' una composizione: non ne condivide il limite di una sola attiva.
        key: 'spell:valiant-anthem',
        areaAllies: true,
        traits: ['mental'],
        ownedBy: { spell: 'Valiant Anthem' },
        name: 'Valiant Anthem',
        nameIt: 'Inno Valoroso',
        description: 'Your allies in the area gain a +10-foot status bonus to all Speeds and a +1 status bonus to attack rolls.',
        category: 'spell',
        source: {
            type: 'rules',
            level: 2,
            rules: [
                { key: 'FlatModifier', selector: 'all-speeds', type: 'status', value: 10 },
                { key: 'FlatModifier', selector: 'attack-roll', type: 'status', value: 1 },
            ],
        },
        range: '30-foot emanation',
        rangeIt: 'emanazione di 9 m',
        rounds: 1,
    },
    {
        // Benediction: «You and your allies gain a +1 status bonus to AC while within the emanation. Once per round on subsequent turns, you can Sustain the spell to increase the emanation's radius by 10 feet.»
        // Il raggio (15 ft, +10 ft per ogni Mantenere) e' solo testo; durata 1 minuto = 10 round.
        key: 'spell:benediction',
        traits: ['mental'],
        includesSelf: true,
        ownedBy: { spell: 'Benediction' },
        name: 'Benediction',
        nameIt: 'Benedizione Protettiva',
        description: 'You and your allies gain a +1 status bonus to AC while within the emanation.',
        category: 'spell',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'status', value: 1 }] },
        range: '15-foot emanation (+10 feet each time you Sustain)',
        rangeIt: 'emanazione di 4,5 m (+3 m a ogni Mantenere)',
        rounds: 10,
    },
    {
        // Entwined Roots: «Each affected creature gains resistance 5 to bludgeoning and piercing damage. Heightened (7th) The resistances increase to 10. Heightened (9th) The resistances increase to 15.»
        // Fino a 5 creature viventi consenzienti: rango minimo 5, 10 minuti = 100 round. Una regola per tipo (l'effetto Foundry ne ha una sola con due tipi).
        // La parte sulle munizioni recuperate dalle radici non e' un modificatore.
        key: 'spell:entwined-roots',
        ownedBy: { spell: 'Entwined Roots' },
        name: 'Entwined Roots',
        nameIt: 'Radici Intrecciate',
        description: 'Each affected creature gains resistance 5 to bludgeoning and piercing damage (10 at 7th rank, 15 at 9th rank).',
        category: 'spell',
        source: {
            type: 'rules',
            level: 5,
            rules: [
                { key: 'Resistance', type: 'bludgeoning', value: '5*(max(0,floor((@item.level -5)/2))+1)' },
                { key: 'Resistance', type: 'piercing', value: '5*(max(0,floor((@item.level -5)/2))+1)' },
            ],
        },
        range: '20-foot burst, up to 5 willing living creatures',
        rangeIt: 'esplosione di 6 m, fino a 5 creature viventi consenzienti',
        rounds: 100,
        minRank: 5,
        maxRank: 10,
    },
    {
        // Shattershields (impulso del Cineticista, postura di grado 12): «You and allies in your kinetic aura gain a +1 circumstance bonus to AC. When any creature with this bonus would take damage from a physical attack, one of the plates reduces the damage by its Hardness of 5.»
        // Dal Lotto 3 degli impulsi e' una voce di libreria (stessa chiave: viaggia in rete): il +1 di circostanza alla CA e' l'effetto «Shattershields»; la Durezza delle lastre
        // (si consumano) non e' un modificatore di scheda. Postura: nessuna durata. Il possesso lo decide la fonte dell'effetto (il talento), come per ogni voce di libreria.
        key: 'ability:kineticist:shattershields',
        areaAllies: true,
        name: 'Shattershields',
        nameIt: 'Scudi Frantumati',
        category: 'ability',
        source: { type: 'library', effectId: '6hh788S8hznyD66m' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
    },
    // ── Lotto L7c: giunzioni d'aura del Cineticista che valgono per gli alleati nell'aura cinetica (categoria «aura»: offerte dal possesso della
    //    giunzione, si sospendono come le aure del Campione). Le altre tre agiscono solo sui nemici (Terra: terreno difficile; Fuoco: debolezza al fuoco;
    //    Metallo: -1 ad attacchi e CA dei nemici) e non entrano nel catalogo. Nessuna durata: l'aura e' sempre attiva; «chi inizia il turno nell'aura» e' la
    //    conferma di chi accetta l'offerta.
    {
        // Air Gate, Aura Junction: «You and any ally that starts its turn in the aura gets a +10-foot status bonus to land Speed until the end of that turn, and to fly Speed if applicable»
        key: 'aura:kineticist:air-aura-junction',
        name: 'Aura Junction (Air)',
        nameIt: "Giunzione dell'aria (aura)",
        description: 'You and any ally that starts its turn in the kinetic aura gets a +10-foot status bonus to land Speed until the end of that turn, and to fly Speed if applicable.',
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'FlatModifier', selector: ['land-speed', 'fly-speed'], type: 'status', value: 10 }] },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        grantedByJunction: { element: 'air' },
    },
    {
        // Water Gate, Aura Junction: «creatures in the aura gain fire resistance equal to half your level» (i fuochi non magici spenti non sono un modificatore).
        // Il livello del cineticista supera il tetto dei gradi (10): il grado pubblicato e' meta' del livello, quindi `@item.level` e' gia' la resistenza.
        key: 'aura:kineticist:water-aura-junction',
        noteKeys: ['effects.note.waterJunctionFires'],
        name: 'Aura Junction (Water)',
        nameIt: "Giunzione dell'acqua (aura)",
        description: "Creatures in the kinetic aura gain fire resistance equal to half the kineticist's level (the rank of this effect is that value). Non-magical fires in the aura are extinguished.",
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'Resistance', type: 'fire', value: '@item.level' }] },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        minRank: 2,
        maxRank: 10,
        grantedByJunction: { element: 'water', rankFrom: 'half-level' },
    },
    {
        // Wood Gate, Aura Junction: «Any ally that begins its turn in the aura gains 1 temporary Hit Point that lasts until the start of its next turn. This increases to 2 temporary Hit Points if you're 10th level or higher and to 3 [...] 15th level or higher.»
        // I PF temporanei si impostano all'accettazione e si rinnovano all'inizio di ogni turno del ricevente (`renewAllyTempHp`, mai sommati: vale il piu' alto),
        // in automatico col passaggio di turno della sessione o col pulsante sulla carta dell'effetto. Il grado pubblicato e' lo scaglione (1/2/3), cosi' `@item.level` e' gia' il numero di PF.
        key: 'aura:kineticist:wood-aura-junction',
        name: 'Aura Junction (Wood)',
        nameIt: 'Giunzione del legno (aura)',
        description: "An ally that begins its turn in the kinetic aura gains temporary Hit Points until the start of its next turn: 1, or 2 if the kineticist is 10th level or higher, or 3 at 15th level or higher (the rank of this effect is that number). The sheet sets them when the effect is accepted and renews them at the start of each of your turns (they never stack: the higher value wins).",
        category: 'aura',
        source: { type: 'rules', level: 1, rules: [{ key: 'TempHP', value: '@item.level' }] },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        minRank: 1,
        maxRank: 3,
        renewTempHpEachTurn: true,
        grantedByJunction: { element: 'wood', rankFrom: 'tier' },
    },
    {
        // Ectoplasmic Aura (Necromante, 18° livello): «For the next 10 minutes, you and all allies in a 30-foot emanation from you gain a +1 circumstance bonus to AC [...]» (il tiro salvezza su Tempra dei nemici non riguarda gli alleati).
        key: 'ability:necromancer:ectoplasmic-aura',
        includesSelf: true,
        ownedBy:{ featSlug: 'ectoplasmic-aura', featRawId: 'uBBQtYDIsVxnUJsZ' },
        name: 'Ectoplasmic Aura',
        nameIt: 'Aura Ectoplasmatica',
        description: 'For the next 10 minutes, you and all allies in a 30-foot emanation from you gain a +1 circumstance bonus to AC.',
        category: 'ability',
        source: { type: 'rules', level: 18, rules: [{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1 }] },
        range: '30-foot emanation',
        rangeIt: 'emanazione di 9 m',
        rounds: 100,
    },
    // ── Lotto 3 degli impulsi del Cineticista: effetti in libreria (Lotti 1-2) che valgono per gli alleati. Tutte `ability` (capacita' di classe offerta con gesto
    //    esplicito, o postura con `range: 'kinetic aura'`: la spunta di chi riceve e' la conferma «sono nell'aura / il bersaglio sono io»). Le voci `rankIsLevel` portano il
    //    LIVELLO del concedente (`rank`, fino a 20), non un grado: chi riceve accetta senza scegliere e l'effetto non segue il suo livello. Voci NON offribili: Steam
    //    Knight, Lava Leap («You gain») e Body of Air («on you») agiscono solo su chi le usa.
    {
        // Cyclonic Ascent: «You gain a fly Speed equal to your land Speed or 30 feet, whichever is greater, for 10 minutes. [...] Level (14th) You can target up to five additional creatures, each of which gains a fly Speed equal to its land Speed or 30 feet, whichever is greater. They don't gain the other benefits.»
        // Agli alleati solo il volo (l'effetto di libreria non porta altro) e solo dal 14° livello del concedente.
        key: 'ability:kineticist:cyclonic-ascent',
        name: 'Cyclonic Ascent',
        nameIt: 'Ascesa Ciclonica',
        category: 'ability',
        source: { type: 'library', effectId: 'SZY4zxhxoeehYRdN' },
        range: 'up to five additional creatures (from 14th level)',
        rangeIt: 'fino a cinque creature in piu\' (dal 14° livello)',
        rounds: 100,
        minLevel: 14,
    },
    {
        // Born to the Trees: «Target a willing creature within 30 feet. For 10 minutes, it gains a climb Speed equal to its Speed and a +1 circumstance bonus to Acrobatics checks to Balance and Athletics checks to Long Jump and High Jump.»
        key: 'ability:kineticist:born-to-the-trees',
        name: 'Born to the Trees',
        nameIt: 'Nato tra gli Alberi',
        category: 'ability',
        source: { type: 'library', effectId: 'uaWIJU1m2eHgfkDp' },
        range: 'willing creature within 30 feet (up to 5 from 6th level)',
        rangeIt: 'creatura consenziente entro 9 m (fino a 5 dal 6° livello)',
        rounds: 100,
    },
    {
        // Fresh Produce: «Choose a creature in your kinetic aura. [...] The creature feels full for 10 minutes, during which it has resistance 2 to void damage [...] Level (+2) The healing increases by 1d4+5, and the resistance increases by 2.»
        // Il numero (resistenza) dipende dal livello del concedente: `rankIsLevel`. La cura si tira a parte (non e' un modificatore).
        key: 'ability:kineticist:fresh-produce',
        name: 'Fresh Produce',
        nameIt: 'Prodotti Freschi',
        category: 'ability',
        source: { type: 'library', effectId: '2GWZgsvMJF9DN0DO' },
        range: 'a creature in your kinetic aura',
        rangeIt: 'una creatura nella tua aura cinetica',
        rounds: 100,
        rankIsLevel: true,
        minRank: 1,
        maxRank: 20,
    },
    {
        // Ocean's Balm: «Touch a willing living creature. It regains [...] HP and gains resistance 2 to fire for 1 minute. [...] Level (+2) The healing increases by 1d8, and the resistance increases by 1.»
        key: 'ability:kineticist:oceans-balm',
        name: "Ocean's Balm",
        nameIt: "Balsamo dell'Oceano",
        category: 'ability',
        source: { type: 'library', effectId: 'uG1EljvrnC9HGwUh' },
        range: 'touch (a willing living creature)',
        rangeIt: 'contatto (una creatura vivente consenziente)',
        rounds: 10,
        rankIsLevel: true,
        minRank: 1,
        maxRank: 20,
    },
    {
        // Spike Skin: «You touch a willing creature, causing its skin to harden and form spiky protrusions. The target gains resistance 4 to all physical damage (except adamantine). [...] This impulse lasts for 10 minutes [...] Level (+2) The resistance and damage each increase by 2.»
        // Il danno di ritorno agli attaccanti e la riduzione della durata a ogni colpo fisico non sono modificatori di scheda.
        key: 'ability:kineticist:spike-skin',
        name: 'Spike Skin',
        nameIt: 'Pelle a Punte',
        category: 'ability',
        source: { type: 'library', effectId: 'pFEk5cwegWqXvX4D' },
        range: 'touch (a willing creature)',
        rangeIt: 'contatto (una creatura consenziente)',
        rounds: 100,
        rankIsLevel: true,
        minRank: 8,
        maxRank: 20,
    },
    {
        // Kindle Inner Flames (postura): «You shed faint, glowing embers, as do your allies while they're in your kinetic aura. Anyone shedding these embers gains a +1 status bonus to Reflex saves and Acrobatics checks [...] Level (12th) The status bonus [...] is +2»
        // Il Passo gratuito e il danno da fuoco extra dei Colpi restano testo.
        key: 'ability:kineticist:kindle-inner-flames',
        areaAllies: true,
        name: 'Kindle Inner Flames',
        nameIt: 'Accendere le Fiamme Interiori',
        category: 'ability',
        source: { type: 'library', effectId: 'bWvOkRT3alzllsiG' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        rankIsLevel: true,
        minRank: 8,
        maxRank: 20,
    },
    {
        // Ghosts in the Storm (postura): «Fast-moving gray clouds surround you, as well as your allies while they're in your kinetic aura. Anyone surrounded by these clouds gains a +2 status bonus to Reflex saves and Acrobatics checks.»
        // Occultato e runa del fulmine al movimento restano testo.
        key: 'ability:kineticist:ghosts-in-the-storm',
        areaAllies: true,
        name: 'Ghosts in the Storm',
        nameIt: 'Spettri nella Tempesta',
        category: 'ability',
        source: { type: 'library', effectId: 'mmaJYXBUxVncsOsx' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
    },
    {
        // Sea Glass Guardians (postura): «They attempt to intercept all dangers, granting you and your allies within your kinetic aura a +1 status bonus to AC and saving throws.» (la cura sul colpo critico e' testo)
        key: 'ability:kineticist:sea-glass-guardians',
        areaAllies: true,
        name: 'Sea Glass Guardians',
        nameIt: 'Guardiani del Vetro Marino',
        category: 'ability',
        source: { type: 'library', effectId: 'LOql7Rc5anCse9Nx' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
    },
    {
        // Orchard's Endurance (postura): «You and your allies in your kinetic aura gain resistance 5 to bludgeoning and piercing damage. [...] Level (+4) The resistance increases by 2.»
        // Il tiro doppio sulle prove semplici per il danno persistente (RollTwice) non e' applicato dalla scheda (KNOWN_GAPS dell'audit di fedelta').
        key: 'ability:kineticist:orchards-endurance',
        areaAllies: true,
        name: "Orchard's Endurance",
        nameIt: 'Resistenza del Frutteto',
        category: 'ability',
        source: { type: 'library', effectId: 'FHBYfq3w7ddLvzrK' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        rankIsLevel: true,
        minRank: 14,
        maxRank: 20,
    },
    {
        // Thermal Nimbus (postura): «Choose cold or fire. You and allies in your kinetic aura gain resistance equal to your level to damage of that type.»
        // Il tipo (freddo/fuoco) lo sceglie chi concede e viaggia nell'offerta; il danno agli altri che iniziano il turno nell'aura non e' un modificatore.
        key: 'ability:kineticist:thermal-nimbus',
        areaAllies: true,
        name: 'Thermal Nimbus',
        nameIt: 'Nimbo Termico',
        category: 'ability',
        source: { type: 'library', effectId: '1WqXbwhfT1f6OrPU' },
        range: 'kinetic aura',
        rangeIt: 'aura cinetica',
        rankIsLevel: true,
        minRank: 4,
        maxRank: 20,
    },
    // Condividi Cacciatore: una voce per vantaggio del Ranger (la voce offerta e' quella del suo vantaggio, `requiresHuntersEdge`). Solo la versione base:
    // la Masterful (effect-share-hunters-edge-*-masterful) e' del compagno animale con Masterful Companion, non degli alleati (Player Core, Masterful Companion).
    // Durata: Shared Prey / Triple Threat finche' il Ranger non usa di nuovo Hunt Prey (nessun round: si ritira l'offerta); Warden's Boon «fino alla fine del loro prossimo turno»: il Ranger ritira l'offerta.
    {
        // Share Hunter's Edge (Flurry): «Your multiple attack penalty for attacks against the marked creature is –3 (–2 with an agile attack) on your second attack of the turn instead of –5, and –6 (–4 with an agile attack) on your third or subsequent attack of the turn, instead of –10.»
        key: 'ability:ranger:shared-hunters-edge:flurry',
        requiresHuntersEdge: 'flurry',
        name: "Share Hunter's Edge (Flurry)",
        nameIt: 'Vantaggio del Cacciatore condiviso (Raffica)',
        description: "Hunt Prey benefits: +2 circumstance bonus to Perception to Seek and to Survival to Track the marked creature, and you ignore the range penalty up to the second increment. Flurry: your multiple attack penalty against the marked creature is -3 (-2 with an agile attack) on your second attack of the turn instead of -5, and -6 (-4 with an agile attack) on your third or subsequent attack instead of -10.",
        ...SHARED_EDGE_COMMON,
        source: {
            type: 'rules',
            level: 8,
            rules: [
                ...SHARED_HUNT_PREY_RULES,
                { key: 'MultipleAttackPenalty', selector: 'attack', value: -2, predicate: ['item:trait:agile', SHARED_PREY_MARK] },
                { key: 'MultipleAttackPenalty', selector: 'attack', value: -3, predicate: [SHARED_PREY_MARK, { not: 'item:trait:agile' }] },
            ],
        },
    },
    {
        // Share Hunter's Edge (Outwit): «You gain a +2 circumstance bonus to Deception checks, Intimidation checks, Stealth checks, and any checks to Recall Knowledge about the marked creature, and a +1 circumstance bonus to AC against the marked creature's attacks.»
        key: 'ability:ranger:shared-hunters-edge:outwit',
        requiresHuntersEdge: 'outwit',
        name: "Share Hunter's Edge (Outwit)",
        nameIt: 'Vantaggio del Cacciatore condiviso (Astuzia Superiore)',
        description: "Hunt Prey benefits: +2 circumstance bonus to Perception to Seek and to Survival to Track the marked creature, and you ignore the range penalty up to the second increment. Outwit: +2 circumstance bonus to Deception, Intimidation and Stealth checks and to checks to Recall Knowledge about the marked creature, and +1 circumstance bonus to AC against the marked creature's attacks.",
        ...SHARED_EDGE_COMMON,
        source: {
            type: 'rules',
            level: 8,
            rules: [
                ...SHARED_HUNT_PREY_RULES,
                { key: 'FlatModifier', selector: ['deception', 'intimidation', 'stealth'], type: 'circumstance', value: 2, predicate: [SHARED_PREY_MARK] },
                // Ricordare Conoscenze: la prova e' di Arcano, Artigianato, Medicina, Natura, Occultismo, Religione, Società o di un Sapere (come il Vantaggio del Ranger,
                // classFeatureChoices.ts; Inganno, Intimidazione e Furtività sono sopra: una sola voce per prova, senza doppioni)
                { key: 'FlatModifier', selector: ['arcana', 'crafting', 'medicine', 'nature', 'occultism', 'religion', 'society', 'lore-skill-check'], type: 'circumstance', value: 2, predicate: ['action:recall-knowledge', SHARED_PREY_MARK] },
                { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1, predicate: ['origin:mark:share-hunters-edge'] },
            ],
        },
    },
    {
        // Share Hunter's Edge (Precision): «The first time you hit the marked creature in a round, you deal 1d8 additional precision damage. At 11th level, the extra damage increases to 2d8 precision damage, and at 19th level, the extra damage increases to 3d8 precision damage.»
        // Il livello e' quello del Ranger (`rankIsLevel`, manuale: «il tuo hunter's edge»), non quello dell'alleato come nel Foundry (`@actor.level` del ricevente).
        key: 'ability:ranger:shared-hunters-edge:precision',
        requiresHuntersEdge: 'precision',
        name: "Share Hunter's Edge (Precision)",
        nameIt: 'Vantaggio del Cacciatore condiviso (Precisione)',
        description: "Hunt Prey benefits: +2 circumstance bonus to Perception to Seek and to Survival to Track the marked creature, and you ignore the range penalty up to the second increment. Precision: the first time you hit the marked creature in a round, you deal 1d8 additional precision damage (2d8 at the ranger's 11th level, 3d8 at the 19th).",
        ...SHARED_EDGE_COMMON,
        source: {
            type: 'rules',
            level: 8,
            rules: [
                ...SHARED_HUNT_PREY_RULES,
                { key: 'DamageDice', selector: 'strike-damage', category: 'precision', diceNumber: 'ternary(lt(@item.level,11),1,ternary(lt(@item.level,19),2,3))', dieSize: 'd8', slug: 'precision', predicate: [SHARED_PREY_MARK] },
            ],
        },
    },
    {
        // Share Hunter's Edge (Vindication): «You gain a +1 status bonus to your spell attack rolls against the marked creature, and they take a –1 status penalty to their saving throws against divine spells you cast.»
        // Il -1 ai tiri salvezza del nemico contro i tuoi incantesimi divini e' testo (il nemico non ha scheda).
        key: 'ability:ranger:shared-hunters-edge:vindication',
        requiresHuntersEdge: 'vindication',
        name: "Share Hunter's Edge (Vindication)",
        nameIt: 'Vantaggio del Cacciatore condiviso (Giustiziere)',
        description: "Hunt Prey benefits: +2 circumstance bonus to Perception to Seek and to Survival to Track the marked creature, and you ignore the range penalty up to the second increment. Vindication: +1 status bonus to your spell attack rolls against the marked creature; it takes a -1 status penalty to saving throws against divine spells you cast.",
        ...SHARED_EDGE_COMMON,
        source: {
            type: 'rules',
            level: 8,
            rules: [
                ...SHARED_HUNT_PREY_RULES,
                { key: 'FlatModifier', selector: 'spell-attack', type: 'status', value: 1, predicate: [SHARED_PREY_MARK, 'spellcasting:tradition:divine'] },
            ],
        },
    },
];

export function getAllyBuffEntry(key: string): AllyBuffEntry | undefined {
    return ALLY_BUFF_CATALOG.find(e => e.key === key);
}

/** Prefisso dell'id Foundry-like degli effetti costruiti da una voce `rules` (non e' un `_id` della libreria) */
export const ALLY_RULES_EFFECT_PREFIX = 'ally-rules:';
export const allyRulesEffectId = (key: string): string => `${ALLY_RULES_EFFECT_PREFIX}${key}`;

/**
 * L'effetto che una voce a regole scritte a mano diventa (stessa forma di una voce di libreria, per il ricalcolo e per la lista effetti).
 * Non valida le regole (lo fa `resolveAllyBuff` prima di accettare); scalabile solo se la voce ha `maxRank` e le regole citano `@item.level`.
 */
export function buildAllyRulesEffectDef(entry: AllyBuffEntry): EffectDef | undefined {
    if (entry.source.type !== 'rules') return undefined;
    const rules = entry.source.rules.map(rule => ({ ...rule }));
    return {
        id: allyRulesEffectId(entry.key),
        name: entry.name,
        ...(entry.nameIt ? { nameIt: entry.nameIt } : {}),
        category: entry.category === 'spell' || entry.category === 'composition' ? 'spell' : 'feat',
        level: entry.source.level ?? 1,
        rules,
        description: entry.description ?? '',
        ...(ALLY_BUFF_DESCRIPTIONS_IT[entry.key] ? { descriptionIt: ALLY_BUFF_DESCRIPTIONS_IT[entry.key] } : {}),
        choices: entry.choices ? entry.choices.map(c => ({ ...c, options: c.options.map(o => ({ ...o })) })) : [],
        rankable: entry.maxRank !== undefined && JSON.stringify(rules).includes('@item.level'),
        // Solo le voci con `extraRuleKeys` (Condividi Cacciatore): il numero e' il livello del concedente (fino a 20), non un grado; le altre voci `rules` restano come prima
        ...(entry.extraRuleKeys ? { allyExtraRules: true } : {}),
        // Il numero e' il livello del concedente (Condividi Cacciatore, Giuramento del Difensore): niente tetto di grado 10
        ...(entry.extraRuleKeys || entry.rankIsLevel ? { ...(entry.rankIsLevel ? { rankIsLevel: true } : {}), ...(entry.maxRank !== undefined ? { maxRank: entry.maxRank } : {}) } : {}),
        ...(entry.noteKeys?.length ? { noteKeys: [...entry.noteKeys] } : {}),
        sources: [],
    };
}

/**
 * Il nome italiano dell'effetto di una voce `rules`, dal nome inglese (la fonte delle sue regole sulla scheda). Un talento o un'azione
 * con lo stesso nome inglese possono chiamarsi diversamente: The Bigger They Are e' la tattica «Più Grandi Sono» e il talento «Più Sono Grandi».
 */
export const allyRulesEffectNameIt = (name: string): string | undefined => ALLY_BUFF_CATALOG.find(e => e.source.type === 'rules' && e.name === name)?.nameIt;

const rulesEffectDefs = new Map<string, EffectDef | undefined>();

/** L'effetto di una voce `rules` dal suo id (`getEffectById` ripiega qui: il ricalcolo risolve cosi' anche gli effetti accettati dagli alleati) */
export function getAllyRulesEffectDef(id: string): EffectDef | undefined {
    if (!id.startsWith(ALLY_RULES_EFFECT_PREFIX)) return undefined;
    if (!rulesEffectDefs.has(id)) {
        const entry = getAllyBuffEntry(id.slice(ALLY_RULES_EFFECT_PREFIX.length));
        rulesEffectDefs.set(id, entry ? buildAllyRulesEffectDef(entry) : undefined);
    }
    return rulesEffectDefs.get(id);
}
