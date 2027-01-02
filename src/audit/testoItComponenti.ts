/**
 * Montaggio diretto dei componenti che né le pagine, né la scheda, né l'ospite dei modali raggiungono (chiedono una sessione GM, un
 * passo del costruttore o uno stato che l'esplorazione non produce), e l'elenco chiuso di quelli che non si montano, con il motivo.
 */
import React, { createElement, useEffect, useState } from 'react';
import { setCriticalDeckHost } from '../utils/criticalDeckHost';
import { setTableDeckDepsForTests } from '../utils/criticalDeckTable';
import { TABLE_CLOSED } from '../utils/criticalDeck';
import { GM_DECK_STORAGE_KEY } from '../utils/gmCriticalDeck';
import type { CriticalDeckState } from '../types/character';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Character, EquippedItem } from '../types/character';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { safeSetItem } from '../utils/safeStorage';
import { resetCustomPackCache } from '../utils/customPack';
import { encodeSharePayload } from '../utils/shareLink';
import { chunkRecovery } from '../utils/chunkRecoveryRuntime';
import { createEmptyCharacter } from '../types/character';
import { ancestries, classes } from '../data';
import { getConditions, getFeats, getGear, getHeritages, getWeapons } from '../data/pf2e-loader';
import { findFormerName } from '../data/formerItalianNames';
import { getEffectLibrary } from '../data/effectLibrary';
import { createActiveEffect } from '../utils/effectInstances';
import { getRequiredDedications } from '../utils/dedicationRequirements';
import { takeUntamedForm } from '../utils/druidWildShapeBattleForm';
import { startRaging, stopRaging } from '../utils/barbarianRage';
import { chooseAnimalisticBrutality } from '../utils/barbarianAnimalInstinct';
import { loadCreature, getCreatureIndex } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../utils/foundryCreatureToGMMonster';
import { createSummonedPet } from '../utils/summonedCreatures';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { esportazione, type Scenario } from './testoItHarness';
import { fixtureCon, leggiFixture, nomiDelPacchetto, testiUtente } from './testoItScenari';
import { resolveCompanion } from '../utils/animalCompanion';
import { classCompanionPets } from '../utils/classCompanionPets';
import { it as testiIt } from '../i18n/it';
import { en as testiEn } from '../i18n/en';
import { setPhysicalMutagen } from '../utils/alchemistPhysicalMutagens';
import { buildPrintPage5 } from '../utils/printCompanions';
import { makePrintTranslator } from '../utils/printSheet';
import { getClassFeatureByName } from '../data/classFeatures';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getTactics } from '../data/tactics';
import { _showTacticSignalForTests } from '../services/allyOffersStore';
import { calculateConstructStats } from '../utils/inventorConstruct';
import { CONSTRUCT_MODIFICATION_LIST } from '../data/inventorConstructMods';

/** File dei componenti che l'audit non monta: [file, motivo]. «codice morto» si ricontrolla sui sorgenti a ogni corsa. */
export const NON_MONTATI: Record<string, string> = {
    'src/components/desktop/BackgroundBoostModal.tsx': 'codice morto: esportato da lazyComponents, nessun componente lo disegna',
    'src/components/desktop/ClassSpecializationBrowser.tsx': 'codice morto: nessun componente lo disegna',
    'src/components/desktop/HeritageSpellModal.tsx': 'codice morto: esportato da lazyComponents, nessun componente lo disegna',
    'src/components/desktop/KineticistImpulseBrowser.tsx': 'codice morto: nessun componente lo disegna',
    'src/components/desktop/KineticistJunctionBrowser.tsx': 'codice morto: nessun componente lo disegna',
    'src/components/desktop/MagicalItemsPanel.tsx': 'codice morto: nessun componente lo disegna',
    'src/components/desktop/SkillOverlapBonusModal.tsx': 'codice morto: esportato da lazyComponents, nessun componente lo disegna',
    'src/components/desktop/ZodiacSignModal.tsx': 'codice morto: esportato da lazyComponents, nessun componente lo disegna',
    // Sessione GM con accesso: servirebbe fingere i servizi Firebase, e un file con vi.resetModules() non può fingere moduli UI (testResetModulesScan)
    'src/components/desktop/GMCopyButton.tsx': 'sessione GM con accesso: copia il codice di una sessione aperta (testi coperti da GMCopyButton.dom.test.tsx)',
    'src/components/desktop/MyAllyOffersSection.tsx': 'sessione GM con accesso: compare solo con un tavolo attivo e un compagno di gruppo',
    'src/components/desktop/SessionLink.tsx': 'sessione GM con accesso: compare solo con un utente autenticato',
    'src/components/desktop/SessionQueue.tsx': 'sessione GM con accesso: compare solo con un tavolo attivo (coda dei doni)',
    'src/components/desktop/SessionQueueGate.tsx': 'sessione GM con accesso: carica SessionQueue solo con un tavolo attivo',
    'src/components/desktop/SessionSheetSwitch.tsx': 'sessione GM con accesso: compare solo con più personaggi al tavolo',
    'src/components/desktop/SheetInitiativePanel.tsx': 'sessione GM con accesso: è il tracker d\'iniziativa del giocatore al tavolo',
    // Stati che né le fixture né l'esplorazione producono
    'src/components/common/StorageErrorNotice.tsx': 'stato non prodotto: serve una scrittura fallita per memoria piena (lo coprono i suoi test)',
    'src/components/common/CriticalDeckGate.tsx': 'solo l\'involucro pigro di CriticalDeckSection (che si monta da solo), senza testo suo',
    'src/components/desktop/CustomMaterialGradePicker.tsx': 'stato non prodotto: serve un materiale personalizzato adatto all\'oggetto che si modifica',
    'src/components/desktop/gear/CustomMaterialBlock.tsx': 'stato non prodotto: serve un materiale personalizzato applicato a un oggetto posseduto',
    'src/components/desktop/GrantedItemBadge.tsx': 'stato non prodotto: serve un oggetto in inventario concesso da un altro',
    'src/components/desktop/SummonModifiersPanel.tsx': 'stato non prodotto: servono talenti che modificano le evocazioni (altrimenti restituisce null)',
    'src/components/desktop/impulses/ElementStanceOptions.tsx': 'stato non prodotto: la carta dell\'Esplosione con una postura elementale non si apre con le schede di prova',
    'src/components/desktop/impulses/ImpulseStanceCheckbox.tsx': 'stato non prodotto: sta dentro ElementStanceOptions',
    'src/components/desktop/sheetPanels.tsx': 'solo involucri lazy dei pannelli, che si montano con il loro nome',
};

/** Nomi dei componenti «codice morto»: nessun sorgente deve disegnarli (`<Nome` o `Lazy.Nome`). */
export const nomiMorti = (): string[] => Object.entries(NON_MONTATI).filter(([, m]) => m.startsWith('codice morto')).map(([f]) => f.replace(/^.*\//, '').replace('.tsx', ''));

const noop = () => undefined;
const si = () => Promise.resolve(true);

type Props = Record<string, unknown>;
type Costruttore = (character: Character, aggiorna: (c: Character) => void) => Props;

function Montaggio({ file, nome, iniziale, props }: { file: string; nome: string; iniziale: Character; props: Costruttore }) {
    const [character, setCharacter] = useState(iniziale);
    const Componente = esportazione<React.ComponentType<Props>>(file, nome);
    return createElement(Componente, props(character, c => setCharacter(recalculateCharacter(c))));
}

const base = (c: Character, aggiorna: (c: Character) => void): Props => ({ isOpen: true, character: c, onCharacterUpdate: aggiorna, onClose: noop });

interface Voce { file: string; nome: string; scheda?: string; costruisci?: () => Character; props?: Costruttore; variante?: string; prepara?: () => void; dopo?: () => void; avvolgi?: (figlio: React.ReactElement) => React.ReactElement;
    /** Un pannello che gira anche nel campione (di norma i pannelli sono del giro completo): serve a chi deve raggiungere un componente solo da lì */
    nelCampione?: boolean }

/**
 * Mazzo dei critici: la finestra dei dadi lo mostra solo finché una scheda glielo presta (`criticalDeckHost`). Il prestito vive quanto il
 * montaggio dello scenario (tolto allo smontaggio: non deve restare per le finestre dei dadi degli scenari dopo; non si può togliere in
 * `dopo`, che gira prima della lettura). La pesca usa il `Math.random` ripetibile dell'audit; «Ultima carta» riapre la carta data qui.
 */
function PrestitoDelMazzo({ ultima, figlio }: { ultima: NonNullable<CriticalDeckState['last']>; figlio: React.ReactElement }) {
    useEffect(() => setCriticalDeckHost({ characterId: 'pg-mazzo', read: () => ({ last: ultima }), write: () => undefined }), [ultima]);
    return figlio;
}

/** Lo spazio accanto al risultato in cui la sezione porta il tasto della carta e la carta (`resultSlot`): creato in `prepara`, che trova la pagina vuota. */
let spazioDelMazzo: HTMLElement | null = null;

/** La sezione del mazzo sul tiro per colpire (d20 naturale `dado`) di una spada, con la carta che «Ultima carta» riapre */
function scenarioMazzo(variante: string, dado: 1 | 20, ultima: NonNullable<CriticalDeckState['last']>): Voce {
    const arma = { weaponId: 'w', scopeKey: 'k', weaponName: 'Spada d\'arme', damage: '1d8+4', damageType: 'slashing', attackBonus: 10, isTwoHanded: false, isAgile: false };
    const tiro = {
        id: 'attacco', formula: '1d20+10', label: 'Attacco: Spada d\'arme', total: dado + 10, rolls: [{ count: 1, sides: 20, results: [dado], total: dado }], modifier: 10,
        isCritSuccess: dado === 20, isCritFailure: dado === 1, timestamp: 1, landed: true, weaponData: arma, degreeRoll: { rules: [], dcLabel: 'ac' },
    };
    return {
        file: 'src/components/common/CriticalDeckSection.tsx', nome: 'CriticalDeckSection', variante,
        prepara: () => { spazioDelMazzo = document.createElement('div'); document.body.appendChild(spazioDelMazzo); },
        props: () => ({ resultSlot: spazioDelMazzo, rolls: [tiro], windowData: { weapon: arma }, isRolling: false, onRoll: noop }),
        avvolgi: figlio => createElement(PrestitoDelMazzo, { ultima, figlio }),
    };
}

const di = (relativo: string) => `src/components/${relativo}.tsx`;

/** Per `dopo`: l'avviso dev'essere a schermo nella lingua del giro (`monta` la scrive in `pf2e-language`); l'elenco serve anche l'audit inglese. */
function esigiAvviso(ruolo: 'status' | 'alert', chiave: string, errore: string): void {
    const testo = (localStorage.getItem('pf2e-language') === 'en' ? testiEn : testiIt)[chiave];
    if (!testo || !document.querySelector(`p[role="${ruolo}"]`)?.textContent?.includes(testo)) throw new Error(errore);
}

/**
 * Mazzo del tavolo: una sessione finta (le dipendenze di `criticalDeckTable`, senza Firebase), in uno degli stati che hanno un testo.
 * Le dipendenze si cambiano in `prepara` (prima del montaggio, che le legge subito) e tornano quelle vere allo smontaggio.
 */
function fintoTavolo(stato: 'ok' | 'irraggiungibile' | 'chiuso' | 'in attesa'): void {
    const mazzo = { hit: [3, 4], fumble: [9] };
    setTableDeckDepsForTests({
        hasSession: () => true, session: async () => ({ code: 'ABCD1234' }), online: () => true,
        service: async () => ({
            drawTableCard: async () => {
                if (stato === 'in attesa') return new Promise<never>(() => undefined);
                if (stato === 'ok') return { number: 19, reshuffled: false, deck: mazzo };
                throw new Error(stato === 'chiuso' ? TABLE_CLOSED : 'timeout');
            },
            watchTableDeck: (_codice, avanti, errore) => {
                if (stato === 'irraggiungibile') errore(new Error('timeout'));
                else if (stato !== 'in attesa') avanti({ deck: mazzo, closed: stato === 'chiuso' });
                return () => undefined;
            },
            shuffleTableDeck: async () => { throw new Error('timeout'); },
        }),
    });
}

function TavoloPerLoScenario({ figlio }: { figlio: React.ReactElement }) {
    useEffect(() => () => { setTableDeckDepsForTests(); localStorage.removeItem(GM_DECK_STORAGE_KEY); }, []);
    return figlio;
}
const alTavolo = (figlio: React.ReactElement) => createElement(TavoloPerLoScenario, { figlio });

/** Il riquadro delle carte rimaste, l'interruttore del GM e i tasti di tiro dei compagni (la riga «contro la preda» compresa) */
function scenariDelTavolo(): Voce[] {
    const riquadro = (stato: Parameters<typeof fintoTavolo>[0]): Voce => ({
        file: 'src/components/common/CriticalDeckStatus.tsx', nome: 'CriticalDeckStatus', variante: stato,
        prepara: () => fintoTavolo(stato), avvolgi: alTavolo, props: () => ({ ownDeck: { hit: [1], fumble: [] }, onShuffleOwn: noop }),
    });
    return [
        riquadro('ok'), riquadro('irraggiungibile'), riquadro('chiuso'), riquadro('in attesa'),
        { file: di('desktop/GmCriticalDeckToggle'), nome: 'GmCriticalDeckToggle', variante: 'acceso', props: () => ({}),
            prepara: () => safeSetItem(GM_DECK_STORAGE_KEY, JSON.stringify({ enabled: true, deck: { hit: [1] } })), avvolgi: alTavolo },
        { file: 'src/components/common/PetAttackRolls.tsx', nome: 'PetAttackRolls', variante: 'contro la preda',
            props: () => ({ pet: { name: 'Lupo' }, attack: { name: 'Jaws', nameIt: 'Fauci', attackBonus: 8, damageType: 'piercing' }, flurry: { second: 3, third: 6, secondAgile: 2, thirdAgile: 4 } }) },
        // Tiro dei danni (danno, critico, triplo) e righe di precisione contro la preda per colpo a segno (Masterful Companion)
        { file: 'src/components/common/PetAttackRolls.tsx', nome: 'PetAttackRolls', variante: 'danni e precisione',
            props: () => ({ pet: { name: 'Lupo' }, attack: { name: 'Jaws', nameIt: 'Fauci', attackBonus: 8, damageType: 'piercing', damage: '2d8+4', traits: [] }, preyPrecision: { first: '1d8', second: '2d8' } }) },
        // Spunte delle capacità del compagno sul tiro (utils/petStrikeOptions.ts): carica col dado, precisione, danno spirituale con il caso
        { file: 'src/components/common/PetAttackRolls.tsx', nome: 'PetAttackRolls', variante: 'spunte delle capacità',
            props: () => ({ pet: { name: 'Rino' }, attack: { name: 'Horn', nameIt: 'Corno', attackBonus: 12, damageType: 'piercing', damage: '2d8+4', traits: [] }, level: 8,
                companion: { key: 'audit-rino', abilities: [
                    { id: 'ac-rhinoceros-charge', name: 'Advanced Maneuver: Rhinoceros Charge', nameIt: 'Manovra Avanzata: Carica del Rinoceronte' },
                    { id: 'ac-cat-precision', name: 'Special: Ambush Predator', nameIt: 'Speciale: Predatore da Imboscata' },
                    { id: 'eid-psychopomp-spirit-touch', name: 'Spirit Touch', nameIt: 'Tocco Spirituale' },
                ] } }) },
        // Danni d'area dei compagni (utils/petAreaDamage.ts): Soffio del Drago con tipo e area a scelta e Soffio Potenziato
        { file: 'src/components/common/PetAreaDamageRolls.tsx', nome: 'PetAreaDamageRolls', variante: 'Soffio del Drago potenziabile',
            props: () => ({
                character: { ...createEmptyCharacter(), level: 17 }, pet: { id: 'audit-drago', name: 'Vampa', type: 'eidolon', data: { type: 'dragon' } },
                stats: { abilities: [{ id: 'eid-dragon-dragon-breath' }, { id: 'eid-dragon-empower-breath' }], attacks: [], attributes: {} },
                attacker: { name: 'Vampa' }, onBreathChange: () => undefined,
            }) },
        // Guarigione dell'unicorno (Nobiltà Rinvigorente)
        { file: 'src/components/common/PetHealingRoll.tsx', nome: 'PetHealingRoll', variante: 'unicorno',
            props: () => ({ abilities: [{ id: 'ac-unicorn-invigorating-nobility' }], level: 8, attacker: { name: 'Luce' } }) },
    ];
}

/** La sezione del mazzo con una sessione: si preme la pesca a mano e si legge la carta (o l'avviso, o l'attesa) */
function scenarioMazzoAlTavolo(stato: Parameters<typeof fintoTavolo>[0]): Voce {
    const voce = scenarioMazzo(`tavolo ${stato}`, 20, { kind: 'hit', number: 19, column: 'slashing', table: true });
    return {
        ...voce,
        prepara: () => { voce.prepara?.(); fintoTavolo(stato); },
        avvolgi: figlio => alTavolo(voce.avvolgi!(figlio)),
        dopo: () => { document.querySelector<HTMLButtonElement>('.critical-deck-manual-hit')?.click(); },
    };
}

/** Il pacchetto personalizzato delle fixture QA, messo in localStorage come lo scrive l'app. */
function conPacchetto(): void {
    safeSetItem('pf2e-custom-pack', readFileSync(path.resolve(__dirname, '../../scripts/qa/fixtures/C-pack-custom-localstorage.json'), 'utf8'));
}

/**
 * I pannelli veri sulle fixture che hanno ciò che le schede esplorate non hanno (oggetti con configurazione, compagni, impulsi, Colpi):
 * il dettaglio di un oggetto o di un compagno monta i riquadri che altrimenti non si vedono.
 */
const PANNELLI: Array<[pannello: string, fixture: string[]]> = [
    ['GearPanel', ['H-guerriero-oggetti-con-modalita', 'H-guerriero-hellknight', 'A-guerriero-hardlight-buckler', 'A-guerriero-rune-incorporate', 'Q10o-', 'Q13c-', 'Q10r-', 'B-mago-custom', 'Q17a-', 'QFA-11-']],
    ['PetsPanel', ['C-ranger-compagno-custom', 'A-guerriero-unicorn-rider', 'Q34-', 'Q37-', 'D-evocatore', 'D-strega', 'Q46-']],
    ['ImpulsePanel', ['E-cineta-weapon', 'Q24-', 'G-cineta-scudi', 'Q08-', 'QFA-02-']],
    ['SpellsPanel', ['Q10q-', 'Q30-', 'Q10s-', 'Q23b-', 'Q10k-', 'C-mago-incantesimo']],
    ['WeaponsPanel', ['Q28-', 'Q44-', 'Q35-', 'Q03-', 'Q39-']],
    ['SituationalEffectsPanel', ['QFA-10-', 'Q28-', 'Q02-']],
];

/** Una regola può portare una riga del pannello se ha un predicato o è un'opzione di tiro (come in situationalRowNames.test.ts). */
const puoFareRighe = (voce: unknown): boolean => {
    const rules = (voce as { rules?: unknown }).rules;
    return Array.isArray(rules) && (rules as Array<{ predicate?: unknown; key?: string }>).some(r => r.predicate !== undefined || r.key === 'RollOption');
};
/** Un personaggio costruito sui dati: Umano Guerriero di 20° livello, salvo ciò che si passa. */
const personaggioDiProva = (extra: Partial<Character>): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-righe', name: 'Prova dell’audit', level: 20,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id, ...extra,
} as Character);
const aBlocchi =<T,>(elenco: T[], quanti: number): T[][] => Array.from({ length: Math.ceil(elenco.length / quanti) }, (_, i) => elenco.slice(i * quanti, (i + 1) * quanti));

/**
 * Pannelli delle tesi arcane del Mago e avviso di Conservazione del Legame: la finestra del Mago li disegna solo dopo i clic giusti (la
 * sua scheda di prova non ha una tesi), quindi si montano da soli. Il controllo in `dopo` serve perché il contenitore dei pannelli si
 * disegna anche se la tesi non attacca: senza, l'inventario sarebbe verde senza aver letto un testo.
 */
function tesiDelMago(): Voce[] {
    const voce = (nome: string, variante: string, deveEsserci: string, extra: Partial<Character>): Voce => ({
        file: di('desktop/WizardThesisPanels'), nome, variante,
        costruisci: () => personaggioDiProva({ classId: classes.find(c => c.name === 'Wizard')!.id, ...extra }),
        dopo: () => { if (!document.querySelector(deveEsserci)) throw new Error(`${nome} (${variante}): manca ${deveEsserci}`); },
    });
    const pannelli = '[data-testid="wizard-thesis-panels"] .ability-item';
    return [
        voce('WizardThesisPanels', 'staff-nexus', '[data-testid="staff-nexus-controls"]', { wizardArcaneThesis: 'staff-nexus' }),
        voce('WizardThesisPanels', 'spell-blending', pannelli, { wizardArcaneThesis: 'spell-blending', wizardSpellBlending: { trades: [{ from: 1, to: 2 }], cantripTradeRank: 3 } }),
        voce('WizardThesisPanels', 'experimental-spellshaping', pannelli, { wizardArcaneThesis: 'experimental-spellshaping' }),
        voce('BondConservationNotice', 'uso extra', '[data-testid="bond-conservation-notice"]', { wizardBondConservation: true }),
    ];
}

/**
 * Componenti che le schede di prova non aprono (fix-materiali-it, dalle PR del 2026-12-11), montati come nei loro test DOM:
 * l'avviso della Furia dopo una Furia (RageTempHpLockNotice.dom.test.tsx), la Vera Metamorfosi in Forma Selvaggia
 * (TrueShapeshiftPicker.dom.test.tsx), il menu «Applicato a» di un cuore incantato (SpellheartAffixSelect.dom.test.tsx), le pietre
 * dell'eone di un Trovastrada (WayfinderStoneSelect.dom.test.tsx), il campo numerico del mobile (PF massimi base, MobileCharacterSheet) e
 * la nota col nome italiano di prima (formerNamesSearch.dom.test.tsx).
 */
function componentiDelleUltimePr(): Voce[] {
    // Le scelte delle modifiche Breakthrough e Revolutionary del costrutto: due personaggi, per disegnare ogni controllo e ogni testo
    const costrutto = (variante: string, modifiche: string[], stato: Character['inventorConstruct'], selettore: string): Voce => ({
        file: di('desktop/InventorConstructOptions'), nome: 'InventorConstructOptions', variante,
        costruisci: () => personaggioDiProva({
            level: 15, classId: classes.find(c => c.name === 'Inventor')!.id, classSpecializationId: getClassFeatureByName('Construct Innovation')!.id,
            // Ogni modifica nello slot del suo rango: in uno più basso non varrebbe
            inventorModifications: modifiche.map(name => ({ name, level: CONSTRUCT_MODIFICATION_LIST.find(m => m.name === name)!.level })), inventorConstruct: stato, languages: ['Common'],
        }),
        props: c => ({ character: c, stats: calculateConstructStats(c)!, onChange: noop }),
        dopo: () => { if (!document.querySelector(selettore)) throw new Error(`InventorConstructOptions (${variante}): manca ${selettore}`); },
    });
    const opzioniCostrutto = (): Voce[] => [
        costrutto('muro, incantesimi e Armamento Avanzato', ['Projectile Launcher', 'Wall Configuration', 'Antimagic Construction', 'Advanced Weaponry', 'Climbing Limbs', 'Durable Construction', 'Flight Chassis', 'Turret Configuration'],
            { advancedWeaponry: { attack: 'slam', modification: 'Entangling Form' } }, '[data-construct-choice="advanced-mod"]'),
        costrutto('Ingranaggi e runa', ['Wonder Gears', 'Marvelous Gears', 'Miracle Gears', 'Resistant Coating', 'Runic Keystone'],
            { miracleSkills: ['Arcana'], runicRune: 'weapon:flaming' }, '[data-construct-choice="rune-damage"]'),
        costrutto('runa con CD', ['Runic Keystone'], { runicRune: 'armor:rockBraced' }, '[data-construct-rune-dc]'),
        ...['slick', 'antimagic', 'selfSealing'].map(id => costrutto(`runa a situazione: ${id}`, ['Runic Keystone', 'Resistant Coating'],
            { runicRune: `armor:${id}`, runicSituational: true }, '[data-construct-choice="rune-situation"]')),
        costrutto('runa a situazione: convincente', ['Wonder Gears', 'Marvelous Gears', 'Miracle Gears', 'Runic Keystone'],
            { miracleSkills: ['Diplomacy'], runicRune: 'armor:convincing', runicSituational: true }, '[data-construct-choice="rune-situation"]'),
        costrutto('runa di energia', ['Runic Keystone'], { runicRune: 'armor:energyResistant', runicEnergy: 'cold' }, '[data-construct-choice="rune-energy"]'),
    ];
    const barbaro = (livello: number, talenti: Character['feats'] = []) => personaggioDiProva({
        level: livello, classId: classes.find(c => c.name === 'Barbarian')!.id, classSpecializationId: 'instinct_fury', feats: talenti,
    });
    const dopoLaFuria = (livello: number, talenti: Character['feats'] = []) => recalculateCharacter(stopRaging(startRaging(barbaro(livello, talenti))));
    const secondoRespiro: Character['feats'] = [{ featId: 'second-wind', level: 2, source: 'class' }];
    // come per le tesi del Mago: senza il controllo un componente che restituisce null sarebbe «montato» senza aver letto un testo
    const deveEsserci = (nome: string, variante: string, selettore: string) => () => {
        if (!document.querySelector(selettore)) throw new Error(`${nome} (${variante}): manca ${selettore}`);
    };
    const furia = (variante: string, costruisci: () => Character, selettore = '.rage-hp-lock'): Voce => ({
        file: di('desktop/RageTempHpLockNotice'), nome: 'RageTempHpLockNotice', variante, costruisci, dopo: deveEsserci('RageTempHpLockNotice', variante, selettore),
    });
    const oggetto = (nome: string, chiave: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
        const trovato = [...getGear(), ...getWeapons()].find(i => i.name === nome)!;
        return { id: trovato.id, instanceId: chiave, name: nome, bulk: 0, quantity: 1, invested: true, ...extra } as EquippedItem;
    };
    const trovastrada = (variante: string, pietra: Partial<EquippedItem>, selettore: string): Voce => ({
        file: di('desktop/gear/WayfinderStoneSelect'), nome: 'WayfinderStoneSelect', variante, dopo: deveEsserci('WayfinderStoneSelect', variante, selettore),
        costruisci: () => personaggioDiProva({ level: 12, equipment: [oggetto('Wayfinder', 'wf'), oggetto('Aeon Stone (Crescent)', 'pietra', pietra)] }),
        props: (c, a) => ({ character: c, wayfinder: c.equipment.find(i => i.instanceId === 'wf'), onCharacterUpdate: a }),
    });
    const cuore = (variante: string, extra: Partial<EquippedItem>): Voce => ({
        file: di('desktop/gear/SpellheartAffixSelect'), nome: 'SpellheartAffixSelect', variante,
        dopo: deveEsserci('SpellheartAffixSelect', variante, '[data-testid="spellheart-affix-status"]'),
        costruisci: () => personaggioDiProva({ level: 9, equipment: [
            oggetto('Longsword', 'spada', { wielded: { hands: 1 }, invested: false }), oggetto('Dagger', 'pugnale', { invested: false }), oggetto('Flaming Star', 'cuore', extra),
        ] }),
        props: (c, a) => ({ character: c, spellheart: c.equipment.find(i => i.instanceId === 'cuore'), onCharacterUpdate: a }),
    });
    return [
        ...opzioniCostrutto(),
        ...[false, true].map((scelto): Voce => {
            const nome = 'AnimalisticBrutalityChoice';
            const variante = scelto ? 'Parata già scelta' : 'tratto da scegliere';
            return { file: di('desktop/' + nome), nome, variante, costruisci: () => {
                const c = startRaging(personaggioDiProva({
                    level: 8, classId: classes.find(x => x.name === 'Barbarian')!.id, classSpecializationId: 'instinct_animal',
                    barbarianInstinctChoice: { animal: 'bear' }, feats: [{ featId: 'animalistic-brutality', source: 'class', level: 8 }],
                }));
                return scelto ? chooseAnimalisticBrutality(c, 'parry') : c;
            }, dopo: () => {
                const menu = document.querySelector<HTMLSelectElement>('.rage-hp-lock select');
                if (!menu || menu.disabled !== scelto || menu.value !== (scelto ? 'parry' : ''))
                    throw new Error(`${nome} (${variante}): menu assente o stato errato`);
            } };
        }),
        furia('attesa con Secondo Respiro', () => dopoLaFuria(8, secondoRespiro)),
        furia('attesa di un turno', () => dopoLaFuria(17)),
        furia('Furia senza PF temporanei', () => recalculateCharacter(startRaging(dopoLaFuria(8)))),
        furia('Secondo Respiro attivo', () => recalculateCharacter(startRaging(dopoLaFuria(8, secondoRespiro), { secondWind: true }))),
        furia('Affaticato', () => recalculateCharacter({ ...dopoLaFuria(8), conditions: [{ id: 'fatigued' }] })),
        { file: di('desktop/TrueShapeshiftPicker'), nome: 'TrueShapeshiftPicker', costruisci: () => recalculateCharacter(takeUntamedForm(personaggioDiProva({
            classId: classes.find(c => c.name === 'Druid')!.id,
            feats: ['untamed-form', 'true-shapeshifter'].map(featId => ({ featId, level: featId === 'untamed-form' ? 1 : 20, source: 'class' as const })),
        }), 'animal-form')), dopo: deveEsserci('TrueShapeshiftPicker', 'Forma Selvaggia', '.battle-form-true-shapeshift') },
        cuore('non applicato', {}),
        cuore('applicato', { affixedTo: 'spada' }),
        trovastrada('pietra libera', {}, '[data-testid="wayfinder-stone-select"]'),
        trovastrada('pietra incastonata', { affixedTo: 'wf' }, '[data-testid="wayfinder-stone-status"]'),
        { file: di('mobile/MobileDraftNumberField'), nome: 'MobileDraftNumberField', props: () => ({
            label: testiIt['mobileSheet.baseMaxHP'], value: 40, min: 1, decreaseLabel: testiIt['mobileSheet.decrease'], increaseLabel: testiIt['mobileSheet.increase'], onChange: noop,
        }), dopo: deveEsserci('MobileDraftNumberField', 'PF massimi base', '.mobile-number-field') },
        // La nota «(prima «Stocco»)» appare solo dopo aver cercato un nome vecchio; in inglese gli elenchi non passano `find` (useFormerNames)
        { file: di('common/FormerNameNote'), nome: 'FormerNameNote', props: () => ({
            find: localStorage.getItem('pf2e-language') === 'en' ? undefined : findFormerName, category: 'equipment', item: getWeapons().find(w => w.name === 'Rapier'), query: 'stocco',
        }), dopo: () => { if (localStorage.getItem('pf2e-language') !== 'en') deveEsserci('FormerNameNote', 'stocco', '[data-testid="former-name-note"]')(); } },
    ];
}

/**
 * I controlli dei mutageni (MutagenControls, PhysicalMutagenControls): le schede di prova non hanno un mutageno acceso. Il riquadro
 * dell'Alchimista su un mutagenista col Bestiale acceso e i talenti che aggiungono un controllo, poi l'elenco di tutte le etichette
 * (quelle che stanno solo sulla carta di un effetto comprese).
 */
function controlliDeiMutageni(): Voce[] {
    const mutagenista = () => {
        const c = personaggioDiProva({
            level: 16, classId: classes.find(x => x.name === 'Alchemist')!.id, classSpecializationId: 'tvdb1jkjl2bRZjSp',
            feats: ['Revivifying Mutagen', 'Regurgitate Mutagen', 'Blazing Mutagen'].map(nome => {
                const f = getFeats().find(x => x.name === nome)!;
                return { featId: f.rawId || f.id, level: f.level, source: 'class' as const, slotType: 'class' as const };
            }),
        });
        return recalculateCharacter({ ...setPhysicalMutagen(c, 'bestial', true), mutagenTempHpLock: { roundsRemaining: 5 } });
    };
    const controlli = [
        ...['persistentMutagen', 'persistentMutagenUsed', 'eternalElixir', 'mutagenBlazing']
            .map(chiave => ({ action: chiave, kind: 'check', labelKey: `effects.${chiave}` })),
        ...['mutagenTempHpLock', 'mutagenVial', 'mutagenVialNone', 'mutagenVialEnd', 'mutagenDiscovery', 'mutagenRevivify', 'mutagenRegurgitate']
            .map(chiave => ({ action: chiave, kind: 'button', labelKey: `effects.${chiave}`, params: { n: 3, dc: 25 } })),
    ];
    return [
        {
            file: di('desktop/PhysicalMutagenControls'), nome: 'PhysicalMutagenControls', costruisci: mutagenista,
            props: (c, a) => ({ character: c, mutagen: 'bestial', first: true, onCharacterUpdate: a }),
            // come per le tesi del Mago: senza il controllo un riquadro vuoto sarebbe «montato» senza aver letto un testo
            dopo: () => {
                for (const azione of ['temphp-unlock', 'blazing', 'vial', 'discovery', 'revivify', 'regurgitate']) {
                    if (!document.querySelector(`[data-testid="mutagen-${azione}"]`)) throw new Error(`PhysicalMutagenControls: manca mutagen-${azione}`);
                }
            },
        },
        { file: di('desktop/MutagenControls'), nome: 'MutagenControls', variante: 'tutte le etichette', props: () => ({ controls: controlli, onAction: noop }) },
        // Il dettaglio di un'offerta a regole accettata, aperto: chiuso o senza un'offerta non mostrerebbe nessun testo
        {
            file: di('desktop/AllyEffectDescription'), nome: 'AllyEffectDescription',
            costruisci: () => acceptAllyOffer(personaggioDiProva({ level: 5 }), { key: 'aura:champion:divine-health', kind: 'aura', fromUid: 'u-luisa', fromName: 'Luisa' }),
            props: c => ({ effectId: c.activeEffects![0].effectId }),
            dopo: () => {
                const dettaglio = document.querySelector<HTMLDetailsElement>('details.ally-description');
                if (!dettaglio) throw new Error('AllyEffectDescription: manca il dettaglio');
                dettaglio.open = true;
            },
        },
    ];
}

/**
 * Il pannello situazionale con, a turno, tutti i talenti, gli oggetti e gli effetti che possono portarvi una riga: le schede di prova
 * ne hanno poche, e i nomi di riga rimasti in inglese stanno quasi tutti in fonti che nessuna fixture possiede.
 */
function righeSituazionali(): Voce[] {
    const personaggio = personaggioDiProva;
    const pannello = (variante: string, costruisci: () => Character): Voce => ({
        file: di('desktop/SituationalEffectsPanel'), nome: 'SituationalEffectsPanel', variante, costruisci,
    });
    // Un talento d'archetipo senza la Dedizione che richiede non ha effetto, quindi nemmeno la riga: il blocco porta anche le Dedizioni
    const conDedizioni = (blocco: ReturnType<typeof getFeats>) => {
        const richieste = new Set(blocco.filter(f => f.traits.includes('archetype') && !/ dedication$/i.test(f.name)).flatMap(f => getRequiredDedications(f).slice(0, 1)));
        return [...getFeats().filter(f => richieste.has(f.name) && !blocco.includes(f)), ...blocco];
    };
    const talenti = aBlocchi(getFeats().filter(puoFareRighe), 120).map((blocco, i) => pannello(`talenti ${i + 1}`, () => personaggio({
        feats: conDedizioni(blocco).map(f => ({ featId: f.rawId || f.id, level: Math.max(1, Math.min(20, f.level)), source: 'class' as const })),
    })));
    const conOggetti = (variante: string, blocco: ReadonlyArray<{ id: string; name: string }>): Voce => pannello(variante, () => personaggio({
        equipment: blocco.map((o, n) => ({ id: o.id, instanceId: `o${n}`, name: o.name, bulk: 0, worn: true, invested: true, wielded: { hands: 1 } }) as unknown as EquippedItem),
    }));
    const conRighe = [...getGear(), ...getWeapons()].filter(puoFareRighe);
    const oggetti = aBlocchi(conRighe, 60).map((blocco, i) => conOggetti(`oggetti ${i + 1}`, blocco));
    // le due sedie (A23, la riga «Chair»): stanno oltre i blocchi che il campione disegna, quindi hanno uno scenario loro
    const sedie = conRighe.filter(o => /^(Supramarine|Land-delver's) Chair$/.test(o.name));
    if (sedie.length !== 2) throw new Error(`le due sedie non si trovano più tra gli oggetti con righe: ${sedie.map(o => o.name).join(', ')}`);
    oggetti.push(conOggetti('oggetti sedie', sedie));
    const effetti = aBlocchi(getEffectLibrary().filter(puoFareRighe), 60).map((blocco, i) => pannello(`effetti ${i + 1}`, () => personaggio({
        activeEffects: blocco.map((def, n) => createActiveEffect(def, `e${n}`, {
            choices: Object.fromEntries(def.choices.map(c => [c.flag, c.options[0]?.value ?? ''])),
        })),
    })));
    return [...talenti, ...oggetti, ...effetti];
}

export async function scenariComponenti(): Promise<Scenario[]> {
    const eredita = (nome: string) => getHeritages().find(h => h.name === nome)!.id;
    const talento = (nome: string) => getFeats().find(f => f.name === nome)!;
    const conTalento = (c: Character, ...nomi: string[]) => recalculateCharacter({
        ...c, feats: [...c.feats, ...nomi.map(n => ({ featId: talento(n).rawId || talento(n).id, level: talento(n).level, source: 'class' as const, slotType: 'class' as const }))],
    });

    const creatura = await loadCreature('giant-rat');
    const mostro = foundryCreatureToGMMonster(creatura!, { id: 'db:giant-rat' });
    const evocazione = createSummonedPet(mostro, {
        creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: 1, now: 1, id: 's1',
    });
    const indice = await getCreatureIndex();
    const collegamento = await encodeSharePayload(leggiFixture(fixtureCon('Q13-')));

    const condizioni = [{ id: 'frightened', value: 2 }, { id: 'off-guard' }, { id: 'persistent-damage', formula: '1d6', damageType: 'fire' }];
    const voci = [
        { id: 'm1', name: 'Ratto Gigante', total: 18, isMonster: true, dex: 2, order: 0, monsterId: 'db:giant-rat', conditions: condizioni, stats: { hp: { value: 5, max: 20, temp: 3 }, ac: 18, note: 'nota' } },
        { id: 'p1', name: 'Amiri', total: 12, isMonster: false, dex: 1, order: 1 },
    ];
    const tiro = { id: 'r1', formula: '1d20+7', label: 'Percezione', total: 27, rolls: [{ count: 1, sides: 20, results: [20], total: 20 }], modifier: 7, isCritSuccess: true, isCritFailure: false, timestamp: 1, landed: true };
    const tiroSessione = { ...tiro, uid: 'u1', rollerName: 'Anna', characterName: 'Amiri', kind: 'roll', visibility: 'public', perception: 0 };
    const sessione = { gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: 'm1', round: 2, monsters: voci.filter(v => v.isMonster), secretRollIds: [] };

    const pannelloSessione = (gm: boolean): Props => ({
        entries: voci, currentTurn: 'm1', round: 2, gm, onTurn: noop, onRoundChange: noop, rolls: [tiroSessione], secretRollIds: [], onMonsterRoll: noop,
        manualOrder: true, onMove: noop, onResetOrder: noop, onRemoveMonster: noop, onRename: noop, onStats: noop, onConditions: noop, onPlayerConditions: noop,
        onHealthHidden: noop, onOpenStatBlock: noop, onUpdateCombatantInitiative: noop, onClearRolls: noop,
        stealthInfo: { p1: { id: 'p1', name: 'Amiri', isMonster: false, total: 20, undetectedBy: [{ id: 'm1', name: 'Ratto Gigante', dc: 15 }], detectedBy: [{ id: 'm2', name: 'Lupo', dc: 22 }], unknownDc: [{ id: 'm3', name: 'Orco' }] } },
    });

    const elenco: Voce[] = [
        { file: di('common/PageLoader'), nome: 'PageLoader', props: () => ({}) },
        { file: di('common/RollOutcome'), nome: 'RollOutcome', props: () => ({ roll: tiro, onOutcome: noop }) },
        { file: di('common/SessionClosedNotice'), nome: 'SessionClosedNotice', props: () => ({ closed: true }) },
        { file: di('common/SessionRemovedNotice'), nome: 'SessionRemovedNotice', props: () => ({}) },
        { file: di('common/ShareQrModal'), nome: 'ShareQrModal', props: () => ({ url: 'https://example.invalid/join', onClose: noop }) },
        { file: di('desktop/BarbarianBlastCards'), nome: 'BarbarianBlastCards', scheda: 'Q04-' },
        { file: di('desktop/DragonetBreathCard'), nome: 'DragonetBreathCard', scheda: 'Q22g-' },
        { file: di('desktop/MindShardsCard'), nome: 'MindShardsCard', scheda: 'Q01-', props: c => ({ character: conTalento(c, 'Mind Smith Dedication', 'Mind Shards') }) },
        { file: di('desktop/CryHavocCard'), nome: 'CryHavocCard', scheda: 'Q21a-' },
        { file: di('desktop/SpitAmbientMagicCard'), nome: 'SpitAmbientMagicCard', scheda: 'Q20b-' },
        // Ranger con il compagno di classe (carta ricavata dal campo) e il Vantaggio scelto: monta il blocco «Contro la preda cacciata»
        // (PetPreyBenefits). Qui e non fra i PANNELLI, che il campione non gira tutti: il campione deve raggiungere ogni componente
        { file: di('desktop/PetsPanel'), nome: 'PetsPanel', variante: 'Q18 compagno di classe', scheda: 'Q18-', nelCampione: true },
        // Il compagno con una condizione e due carte (MinionEffects): nomi, round, scritte «solo se» e pulsanti
        { file: di('desktop/PetsPanel'), nome: 'PetsPanel', variante: 'effetti sul compagno', scheda: 'Q18-', nelCampione: true, props: (c, a) => ({
            character: { ...c, minionStates: c.minionStates ?? { 'class-companion-ranger': {
                conditions: [{ id: getConditions().find(x => x.name === 'Frightened')!.id, value: 2 }],
                effects: ['Heroism', 'Courageous Anthem'].flatMap((nome, n) => getEffectLibrary().filter(d => d.name === nome).slice(0, 1)
                    .map(d => ({ ...createActiveEffect(d, `servitore${n}`, { rank: 3 }), roundsRemaining: 10 }))),
            } } },
            onCharacterUpdate: a,
        }) },
        // Incantesimi di Q10q con la sotto-scheda Rituali (FL-A): monta RitualFacts (prove e costo del rito) anche nel campione
        { file: di('desktop/SpellsPanel'), nome: 'SpellsPanel', variante: 'Q10q rituali', scheda: 'Q10q-', nelCampione: true },
        // Cavaliere dell'Apocalisse con l'anima consumata: la riga dei bonus e il bottone che chiude il minuto
        { file: di('desktop/pets/SoulVesselControl'), nome: 'SoulVesselControl', scheda: 'I4b-', nelCampione: true, props: c => ({
            pet: { ...c.pets![0], data: { ...c.pets![0].data, soulConsumed: true } }, character: c, onCharacterUpdate: noop,
        }) },
        // Cavaliere dell'Apocalisse: il menu del dado in più e i due interruttori di Terrore Notturno (anche quello di chi vola già)
        { file: di('desktop/pets/CompanionApocalypseAttack'), nome: 'CompanionApocalypseAttack', scheda: 'AR3-', nelCampione: true, props: c => ({
            data: c.pets![0].data, character: c, onChange: noop,
        }) },
        { file: di('desktop/pets/CompanionNightTerrorSwitches'), nome: 'CompanionNightTerrorSwitches', scheda: 'AR3-', nelCampione: true, props: c => ({
            data: c.pets![0].data, character: c, maneuver: true, onChange: noop,
        }) },
        // Rubare la Morte sulla cavalcatura di classe: prima dell'uso e con la guarigione rapida in corso
        { file: di('desktop/pets/StealDeathControl'), nome: 'StealDeathControl', scheda: 'AR5-', nelCampione: true, props: c => ({
            pet: classCompanionPets(c)[0], character: c, onCharacterUpdate: noop,
        }) },
        { file: di('desktop/pets/StealDeathControl'), nome: 'StealDeathControl', variante: 'in corso', scheda: 'AR5-', props: c => ({
            pet: classCompanionPets(c)[0], character: { ...c, stealDeathUses: 2 }, onCharacterUpdate: noop,
        }) },
        // Senza cavalcatura è il comando del cavaliere, nel pannello Difesa
        { file: di('desktop/pets/StealDeathControl'), nome: 'StealDeathControl', variante: 'cavaliere, in corso', scheda: 'AR5-', props: c => ({
            character: { ...c, stealDeathUses: 2 }, onCharacterUpdate: noop,
        }) },
        // Guarigione Sacra sulla carta di un'arma sacra: il campo del livello della creatura, e l'uso del giorno già speso
        ...([['', {}], ['già usata', { grantedSpellCasts: { 'holy-healing': 1 } }]] as const).map(([variante, uso]): Voce => ({
            file: di('desktop/HolyHealingControl'), nome: 'HolyHealingControl', ...(variante ? { variante } : {}), nelCampione: true,
            props: c => ({
                character: { ...c, equipment: [{ id: 'arma', instanceId: 'arma', name: 'Longsword', bulk: 1, quantity: 1, ...uso }] },
                strikeKey: 'arma', onCharacterUpdate: noop,
            }),
        })),
        // I tasti di turno della scheda (fuori sessione, o in sessione senza un turno in corso)
        { file: di('desktop/TurnControls'), nome: 'TurnControls', nelCampione: true },
        // L'involucro che carta e finestre di classe hanno in comune
        { file: di('desktop/pets/CompanionMountControls'), nome: 'CompanionMountChoices', scheda: 'AR5-', nelCampione: true, props: c => ({
            data: classCompanionPets(c)[0].data, character: c, maneuver: true, onChange: noop,
        }) },
        { file: di('desktop/pets/CompanionSpecializations'), nome: 'CompanionSpecializations', scheda: 'Q18-', props: c => {
            // Due posti di specializzazione col Corridore scelto: bottoni e menu della velocità
            const character: Character = { ...conTalento({ ...c, level: 20 }, 'Incredible Companion (Ranger)', 'Specialized Companion (Ranger)'), rangerCompanion: { companionTypeId: 'bird', incredibleChoice: 'nimble', specializations: ['racer'], hitPoints: { current: 1, max: 1 } } };
            return { pet: classCompanionPets(character)[0], character, companionStats: resolveCompanion(character, 'ranger')!.combat, onChoice: noop, onToggle: noop };
        } },
        { file: di('desktop/ClassBrowser'), nome: 'ClassBrowser', props: () => ({ currentClassId: classes[0].id, onClose: noop, onSelect: noop }) },
        { file: di('desktop/IntBonusSkillModal'), nome: 'IntBonusSkillModal', scheda: 'Q10o-', props: c => ({ character: { ...c, abilityScores: { ...c.abilityScores, int: 20 } }, level: 5, onClose: noop, onApply: noop }) },
        { file: di('desktop/LevelUpBoostModal'), nome: 'LevelUpBoostModal', scheda: 'Q01-', props: c => ({ character: c, level: 5, onClose: noop, onApply: noop }) },
        { file: di('desktop/SkillIncreaseModal'), nome: 'SkillIncreaseModal', scheda: 'Q01-', props: c => ({ character: c, level: 3, onClose: noop, onApply: noop }) },
        { file: di('desktop/SkillTrainingModal'), nome: 'SkillTrainingModal', scheda: 'Q01-', props: c => ({ character: c, onClose: noop, onApply: noop }) },
        { file: di('desktop/HeritageFeatModal'), nome: 'HeritageFeatModal', scheda: 'Q01-', props: c => ({ ...base(c, noop), heritageId: eredita('Versatile Human'), onApply: noop }) },
        { file: di('desktop/LanguagePickerModal'), nome: 'LanguagePickerModal', props: () => ({ title: 'Lingue', fixed: ['common'], takenElsewhere: ['elven'], totalSlots: 2, current: '', onApply: noop, onClose: noop }) },
        { file: di('desktop/TacticBrowser'), nome: 'TacticBrowser', props: () => ({ onClose: noop, onSelect: noop, onRemove: noop, characterLevel: 19, knownTactics: [], maxSelections: 5 }) },
        { file: di('desktop/TacticsPanel'), nome: 'TacticsPanel', scheda: 'Q21a-' },
        { file: di('desktop/TacticSignalNotices'), nome: 'TacticSignalNotices', props: () => ({}), dopo: () => {
            _showTacticSignalForTests({ id: 'audit:1', fromUid: 'audit', fromName: 'Mara', tactic: getTactics().find(x => x.name === 'Strike Hard!')!.id });
        } },
        // La parte «al tavolo» di una tattica preparata: tiri e scelta dei compagni (Balista), carta di Cry Havoc!
        ...['Insta-Ballista', 'Cry Havoc!'].map((nome): Voce => {
            const tattica = getTactics().find(x => x.name === nome)!;
            const comandante = recalculateCharacter({
                ...createEmptyCharacter(), level: 17, classId: classes.find(x => x.name === 'Commander')!.id, tactics: { known: [tattica.id], prepared: [tattica.id] },
            });
            return { file: di('desktop/TacticUseBlock'), nome: 'TacticUseBlock', variante: nome, props: () => ({ character: comandante, tactic: tattica, onCharacterUpdate: noop }) };
        }),
        { file: di('desktop/DistanceInput'), nome: 'DistanceInput', props: () => ({ feet: 30, onFeetChange: noop, ariaLabel: 'Portata' }) },
        { file: di('desktop/CustomPackModal'), nome: 'CustomPackModal', props: () => ({ onClose: noop, onChanged: noop }) },
        { file: di('desktop/CustomPackModal'), nome: 'CustomPackModal', variante: 'con un pacchetto', props: () => ({ onClose: noop }), prepara: conPacchetto },
        { file: di('desktop/MissingCustomChoices'), nome: 'MissingCustomChoices',
            props: (c, a) => ({ character: { ...c, backgroundId: 'custom:origine' }, onChange: a }) },
        { file: di('common/RollOutcome'), nome: 'RollOutcome', variante: 'prova contro CD', props: () => ({ roll: { ...tiro, degreeRoll: { rules: [], dcLabel: 'dc' } }, onOutcome: noop }) },
        { file: di('common/RollOutcome'), nome: 'RollOutcome', variante: 'tiro salvezza', props: () => ({ roll: { ...tiro, saveRoll: { save: 'will', rules: [] } }, onOutcome: noop }) },
        { file: di('common/PersistentStrikeButtons'), nome: 'PersistentStrikeButtons', props: () => ({
            strikeName: 'Spada d\'arme',
            mods: [{ id: 'p', name: 'Flaming', persistentRoll: { base: '1d6', damageType: 'fire', multiplies: true }, conditions: [] }],
        }) },
        { file: di('common/SessionRemovedNotice'), nome: 'SessionRemovedNotice', variante: 'rimosso', props: () => ({}), dopo: () => { window.dispatchEvent(new Event('pf2e-session-removed')); } },
        { file: di('common/SessionRemovedNotice'), nome: 'SessionRemovedNotice', variante: 'sessione eliminata', props: () => ({}), dopo: () => { window.dispatchEvent(new Event('pf2e-session-deleted')); } },
        { file: di('common/SessionRemovedNotice'), nome: 'SessionRemovedNotice', variante: 'scollegato', props: () => ({}), dopo: () => { window.dispatchEvent(new Event('pf2e-session-left')); } },
        { file: di('common/SessionRemovedNotice'), nome: 'SessionRemovedNotice', variante: 'eliminazione riuscita', props: () => ({}), dopo: () => { window.dispatchEvent(new CustomEvent('pf2e-session-delete-done', { detail: { code: 'ABCD1234' } })); } },
        { file: di('common/ChunkRecoveryNotice'), nome: 'ChunkRecoveryNotice', props: () => ({}), dopo: () => { chunkRecovery.report({ chunk: false }); } },
        { file: di('common/ShareLinkImport'), nome: 'ShareLinkImport', props: () => ({}), prepara: () => { window.history.replaceState(null, '', `/#share=${collegamento}`); } },
        { file: di('common/ShareLinkImport'), nome: 'ShareLinkImport', variante: 'collegamento rotto', props: () => ({}), prepara: () => { window.history.replaceState(null, '', '/#share=rotto'); } },
        ...([['gear/ScrollConfig', 'ScrollConfig', 'Scroll of 3rd-rank Spell'], ['gear/WandConfig', 'WandConfig', 'Magic Wand (3rd-Rank Spell)']] as const).map(([relativo, nome, oggetto]): Voce => ({
            file: di(`desktop/${relativo}`), nome, scheda: 'Q10o-', props: (c, a) => {
                const voceOggetto = { id: getGear().find(g => g.name === oggetto)!.id, instanceId: 'audit-oggetto', name: oggetto, bulk: 0 } as unknown as EquippedItem;
                return { character: { ...c, equipment: [...c.equipment, voceOggetto] }, itemId: voceOggetto.id, instanceKey: 'audit-oggetto', onCharacterUpdate: a };
            },
        })),
        // Druido maestro negli attacchi senz'armi in Forma Selvaggia: il suo attacco supera quello della forma e compare il +2 di stato
        // senza recalculateCharacter, come in druidWildShapeBattleForm.test.ts: il ricalcolo rimetterebbe le competenze della classe
        { file: di('desktop/BattleFormTab'), nome: 'BattleFormTab', variante: 'attacco proprio in Forma Selvaggia', costruisci: () => takeUntamedForm({
            ...createEmptyCharacter(), id: 'pg-forma', name: 'Prova dell’audit', level: 9, classId: classes.find(c => c.name === 'Druid')!.id,
            feats: [{ featId: 'untamed-form', level: 1, source: 'class', slotType: 'class' }] as unknown as Character['feats'],
            abilityScores: { str: 16, dex: 20, con: 14, int: 10, wis: 18, cha: 10 },
            weaponProficiencies: [{ category: 'unarmed', proficiency: 'master' }],
            hitPoints: { current: 60, max: 60, temporary: 0 },
        } as Character, 'animal-form') },
        // Gate Attenuator, il primo degli oggetti che concedono un incantesimo a scelta (data/spellGrantingItems.ts)
        { file: di('desktop/gear/SpellGrantingConfig'), nome: 'SpellGrantingConfig', scheda: 'Q10o-', props: (c, a) => ({
            character: { ...c, equipment: [...c.equipment, { id: 'ioiMUDqv85BI4shY', instanceId: 'audit-oggetto', name: 'Gate Attenuator', bulk: 0, invested: true } as unknown as EquippedItem] },
            itemId: 'ioiMUDqv85BI4shY', instanceKey: 'audit-oggetto', onCharacterUpdate: a,
        }) },
        { file: di('desktop/ImpulsePanel'), nome: 'ImpulsePanel', variante: 'posture di fuoco e aria', scheda: 'Q24-', props: (c, a) => ({ character: conTalento({ ...c, level: 20 }, 'Furnace Form', 'Crowned in Tempest\'s Fury'), onCharacterUpdate: a }) },
        { file: di('desktop/BloodragerSpellBox'), nome: 'BloodragerSpellBox', scheda: 'Q01-', props: (c, a) => ({
            character: { ...c, spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', proficiency: 'trained', keyAbility: 'cha', spellSlots: {}, ...c.spellcasting, archetypeEntry: { archetypeSlug: 'bloodrager', tradition: 'divine', knownSpells: [] } } },
            onCharacterUpdate: a,
        }) },
        // editor del pacchetto: da soli, perché dentro CustomPackModal stanno dietro una scheda e un pulsante
        ...(['CustomAncestryEditor', 'CustomClassEditor', 'CustomMaterialEditor', 'CustomPetEditor', 'CustomSpellEditor', 'CustomGearSection'] as const)
            .map((nome): Voce => ({ file: di(`desktop/${nome}`), nome, props: () => ({ onChanged: noop }) })),
        { file: di('desktop/CustomTermWarning'), nome: 'CustomTermWarning', props: () => ({ traits: ['agile-5'] }),
            dopo: () => {
                if (!document.querySelector('[role="status"]')?.textContent?.includes('«agile-5»')) throw new Error('Manca il tratto sconosciuto nell’avviso');
            } },
        { file: di('desktop/GMAddCreaturePopover'), nome: 'GMAddCreaturePopover', props: () => ({ monsters: [mostro], selectedMonsterId: mostro.id, onSelectMonster: noop, onAddCopies: si, onRollInitiative: noop, onAddQuick: si }) },
        { file: di('desktop/GMEffectApplyPopover'), nome: 'GMEffectApplyPopover', props: () => ({ rows: voci, players: [{ uid: 'u1', characterName: 'Amiri' }], onPlayerEffect: si, onMonsterNote: si, initialOpen: true }) },
        { file: di('desktop/GMEncounterDifficulty'), nome: 'GMEncounterDifficulty', props: () => ({ entries: voci, memberLevels: [5, 5, 5, 5], levelOf: () => 5, sessionCode: 'ABC234' }) },
        { file: di('desktop/GMEncounterNotes'), nome: 'GMEncounterNotes', props: () => ({ code: 'ABC234' }) },
        // La visita ordinaria usa raccolte leggibili. Qui nessun clic può raggiungere Firestore.
        { file: di('desktop/GMArchiveWarning'), nome: 'GMArchiveWarning', props: () => ({
            signedIn: true, retry: noop, message: (localStorage.getItem('pf2e-language') === 'en' ? testiEn : testiIt)['gm.bestiaryReadError'],
            source: { key: 'test-gm', tombstones: 'test-deleted', event: 'test-reload', readable: () => false,
                download: async () => ({ rows: [], tombstones: {} }) },
        }) },
        { file: di('desktop/DeleteSessionControl'), nome: 'DeleteSessionControl', props: () => ({ code: 'ABCD1234' }) },
        { file: di('desktop/MonsterEditNotice'), nome: 'MonsterEditNotice', variante: 'attesa',
            props: () => ({ code: 'ABCD1234', session: { ...sessione, monsterEditPending: true, monsterEditSlow: true } }),
            dopo: () => esigiAvviso('status', 'gm.monsterEditPending', 'Manca l’avviso di attesa') },
        { file: di('desktop/MonsterEditNotice'), nome: 'MonsterEditNotice', variante: 'rifiuto',
            props: () => ({ code: 'ABCD1234', session: { ...sessione, monsterEditFailed: true } }),
            dopo: () => esigiAvviso('alert', 'gm.monsterEditFailed', 'Manca l’avviso di rifiuto') },
        // La conferma di «Elimina» nelle librerie del GM compare solo dopo il clic su una voce salvata: da sola, con le etichette dei due chiamanti
        ...([['incontri', testiIt['gm.enclib.delete'], 'gm-enclib-actions'], ['oggetti', testiIt['actions.delete'], 'gm-item-library-actions']] as const).map(([variante, label, className]): Voce => ({
            file: di('desktop/GMDeleteConfirm'), nome: 'GMDeleteConfirm', variante, props: () => ({ name: 'Ratto Gigante', label, className, onConfirm: noop, onCancel: noop }),
        })),
        { file: di('desktop/GMTreasurePanel'), nome: 'GMTreasurePanel', props: () => ({ sessionCode: 'ABC234', members: [
            { uid: 'u1', rollerName: 'Anna', characterName: 'Amiri', characterId: 'c1', connected: true, level: 5 },
            { uid: 'u2', rollerName: 'Bruno', characterName: 'Lupo', characterId: 'c2', connected: true, level: 5 },
            { uid: 'u3', rollerName: 'Carla', characterName: 'Orco', characterId: 'c3', connected: true, level: 5 },
        ], onSendCoins: () => Promise.resolve(), onSendItem: () => Promise.resolve() }), dopo: () => {
            // monete da dividere in tre: l'anteprima mostra i conti con le frazioni
            const scrivi = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            for (const campo of document.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]):not([type=search])')) {
                scrivi.call(campo, '1');
                campo.dispatchEvent(new Event('input', { bubbles: true }));
            }
        } },
        { file: di('desktop/SessionPanel'), nome: 'SessionPanel', variante: 'GM', props: () => pannelloSessione(true) },
        { file: di('desktop/SessionPanel'), nome: 'SessionPanel', variante: 'giocatore', props: () => pannelloSessione(false) },
        { file: di('desktop/SharedInitiativeTable'), nome: 'SharedInitiativeTable', props: () => ({ code: 'ABC234', session: sessione, entries: voci, rolls: [tiroSessione], manualOrder: true, onMove: noop, onResetOrder: noop, run: noop }) },
        // sessione senza GM: nella tabella condivisa compare solo lì; montato da solo, così i clic non chiamano il servizio di sessione
        { file: di('desktop/ClearInitiativeControl'), nome: 'ClearInitiativeControl', props: () => ({ onClear: noop }) },
        { file: di('desktop/CombatantConditions'), nome: 'CombatantConditions', props: () => ({ name: 'Ratto Gigante', conditions: condizioni, onChange: noop, nextTurnReminder: true }) },
        { file: di('desktop/InitiativeMinions'), nome: 'InitiativeMinions', props: () => ({
            owner: 'Amiri', masterTurn: true,
            minions: [
                { id: 'c1', kind: 'companion', name: '', type: 'Wolf', typeIt: 'Lupo', hp: 30, maxHp: 36 },
                { id: 'f1', kind: 'familiar', name: '', hp: 15, maxHp: 15 },
                { id: 's1', kind: 'summon', name: 'Skeleton Guard', hp: 4, maxHp: 4, sustained: false },
                { id: 'g1', kind: 'spirit', name: '', type: 'Spiritual Guardian', typeIt: 'Guardiano Spirituale', hp: 40, maxHp: 50 },
                { id: 'more', kind: 'more', name: '', count: 2 },
            ],
        }) },
        ...(['unhurt', 'wounded', 'badly', 'critical', 'downed'] as const).map((band): Voce => ({ file: di('desktop/CombatantHealthBadge'), nome: 'CombatantHealthBadge', variante: band, props: () => ({ band }) })),
        { file: di('desktop/CombatantStatsEditor'), nome: 'CombatantStatsEditor', props: () => ({ name: 'Ratto Gigante', stats: voci[0].stats, onChange: noop, hpOpen: true, onHpToggle: noop }) },
        { file: di('desktop/InitiativeMoveButtons'), nome: 'InitiativeMoveButtons', props: () => ({ index: 1, count: 3, onMove: noop }) },
        { file: di('desktop/PersistentDamageReminder'), nome: 'PersistentDamageReminder', props: () => ({ name: 'Ratto Gigante', items: [{ key: 'k1', formula: '1d6', damageType: 'fire' }], onEnd: noop, onApplyDamage: noop, onDismiss: noop }) },
        { file: di('desktop/StealthDetectionInfo'), nome: 'StealthDetectionInfo', props: () => ({ outcome: (pannelloSessione(true).stealthInfo as Record<string, unknown>).p1 }) },
        { file: di('desktop/StrikeEffectApply'), nome: 'StrikeEffectApply', props: () => ({ conditionIds: ['frightened', 'off-guard'], targets: { monsters: [{ id: 'm1', name: 'Ratto Gigante' }], players: [{ id: 'u1', name: 'Amiri' }], onMonsterCondition: si, onPlayerCondition: si }, initialOpen: true }) },
        { file: di('desktop/SummonCard'), nome: 'SummonCard', props: () => ({ pet: evocazione, onChange: noop, onDismiss: noop }) },
        { file: di('desktop/SummonModifiersPanel'), nome: 'SummonModifiersPanel', scheda: 'Q10o-', props: c => ({ pet: evocazione, character: c, onChange: noop }) },
        // pagina dei compagni della stampa: eidolon col soffio, draghetto di classe, unicorno e rinoceronte (danni d'area, cura, supporto)
        ...['DCP16-', 'DCP17-', 'DCP18-'].map((scheda): Voce => ({
            file: di('print/PrintPage5'), nome: 'PrintPage5', variante: scheda, scheda, nelCampione: true,
            props: c => ({ data: buildPrintPage5(c, 'it'), subtitle: '', t: makePrintTranslator('it') }),
        })),
        // lotto 2D: le caselle di ogni abilità del famiglio con una scelta, e l'avviso delle scelte riservate
        ...['fam-skilled', 'fam-resistance', 'fam-fast-movement', 'fam-elemental', 'fam-damage-avoidance'].map((abilita): Voce => ({
            file: di('desktop/pets/FamiliarAbilityChoices'), nome: 'FamiliarAbilityChoices', variante: abilita, scheda: 'Q01-',
            props: c => ({ character: c, abilityId: abilita, selectedAbilities: [abilita], choices: {}, familiarLimit: 6, onChoicesChange: noop }),
        })),
        { file: di('desktop/pets/FamiliarReservedHint'), nome: 'FamiliarReservedHint', scheda: 'Q01-', props: c => ({
            character: conTalento({ ...c, level: 20 }, 'Soul Warden Dedication', 'Draconic Acolyte Dedication', 'Rivethun Emissary Dedication', 'Elementalist Dedication',
                'Psychopomp Familiar', 'Enhanced Psychopomp Familiar', 'Draconic Familiar', 'Emissary Familiar', 'Elemental Familiar'),
        }) },
        { file: di('desktop/SummonPickerModal'), nome: 'SummonPickerContent', props: () => ({ entries: indice, initialSpellSlug: 'summon-animal', initialRank: 3, initialSelectedId: 'giant-rat', onConfirm: noop, onClose: noop }) },
        { file: di('desktop/impulses/ImpulseStanceCheckbox'), nome: 'ImpulseStanceCheckbox', scheda: 'Q24-', props: (c, a) => ({ character: c, stance: 'furnaceForm', title: 'Forma di Fornace', icon: 'fire', label: 'Attiva', onCharacterUpdate: a }) },
        { file: di('desktop/gear/ScrollConfig'), nome: 'ScrollConfig', scheda: 'Q10o-', props: (c, a) => ({ character: c, itemId: c.equipment[0]?.id, instanceKey: c.equipment[0]?.instanceId ?? c.equipment[0]?.id, onCharacterUpdate: a }) },
        // #435: i bastoni (cariche, «Prepara», righe per rango) e i due tasti «Ingannare» (scheda Q23: Mago con un bastone e il talento)
        { file: di('desktop/spells/StaffSection'), nome: 'StaffSection', scheda: 'Q21-', props: (c, a) => ({
            character: c, onCharacterUpdate: a, keyMod: 4, variantActions: {}, onVariantActionsChange: noop,
            getHeightenedDisplay: (s: unknown) => s, spellDamageDisplay: () => '', spellNeedsRoll: () => false, onViewSpellDetails: noop, openDiceBoxForSpellAs: noop,
        }) },
        { file: di('desktop/spells/TrickButtons'), nome: 'TrickButtons', scheda: 'Q23-', props: () => ({ spellName: 'Palla di Fuoco', modifier: 7, onRecord: noop, testIdPrefix: 'staff-trick', hint: 'Prova di Arcano, Natura, Occultismo o Religione' }) },
        { file: di('desktop/gear/WandConfig'), nome: 'WandConfig', scheda: 'Q10o-', props: (c, a) => ({ character: c, itemId: c.equipment[0]?.id, instanceKey: c.equipment[0]?.instanceId ?? c.equipment[0]?.id, onCharacterUpdate: a }) },
        { file: di('desktop/spells/WandRollButtons'), nome: 'WandRollButtons', props: () => ({ wandName: 'Wand of Spiritual Warfare', wandNameIt: 'Bacchetta della Guerra Spirituale', rolls: [{ formula: '2d4', type: 'spirit', persistent: false }, { formula: '1d6', type: 'fire', persistent: true }] }) },
        { file: di('desktop/spells/WandOverchargeButtons'), nome: 'WandOverchargeButtons', scheda: 'Q10o-', props: (c, a) => ({ character: c, castItemKey: 'k', wandName: 'Bacchetta', spent: true, overcharged: false, checkPending: true, onCharacterUpdate: a, onExtraCast: noop }) },
        { file: di('mobile/MobileInitiativePanel'), nome: 'MobileInitiativePanel', props: () => ({ active: { code: 'ABC234', uid: 'gm', gm: true }, controls: null }) },
        // i due tiri per colpire: sul primo «Ultima carta» riapre una carta con un tiro scritto sopra (il pulsante «Tira…», 2d6 di sanguinamento)
        scenarioMazzo('colpo critico', 20, { kind: 'hit', number: 19, column: 'slashing' }),
        scenarioMazzo('fallimento critico', 1, { kind: 'fumble', number: 16, column: 'melee' }),
        scenarioMazzoAlTavolo('ok'), scenarioMazzoAlTavolo('irraggiungibile'), scenarioMazzoAlTavolo('chiuso'), scenarioMazzoAlTavolo('in attesa'),
        ...scenariDelTavolo(),
        ...tesiDelMago(),
        ...componentiDelleUltimePr(),
        ...controlliDeiMutageni(),
    ];

    for (const [pannello, fixtures] of PANNELLI) {
        for (const fixture of fixtures) {
            elenco.push({ file: di(`desktop/${pannello}`), nome: pannello, variante: fixture.replace(/-$/, ''), scheda: fixture, ...(/custom/.test(fixture) ? { prepara: conPacchetto } : {}) });
        }
    }

    elenco.push(...righeSituazionali());

    return elenco.map((voce): Scenario => {
        let costruita: Character | null = null;
        const scheda = () => {
            if (voce.costruisci) return (costruita ??= voce.costruisci());
            return leggiFixture(fixtureCon(voce.scheda ?? 'Q01-'));
        };
        return {
            nome: `componente ${voce.nome}${voce.variante ? ` (${voce.variante})` : ''}`,
            // prima i nomi più lunghi, perché uno può contenerne un altro
            ignora: [...testiUtente(scheda()), ...(voce.prepara === conPacchetto ? nomiDelPacchetto() : []), 'Ratto Gigante', 'Amiri', 'Lupo', 'Orco', 'Anna', 'Bruno', 'Carla']
                .sort((a, b) => b.length - a.length),
            prepara: () => { _resetCharacterStorageForTests(); upsertCharacter(scheda()); voce.prepara?.(); resetCustomPackCache(); },
            nodo: () => {
                const montaggio = createElement(Montaggio, { file: voce.file, nome: voce.nome, iniziale: scheda(), props: voce.props ?? base });
                return voce.avvolgi ? voce.avvolgi(montaggio) : montaggio;
            },
            ...(voce.dopo ? { dopo: voce.dopo } : {}),
            // le righe di un pannello hanno testi diversi: con i tetti condivisi, dopo le prime schede non si aprirebbe più nessun dettaglio
            ...(PANNELLI.some(([p]) => p === voce.nome) && !voce.nelCampione ? { limitiPropri: { perGruppo: 8, profondita: 3, maxClick: 40 } } : {}),
        };
    });
}
