/**
 * Fixture QA per le ricette dell'ondata 3, area S2 (classi e talenti). Numeri `no` da 450 a 499.
 * Ricette: docs/report/ricette-qa-ondata3.md, gruppo B (3D2-3D5, 3E1-3E4, 3E7, 3F2, 3F3, FA6, FB3, ST2).
 * I `check` asseriscono i valori che la UI mostra (stesse funzioni dell'app): i numeri attesi nelle ricette escono da qui.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getEffectiveConditions } from '../conditionModifiers';
import type { Character } from '../../types/character';
import { migrateCharacter } from '../../types/character';
import { getGear, getWeapons } from '../../data/pf2e-loader';
import { getCharacterActions } from '../characterActions';
import { getSpitAmbientMagic } from '../ostilliSpit';
import { listFeatDailyPicks, setFeatDailyPick } from '../featDailyPicks';
import { recalculateCharacter } from '../characterRecalculator';
import { collectSituationalEffects } from '../situationalEffects';
import { setSituationToggle, isToggleOn } from '../situationalToggles';
import { getKineticistElements } from '../kineticistElements';
import { getSpecializationById } from '../../data/classSpecializations';
import { getUnmetDedicationFeats } from '../unmetFeatPrereqs';
import { getFeatChoiceDisplayLabels } from '../featChoiceDisplay';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import type { PlanChoiceLabels } from '../planChoiceTypes';
import { getWeaponDamageParts } from '../pf2e-math';
import { getMagusStudyStrikeTraits } from '../magusStudyStrikes';
import { collectActiveItemActivations } from '../itemActivations';
import { chooseCompanionType, chooseIncredibleAdvancement, resolveCompanion } from '../animalCompanion';
import { createAnimalCompanion, createEidolon } from '../../data/pets';
import { calculateCompanionStats, calculateEidolonStats } from '../petStats';
import { petStrikeExtras } from '../petStrikeOptions';
import { getBlessedArmament } from '../championBlessingSystem';
import { resolveDesignated } from '../designatedItems';
import { IKON, getExemplarStrikeEffects, exemplarFlatNameIt, isExemplarSpiritStrike } from '../exemplarImmanence';
import { sparkTranscend } from '../exemplarSpark';
import { getCharacterReach, getStrikeReach } from '../strikeReach';
import { getUsableIkonIds } from '../exemplarIkons';
import { parseDescriptionBlocks } from '../richDescription';
import { situationalRowName } from '../../components/desktop/situationalRowName';
import { localizeTrait } from '../traitLabel';
import { wandOwnRolls, namedWandSpell } from '../namedWands';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getCompanionSpecializationSlots, getAvailableCompanionSpecializations } from '../companionStage';
import { getContentNameIt } from '../../data/translations';
import { COMPANION_SPECIALIZATIONS } from '../../data/pets';
import { calculateConstructStats } from '../inventorConstruct';
import { getPetPreyView } from '../rangerFeatEffects';
import { getSupportCompanions } from '../companionSupport';
import { setCompanionSupport } from '../companionSupportState';
import { getWeaponOptionalModifiers } from '../weaponOptionalModifiers';
import { getPetAreaDamage } from '../petAreaDamage';
import { classCompanionPets } from '../classCompanionPets';
import { getTactics } from '../../data/tactics';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => ((language === 'it' ? itDict : enDict) as Record<string, string>)[key] || key,
    getName: entity => (language === 'it' ? entity.nameIt || entity.name : entity.name),
});
/** Come «Indossato» + «Investi» dalla scheda: l'oggetto passa a worn + invested e la scheda si ricalcola */
const worn = (c: Character, name: string, extra: object = {}): Character =>
    recalculateCharacter({ ...c, equipment: c.equipment.map(e => (e.name === name ? { ...e, worn: true, invested: true, ...extra } : e)) } as Character);
const resistance = (c: Character, type: string) => (c.resistances ?? []).find(r => r.type === type);
const row = (c: Character, atom: string) => collectSituationalEffects(c).groups.find(g => g.toggle === atom);

export const QA_SPECS_O3S2: QaSpec[] = [
    {
        // 3D2: le due azioni dell'Ostilli, la scelta del giorno del dardo e la scelta dell'energia salvata sul talento (8° livello: «choose one of the following: acid, cold, electricity, fire, or sonic»)
        file: 'O3S2-guerriero-ostilli-L8', no: 450, name: 'QA3 Guerriero Ostilli L8', cls: 'Fighter', level: 8, freeArchetype: true,
        feats: [
            { feat: 'Ostilli Host Dedication', slot: 'archetype', level: 2 },
            { feat: 'Versatile Mutation', slot: 'archetype', level: 4, choices: ['fire'], choiceMap: { 'versatile-mutation_versatileMutation_0': 'fire' } },
        ],
        note: '3D2: Guerriero 8° con Ostilli Host Dedication e Versatile Mutation (energia scelta sul talento: fuoco): azioni Respingere/Sputare la Magia Ambientale e scelta del giorno del dardo',
        effective: ['Ostilli Host Dedication', 'Versatile Mutation'],
        check: c => {
            // le scelte salvate sul talento (non solo nel piano): energia = fuoco, nella chiave a posto 0 che l'app legge
            const vm = c.feats.find(f => f.featId === 'versatile-mutation')!;
            expect(vm.choices).toEqual(['fire']);
            expect(vm.choiceMap).toEqual({ 'versatile-mutation_versatileMutation_0': 'fire' });
            expect(getCharacterActions(c, 'en').map(a => a.name)).toEqual(expect.arrayContaining(['Repel Ambient Magic', 'Spit Ambient Magic']));
            expect(getCharacterActions(c, 'it').find(a => a.name === 'Repel Ambient Magic')!.nameIt).toBe('Respingere la Magia Ambientale');
            const pick = listFeatDailyPicks(c).find(p => p.flag === 'versatileMutationDamage')!;
            // «bludgeoning or slashing damage instead of piercing» sempre; l'energia scelta sul talento all'8° livello si aggiunge
            expect(pick.options).toEqual(['bludgeoning', 'fire', 'piercing', 'slashing']);
            expect(pick.value).toBeUndefined();
            const fire = recalculateCharacter(setFeatDailyPick(c, pick.featId, 'versatileMutationDamage', 'fire'));
            const spit = getCharacterActions(fire, 'it').find(a => a.name === 'Spit Ambient Magic')!;
            expect(spit.nameIt).toBe('Sputare la Magia Ambientale');
            expect(spit.rawDescription).toContain('[fire]]');
            expect(spit.traits).toEqual(['concentrate', 'magical', 'fire']);
            expect(spit.traits.map(t => localizeTrait(t, 'it', tIt))).toEqual(['Concentrazione', 'Magico', 'Fuoco']);
            // la riga del talento in Talenti mostra la scelta salvata (energia: fuoco)
            expect([...getFeatChoiceDisplayLabels(c, labels('it')).values()]).toEqual([['Fuoco']]);
            // cambiando l'energia sul talento (Freddo al posto di Fuoco) la scelta del giorno offre Freddo e non più Fuoco
            const cold = { ...c, feats: c.feats.map(f => (f.featId === 'versatile-mutation' ? { ...f, choices: ['cold'], choiceMap: { 'versatile-mutation_versatileMutation_0': 'cold' } } : f)) } as Character;
            expect(listFeatDailyPicks(recalculateCharacter(cold)).find(p => p.flag === 'versatileMutationDamage')!.options).toEqual(['bludgeoning', 'cold', 'piercing', 'slashing']);
            // senza scelta il dardo resta perforante, senza il tratto dell'energia
            const plain = getCharacterActions(c, 'it').find(a => a.name === 'Spit Ambient Magic')!;
            expect(plain.rawDescription).toContain('[piercing]]');
            expect(plain.traits).toEqual(['concentrate', 'magical']);
            // dadi del dardo secondo il testo (1d6 + 1d6 ogni 4 livelli dal 2°): all'8° livello sono 2d6; al 4° sarebbe 1d6
            expect(1 + Math.floor((c.level - 2) / 4)).toBe(2);
            expect(1 + Math.floor((4 - 2) / 4)).toBe(1);
            // dopo il fix DIF-2 (fix-qa-ondata3): il dettaglio ha i dadi calcolati dal livello, non la formula a parole
            const text = parseDescriptionBlocks(spit.rawDescription ?? '', 'it').map(b => ('text' in b ? b.text : '')).join(' ');
            // la frase intera come la mostra il dettaglio (il «tiro salvezza @Check…» del testo d'origine diventa «tiro salvezza base su Riflessi» a schermo, decisione utente 2026-12-04)
            expect(text.replace(/\s+/g, ' ')).toContain("Il tuo ostilli lampeggia di rosso mentre rigurgita un dardo di magia contro un bersaglio entro 9 m. Questo dardo magico infligge 2d6 danni da fuoco (tiro salvezza base su Riflessi contro la più alta tra la tua CD di classe o la CD dell'incantesimo). Questi danni aumentano di 1d6 al 6° livello e ogni 4 livelli successivi.");
            expect(text).not.toContain('un quarto di');
            // carta del dardo (fix DIF-2, SpitAmbientMagicCard): dadi del livello, tipo scelto, gittata 30 ft = 9 m, TS Riflessi base, CD = la piu' alta fra CD di classe e CD incantesimi
            expect(getSpitAmbientMagic(fire)).toEqual({ damage: { dice: '2d6', type: 'fire' }, save: { stat: 'reflex', basic: true }, dc: 24, lengthFt: 30 }); // CD 24 = 10 + 8 (livello) + 2 (addestrato) + 4 (For 19)
            expect(getSpitAmbientMagic(c)?.damage).toEqual({ dice: '2d6', type: 'piercing' });
            expect(getSpitAmbientMagic({ ...c, level: 4 } as Character)?.damage.dice).toBe('1d6');
            expect(getSpitAmbientMagic({ ...c, level: 10 } as Character)?.damage.dice).toBe('3d6');
        },
    },
    {
        // 3D3: Il Nano d'Ottone (resistenza = livello, scelta del tipo) e Fucile Rowan (tendina del tipo di danno), tutti e due ancora da indossare/impugnare dalla UI
        file: 'O3S2-guerriero-nano-rowan-L5', no: 451, name: 'QA3 Guerriero Nano Rowan L5', cls: 'Fighter', level: 5,
        items: [{ name: 'The Brass Dwarf', kind: 'gear' }, { name: 'Rowan Rifle', kind: 'weapon', hands: 2 }],
        note: '3D3: Il Nano d\'Ottone nello zaino (non indossato) e Fucile Rowan impugnato a due mani: scelta del tipo di resistenza e del tipo di danno dalle tendine',
        check: c => {
            const dwarf = c.equipment.find(e => e.name === 'The Brass Dwarf')!;
            expect(dwarf.worn).toBeFalsy();
            expect(resistance(c, 'fire')).toBeUndefined();
            // «When you invest The Brass Dwarf, you gain resistance to fire equal to your level»: 5 al 5° livello
            expect(resistance(worn(c, 'The Brass Dwarf'), 'fire')).toMatchObject({ value: 5 });
            // scelta del giocatore «acid» (tendina): resistenza acido 5 al posto di quella al fuoco
            const acid = worn(c, 'The Brass Dwarf', { ruleChoices: { brassDwarfResistance: 'acid' } });
            expect(resistance(acid, 'acid')).toMatchObject({ value: 5 });
            expect(resistance(acid, 'fire')).toBeUndefined();
            expect(getWeapons().find(w => w.name === 'Rowan Rifle')!.damageType).toBe('fire');
        },
    },
    {
        // 3D4: sarangay con Warding Jewel e Gemma della Fronte addosso (in 3D4 il QA aveva provato solo senza la gemma)
        file: 'O3S2-sarangay-gemma-L5', no: 452, name: 'QA3 Sarangay Gemma L5', cls: 'Fighter', level: 5, ancestry: 'Sarangay',
        feats: [{ feat: 'Warding Jewel', slot: 'ancestry', level: 5 }],
        items: [{ name: 'Head Gem', kind: 'gear', equip: true }],
        note: '3D4: sarangay di 5° con Warding Jewel e Head Gem addosso (indossata e investita): resistenze e riga «Gemma della Fronte»',
        effective: ['Warding Jewel'],
        check: c => {
            const gem = c.equipment.find(e => e.name === 'Head Gem')!;
            expect(gem.worn && gem.invested).toBe(true);
            // Gioiello Protettore al 5° livello: perforante 2, tagliente 1 (valori visti dal QA d'origine sul sarangay senza gemma), non condizionali
            expect(resistance(c, 'piercing')).toMatchObject({ value: 2 });
            expect(resistance(c, 'slashing')).toMatchObject({ value: 1 });
            expect(resistance(c, 'piercing')?.conditional).toBeFalsy();
            expect(row(c, 'has-sarangay-head-gem')?.on).toBe(true);
            // la riga sospesa (gemma tolta): le resistenze spariscono, e `off:` resta salvato
            const off = recalculateCharacter(setSituationToggle(c, 'has-sarangay-head-gem', false));
            expect(off.activeToggles).toContain('off:has-sarangay-head-gem');
            expect(off.resistances ?? []).toHaveLength(0);
            expect(row(off, 'has-sarangay-head-gem')?.on).toBe(false);
        },
    },
    {
        // 3D5: Campione con talento d'aura (Aura of Determination) e Dedizione del Comandante: le righe delle aure partono accese
        file: 'O3S2-campione-aure-L14', no: 453, name: 'QA3 Campione Aure L14', cls: 'Champion', level: 14, specialization: 'peEXunfbSD8WcMFk', freeArchetype: true,
        feats: [{ feat: 'Aura of Determination', level: 14 }, { feat: 'Commander Dedication', slot: 'archetype', level: 2 }],
        note: '3D5: Campione 14° con Aura of Determination e Commander Dedication (Archetipo Gratuito acceso): aura del Campione accesa nel pannello situazionale, stendardo del Comandante (Dedizione) acceso; la sua riga compare con una tattica nel folio che chiede l\'aura',
        effective: ['Aura of Determination', 'Commander Dedication'],
        check: c => {
            // l'aura del Campione ha la sua riga, accesa di partenza; «Allievo del Canone» (student-of-the-canon) è una riga che c'è sempre, spenta
            const groups = collectSituationalEffects(c).groups.map(g => [g.toggle, g.on]);
            expect(groups).toEqual([['self:effect:champions-aura', true], ['student-of-the-canon', false]]);
            expect(situationalRowName('self:effect:champions-aura', 'it', tIt)).toBe('Aura del campione');
            // lo stendardo della Dedizione parte acceso; la sua riga (che ferma le tattiche con l'aura) c'è solo con una di quelle nel folio
            expect(isToggleOn(c, 'commanders-banner')).toBe(true);
            const strikeHard = getTactics().find(t => t.name === 'Strike Hard!')!.id;
            expect(row({ ...c, tactics: { known: [strikeHard], prepared: [] } }, 'commanders-banner')?.on).toBe(true);
            // spenta dalla riga: `off:` salvato e l'aura (con l'opzione dei dati) si spegne; riaccesa torna
            const off = recalculateCharacter(setSituationToggle(c, 'self:effect:champions-aura', false));
            expect(off.activeToggles).toContain('off:self:effect:champions-aura');
            expect(isToggleOn(off, 'champions-aura')).toBe(false);
            expect(row(off, 'self:effect:champions-aura')?.on).toBe(false);
            const on = recalculateCharacter(setSituationToggle(off, 'self:effect:champions-aura', true));
            expect(on.activeToggles ?? []).not.toContain('off:self:effect:champions-aura');
            expect(row(on, 'self:effect:champions-aura')?.on).toBe(true);
            // lo «spento» sopravvive a un ricalcolo (= ricaricare la scheda)
            expect(row(recalculateCharacter(off), 'self:effect:champions-aura')?.on).toBe(false);
        },
    },
    {
        // 3D5 (parte Comandante): la classe Comandante ha la riga dello stendardo, accesa di partenza
        file: 'O3S2-comandante-stendardo-L5', no: 464, name: 'QA3 Comandante Stendardo L5', cls: 'Commander', level: 5, base: 'Q21a-comandante-L5.json',
        note: '3D5: copia di Q21a (Comandante 5°) per la riga «Stendardo del Comandante» accesa di partenza',
        check: c => {
            expect(row(c, 'commanders-banner')?.on).toBe(true);
            expect(situationalRowName('commanders-banner', 'it', tIt)).toBe('Stendardo del Comandante');
            const off = recalculateCharacter(setSituationToggle(c, 'commanders-banner', false));
            expect(off.activeToggles).toContain('off:commanders-banner');
            expect(row(off, 'commanders-banner')?.on).toBe(false);
            expect(row(recalculateCharacter(off), 'commanders-banner')?.on).toBe(false);
            expect(row(recalculateCharacter(setSituationToggle(off, 'commanders-banner', true)), 'commanders-banner')?.on).toBe(true);
        },
    },
    {
        // 3E1: finestra del Cineticista con il portale dell'Acqua (nome italiano dei portali)
        file: 'O3S2-cinetista-acqua-L13', no: 454, name: 'QA3 Cinetista Acqua L13', cls: 'Kineticist', level: 13, base: 'Q24-cinetista-acqua-aura-L13.json',
        note: '3E1: copia di Q24 (Cinetista 13°, portale singolo dell\'Acqua) per la finestra «Gestione Cineticista»',
        check: c => {
            expect(c.classSpecializationId).toBe('MvunDFH8Karxee0t');
            expect(getKineticistElements(c)).toEqual(['water']);
            expect(getSpecializationById('MvunDFH8Karxee0t')?.nameIt).toBe('Portale dell\'Acqua');
            expect(c.kineticistGateMode).toBe('single');
            expect(tIt('kineticistModal.title')).toBe('Gestione Cineticista');
            expect(tIt('kineticistModal.singleGate')).toBe('Portale singolo');
            expect(tIt('traits.water')).toBeTruthy();
        },
    },
    {
        // 3E2: talento d'archetipo senza la sua Dedizione (avviso) e Sapienza scelta per nome
        file: 'O3S2-ladro-dedizione-mancante-L12', no: 455, name: 'QA3 Ladro Dedizione mancante L12', cls: 'Rogue', level: 12, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        feats: [{ feat: 'Minion Guise', level: 12 }, { feat: 'Additional Lore', slot: 'skill', level: 2, choices: ['Warfare'], choiceMap: { lore: 'Warfare' } }],
        note: '3E2: Ladro 12° con Minion Guise senza Vigilante Dedication (avviso) e Additional Lore (Warfare)',
        check: c => {
            expect(getUnmetDedicationFeats(c).flatMap(u => u.missing)).toEqual(['Vigilante Dedication']);
            expect(getContentNameIt('feat', 'Vigilante Dedication')).toBe('Dedizione del Vigilante');
            // la voce di Additional Lore (indice 1 in `feats`) mostra la materia: «Guerra» in italiano, «Warfare» in inglese
            expect(getFeatChoiceDisplayLabels(c, labels('it')).get(1)).toEqual(['Guerra']);
            expect(getFeatChoiceDisplayLabels(c, labels('en')).get(1)).toEqual(['Warfare']);
            expect(tIt('feats.unmetDedication')).toBe('Prerequisito non soddisfatto');
        },
    },
    {
        // 3E3: Magus con lo studio ibrido Resurgent Maelstrom; l'arma improvvisata si spunta dalla UI
        file: 'O3S2-magus-maelstrom-L5', no: 456, name: 'QA3 Magus Maelstrom L5', cls: 'Magus', level: 5, classKey: 'str', boosts: ['str', 'dex', 'con', 'int'], specialization: 'Resurgent Maelstrom',
        items: [{ name: 'Whip', kind: 'weapon', hands: 1 }, { name: 'Dagger', kind: 'weapon' }],
        note: '3E3: Magus 5° (Resurgent Maelstrom): Frusta impugnata a una mano e Pugnale nello zaino; «Arma improvvisata» spuntata dalle Opzioni arma',
        check: c => {
            const whip = getWeapons().find(w => w.name === 'Whip')!;
            const dagger = getWeapons().find(w => w.name === 'Dagger')!;
            // la Frusta è d4 e non agile: da improvvisata sale a d6 (minimo del Maelstrom Resurgente); il Pugnale è agile e resta d4
            expect(whip.damage).toBe('1d4');
            expect(whip.traits).not.toContain('agile');
            expect(dagger.traits).toContain('agile');
            const improvised = { customization: { improvised: true } } as never;
            expect(getWeaponDamageParts(c, whip, false, undefined)?.die).toBe(4);
            expect(getWeaponDamageParts(c, whip, false, improvised)?.die).toBe(6);
            expect(getWeaponDamageParts(c, dagger, false, improvised)?.die).toBe(4);
            // tratti aggiunti: Acqua + Pugnalata alle spalle a una mano, Acqua + Vigorosa a due mani
            expect(getMagusStudyStrikeTraits(whip.traits, c, whip, { hands: 1, improvised: true })).toEqual([...whip.traits, 'water', 'backstabber']);
            expect(getMagusStudyStrikeTraits(whip.traits, c, whip, { hands: 2, improvised: true })).toEqual([...whip.traits, 'water', 'forceful']);
            expect(['water', 'backstabber', 'forceful'].map(t => localizeTrait(t, 'it', tIt))).toEqual(['Acqua', 'Pugnalata alle spalle', 'Vigorosa']);
            // senza la spunta nessun tratto in più
            expect(getMagusStudyStrikeTraits(whip.traits, c, whip, { hands: 1 })).toEqual(whip.traits);
        },
    },
    {
        // 3E4: Mago con la risorsa «Scaricare Oggetto Legato», le bacchette nominate e oggetti con attivazione (Comando, Interagire)
        file: 'O3S2-mago-risorse-L10', no: 457, name: 'QA3 Mago Risorse L10', cls: 'Wizard', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        items: [
            { name: 'Wand of Smoldering Fireballs (3rd-Rank Spell)', kind: 'gear', equip: true },
            { name: 'Aeon Stone (Azure Briolette)', kind: 'gear', equip: true },
            { name: 'Aluum Charm', kind: 'gear', equip: true },
        ],
        note: '3E4: Mago 10° con la bacchetta delle Palle di Fuoco Fumanti, Aeon Stone (Azure Briolette) e Aluum Charm addosso; risorsa «Scaricare Oggetto Legato»',
        check: c => {
            expect(c.customResources?.filter(r => r.id === 'wizard-drain-bonded-item').map(r => [r.name, r.max, r.current])).toEqual([['Drain Bonded Item', 1, 1]]);
            expect(getContentNameIt('action', 'Drain Bonded Item')).toBe('Scaricare Oggetto Legato');
            // bacchetta nominata: il suo danno proprio è un tiro (1d6 fuoco persistente) con il nome della bacchetta in italiano
            const wand = c.equipment.find(e => e.name.startsWith('Wand of Smoldering'))!;
            expect(wandOwnRolls(wand.id)).toEqual([{ formula: '1d6', type: 'fire', persistent: true }]);
            // la riga della scheda Incantesimi → Incantesimi innati (derivata dall'inventario a ogni lettura, non salvata): rango 3, un uso al giorno, il tiro proprio della bacchetta
            const entry = getItemGrantedSpellEntries(c).find(e => e.itemName === wand.name)!;
            expect(entry).toMatchObject({ rank: 3, maxCasts: 1, castsLeft: 1, itemNameIt: 'Bacchetta delle Palle di Fuoco Fumanti (Incantesimo di Rango 3)' });
            expect(entry.wandRolls).toEqual([{ formula: '1d6', type: 'fire', persistent: true }]);
            expect(namedWandSpell(wand.id)?.rank).toBe(3);
            expect(getContentNameIt('equipment', wand.name)).toBe('Bacchetta delle Palle di Fuoco Fumanti (Incantesimo di Rango 3)');
            // il testo italiano del pulsante («1d6 fuoco persistente») lo compone WandRollButtons.tsx:32 ed e' provato da WandRollButtons.dom.test.tsx: qui non si richiama localizeSpellDamage (guardia spellDamageLocalizeScan)
            // attivazioni: Aeon Stone (Azure Briolette) ha «envision» e «command, interact»; Aluum Charm ha «command»
            const act = collectActiveItemActivations(c, id => getGear().find(g => g.id === id) as never, 'it');
            expect(act.map(g => [g.source.name, g.activations.map(a => a.traits)])).toEqual(expect.arrayContaining([
                ['Aeon Stone (Azure Briolette)', [['envision'], ['command', 'interact']]],
                ['Aluum Charm', [['command']]],
            ]));
            // badge dei tratti: «Comando» e «Interagire» (ACTIVATION_COMPONENT_IT di ItemActivationsSection); «envision» non ha un termine italiano nel glossario e oggi esce «Envision» (vedi ricetta 3E4, Dubbi)
            expect(localizeTrait('envision', 'it', tIt)).toBe('Envision');
            // costi: Aeon Stone prima attivazione reazione, seconda 2 azioni; Aluum Charm 2 azioni
            expect(act.find(g => g.source.name === 'Aeon Stone (Azure Briolette)')!.activations.map(a => a.cost)).toEqual(['reaction', '2']);
            expect(act.find(g => g.source.name === 'Aluum Charm')!.activations.map(a => a.cost)).toEqual(['2']);
        },
    },
    {
        // 3E7: Evocatore con eidolon: «Manifestare l'Eidolon» (tratti)
        file: 'O3S2-evocatore-eidolon-L5', no: 458, name: 'QA3 Evocatore Eidolon L5', cls: 'Summoner', level: 5, base: 'D-evocatore-eidolon-L5.json',
        note: '3E7: copia di D-evocatore-eidolon-L5 per «Manifestare l\'Eidolon» nella scheda Azioni (tratti)',
        check: c => {
            // una sola carta: quella del dato Foundry, con il tratto della tradizione (QA giro 2, 3E7/FL-3)
            const cards = getCharacterActions(c, 'it').filter(a => a.name === 'Manifest Eidolon' || a.id === 'pet-manifest-eidolon');
            expect(cards).toHaveLength(1);
            const act = cards[0];
            expect(act.id).toBe('n5vwBnLSlIXL9ptp');
            expect(act.nameIt).toBe('Manifestare l\'Eidolon');
            expect(act.cost).toBe('3');
            // tratti dei dati più il tratto della tradizione dell'eidolon (qui primordiale)
            expect(act.traits).toEqual(['concentrate', 'manipulate', 'summoner', 'teleportation', 'primal']);
            expect(act.traits.map(t => localizeTrait(t, 'it', tIt))).toEqual(['Concentrazione', 'Manipolare', 'Convocatore', 'Teletrasporto', 'Primordiale']);
            expect(act.traits).not.toContain('manifestation');
        },
    },
    {
        // 3F2: Ranger 16° con compagno (lupo) e Specialized Companion (Ranger): bottoni della specializzazione nella finestra
        file: 'O3S2-ranger-compagno-L16', no: 459, name: 'QA3 Ranger Compagno L16', cls: 'Ranger', level: 16, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], specialization: 'Precision',
        feats: [{ feat: 'Animal Companion (Ranger)', level: 1 }, { feat: 'Mature Animal Companion (Ranger)', level: 6 }, { feat: 'Incredible Companion (Ranger)', level: 10 }, { feat: 'Specialized Companion (Ranger)', level: 16 }],
        patch: c => chooseCompanionType(c, 'ranger', 'wolf'),
        note: '3F2: Ranger 16° con lupo e Specialized Companion (Ranger): una specializzazione da scegliere dalla finestra Ranger',
        effective: ['Animal Companion (Ranger)', 'Specialized Companion (Ranger)'],
        check: c => {
            expect(c.rangerCompanion?.companionTypeId).toBe('wolf');
            expect(c.pets ?? []).toHaveLength(0);
            // un posto di specializzazione (Specialized Companion (Ranger), 16°) e sei bottoni (le specializzazioni comuni)
            expect(getCompanionSpecializationSlots(c)).toBe(1);
            expect(getAvailableCompanionSpecializations(c)).toEqual(['ambusher', 'bully', 'daredevil', 'racer', 'tracker', 'wrecker']);
            expect(getAvailableCompanionSpecializations(c).map(id => COMPANION_SPECIALIZATIONS[id].ability.nameIt)).toEqual(['Imboscatore', 'Prepotente', 'Temerario', 'Corridore', 'Segugio', 'Distruttore']);
            // a 15° il posto non c'è ancora
            expect(getCompanionSpecializationSlots({ ...c, level: 15 })).toBe(0);
            // 3F3: lo stato «stesso compagno nei due posti» è una scheda vecchia: l'apertura/importazione (migrateCharacter) lo unisce in un posto solo, quindi una fixture Q non può contenerlo
            // il JSON vecchio da importare dal menu sta fuori da `scripts/qa/fixtures` (che molti test scansionano): scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json
            const legacy = JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'salvataggi-vecchi', 'O3S2-3F3-ranger-compagno-doppio-L8.json'), 'utf8')) as Character;
            expect(legacy.pets).toHaveLength(1);
            expect(legacy.rangerCompanion?.companionTypeId).toBe('wolf');
            expect(legacy.pets[0].name).toBe('Fenrir');
            const merged = migrateCharacter(legacy);
            expect(merged.pets).toHaveLength(0);
            expect(merged.rangerCompanion).toMatchObject({ companionTypeId: 'wolf', name: 'Fenrir', separateFromPets: true, hitPoints: { current: 20, max: 20 } });
        },
    },
    {
        // FA6: Campione con Armamento Benedetto (spada lunga nello zaino); l'arma si toglie dallo zaino dalla UI
        file: 'O3S2-campione-armamento-L5', no: 461, name: 'QA3 Campione Armamento L5', cls: 'Champion', level: 5, specialization: 'peEXunfbSD8WcMFk',
        items: [{ name: 'Longsword', kind: 'weapon' }],
        patch: () => ({ championData: { blessingSelections: ['blessed-armament'], blessedArmament: { itemId: 'qa-0', rune: 'ghostTouch' } } }) as Partial<Character>,
        note: 'FA6: Campione 5° con Armamento Benedetto sulla Spada lunga nello zaino (runa Tocco Spettrale)',
        check: c => {
            expect(getBlessedArmament(c)).toEqual({ itemId: 'qa-0', rune: 'ghostTouch' });
            expect(resolveDesignated(c, 'qa-0')?.name).toBe('Longsword');
            // spada fuori dallo zaino (Rimuovi oggetto): la scelta resta salvata ma `resolveDesignated` non la trova più → la nota dice «Scegli un armamento e una runa»
            const gone = { ...c, equipment: c.equipment.filter(e => e.instanceId !== 'qa-0') } as Character;
            expect(resolveDesignated(gone, 'qa-0')).toBeUndefined();
            expect(gone.championData?.blessedArmament).toEqual({ itemId: 'qa-0', rune: 'ghostTouch' });
            expect(tIt('champion.armamentActive')).toBe('Runa e specializzazione critica attive sull\'armamento scelto');
            expect(tIt('champion.armamentPick')).toBe('Scegli un armamento e una runa');
            expect(tIt('boundWeapon.gone')).toBe('Arma non più nello zaino');
        },
    },
    {
        // FB3: Esemplare con l'ikon Lama Scintillante con la scintilla e nessuna arma legata
        file: 'O3S2-esemplare-lama-L10', no: 462, name: 'QA3 Esemplare Lama L10', cls: 'Exemplar', level: 10, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        patch: () => ({ exemplarIkons: { selectedIkons: [IKON.blade], activeIkon: IKON.blade, dailyChoices: {} } }) as Partial<Character>,
        note: 'FB3: Esemplare 10° con Lama Scintillante come ikon con la scintilla, nessuna arma legata, Spada lunga impugnata',
        check: c => {
            expect(getUsableIkonIds(c)).toEqual([IKON.blade]);
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            const eff = getExemplarStrikeEffects(c, { id: sword.id, instanceId: 'qa-0', name: sword.name, traits: sword.traits, range: null, damageDice: 1, damage: sword.damage });
            // senza arma legata il danno dell'ikon è una spunta sul Colpo: 2 spirituale per dado dell'arma (1 dado) = +2
            expect(eff.flat).toEqual([]);
            expect(eff.optional).toHaveLength(1);
            expect(eff.optional[0]).toMatchObject({ bonus: 2, damageType: 'spirit', source: 'Gleaming Blade: +2 spirit', sourceIt: 'Lama Scintillante: +2 spirituale' });
        },
    },
    {
        // ST2: Esemplare 12° con Uccelli Accoppiati in Volo, Distorto dalla Furia (impresso nello Sguardo), epiteto Inquieto come la Marea; la Trascendenza si usa dalla UI
        file: 'O3S2-esemplare-spunte-L12', no: 463, name: 'QA3 Esemplare Spunte L12', cls: 'Exemplar', level: 12, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        feats: [{ feat: 'Additional Ikon', level: 8 }, { feat: 'Mated Birds in Paired Flight', level: 10 }, { feat: 'Warped by Rage', level: 12 }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Javelin', kind: 'weapon', hands: 1 }],
        patch: () => ({
            // Uccelli Accoppiati in Volo va impresso in un ikon d'arma che ammette un'arma da lancio (il testo del talento cita il Fodero d'Ombra; ikonAdmitsWeapon ammette il
            // Giavellotto per sheath, bow e starshot, non per blade): Fodero d'Ombra (sheath) legato al Giavellotto (instanceId `qa-1`, il secondo oggetto di `items`)
            exemplarIkons: { selectedIkons: [IKON.sheath, IKON.gaze, IKON.wreath, IKON.skin], activeIkon: IKON.gaze, dailyChoices: {},
                imbues: { 'mated-birds-in-paired-flight': IKON.sheath, 'warped-by-rage': IKON.gaze }, weaponItems: { [IKON.sheath]: 'qa-1' } },
            exemplarEpithets: { dominion: 'restless-as-the-tide' },
        }) as Partial<Character>,
        note: 'ST2: Esemplare 12° (scintilla nello Sguardo con Distorto dalla Furia impresso; Uccelli Accoppiati nell\'arco; epiteto Inquieto come la Marea); Trascendenza dalla UI',
        check: c => {
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            const jav = getWeapons().find(w => w.name === 'Javelin')!;
            const st = (w: typeof sword, ch: Character) => getExemplarStrikeEffects(ch, { id: w.id, instanceId: w.name === 'Javelin' ? 'qa-1' : 'qa-0', name: w.name, traits: w.traits, range: w.range ?? null, damageDice: 1, damage: w.damage });
            expect(getUsableIkonIds(c)).toHaveLength(4);
            // Distorto dalla Furia (scintilla nello Sguardo con il talento impresso): +4 di stato al danno dei Colpi in mischia, voce fissa del danno
            expect(st(sword, c).flat).toEqual([{ name: 'Warped by Rage (Enlarge)', value: 4, bonusType: 'status' }]);
            expect(exemplarFlatNameIt('Warped by Rage (Enlarge)')).toBe('Distorto dalla Furia (Ingrandire)');
            expect(getEffectiveConditions(c)).toContainEqual(expect.objectContaining({ id: 'clumsy', value: 1, source: 'Warped by Rage (Enlarge)' }));
            // epiteto del dominio al 12° livello: spunta sul colpo critico, +1 contundente (1 dado)
            expect(st(sword, c).optional.map(o => o.sourceIt)).toEqual(['Inquieto come la Marea: danni da schizzo (+1 contundenti)']);
            // Trascendenza dello Sguardo (scintilla espulsa): niente più Distorto dalla Furia, compare la spunta «Un Momento Senza Fine» (2d6 al 10°-17° livello)
            const after = recalculateCharacter(sparkTranscend(c));
            expect(st(sword, after).flat).toEqual([]);
            expect(st(sword, after).optional.map(o => o.sourceIt)).toEqual([
                'Un Momento Senza Fine: +2d6 di precisione (prossimo Colpo che va a segno)',
                'Inquieto come la Marea: danni da schizzo (+1 contundenti)',
            ]);
            // Uccelli Accoppiati in Volo: con l'interruttore `rejoin-in-flight` acceso, sulle armi da lancio, un dado dell'arma in più (qui d6 del giavellotto)
            const birds = setSituationToggle(c, 'rejoin-in-flight', true);
            // con l'ikon impresso E legato al giavellotto il dado NON e' una spunta ma un dado di danno aggiunto da solo al Colpo (`result.dice`, exemplarImmanence.ts: link 'linked')
            expect(st(jav, birds).dice).toEqual([{ name: 'Mated Birds in Paired Flight', dice: '1d6', damageType: undefined }]);
            expect(st(jav, birds).optional.map(o => o.sourceIt)).not.toContain('Uccelli Accoppiati in Volo: +1d6');
            expect(st(jav, c).dice).toEqual([]);
            // la Spada lunga (non da lancio, non legata all'ikon) non riceve il dado in più nemmeno con l'interruttore acceso
            expect(st(sword, birds).dice).toEqual([]);
            expect(st(sword, birds).optional.map(o => o.sourceIt)).not.toContain('Uccelli Accoppiati in Volo: +1d6');
            // (sospetto, non asserito: l'interruttore `rejoin-in-flight` non sembra avere una riga nel pannello situazionale: vedi «Difetti sospetti» nella ricetta ST2)
        },
    },
    {
        // ST2 (seconda tornata): Esemplare 18° con le azioni di trascendenza Burn out of Time (Eternity-Incinerating Blaze nello Spezzatitani), Fracture Mountains (Spezzatitani),
        // Heaven Rains an Ending (Infinite Blades Celestial Arrow nell'Arco Infallibile) e Flowing Spirit Strike (Lama Scintillante); ogni ikon legato alla sua arma
        file: 'O3S2-esemplare-trascendenza-L18', no: 465, name: 'QA3 Esemplare Trascendenza L18', cls: 'Exemplar', level: 18, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        feats: [{ feat: 'Additional Ikon', level: 8 }, { feat: 'Infinite Blades Celestial Arrow', level: 14 }, { feat: 'Eternity-Incinerating Blaze', level: 18 }],
        items: [{ name: 'Light Hammer', kind: 'weapon', hands: 1 }, { name: 'Longbow', kind: 'weapon' }],
        patch: () => ({
            exemplarIkons: { selectedIkons: [IKON.breaker, IKON.bow, IKON.scar], activeIkon: IKON.breaker, dailyChoices: {},
                imbues: { 'eternity-incinerating-blaze': IKON.breaker, 'infinite-blades-celestial-arrow': IKON.bow },
                weaponItems: { [IKON.breaker]: 'qa-0', [IKON.bow]: 'qa-1' } },
        }) as Partial<Character>,
        note: 'ST2: Esemplare 18° con Spezzatitani (Martello leggero), Arco Infallibile (Arco lungo, nello zaino); righe «Fratturare le Montagne», «Bruciare Fuori dal Tempo», «Il Cielo Porta una Fine» nel pannello situazionale',
        check: c => {
            const w = (name: string) => getWeapons().find(x => x.name === name)!;
            const hammer = w('Light Hammer'), bow = w('Longbow');
            const st = (x: typeof hammer, id: string, _ch: Character) => ({ id: x.id, instanceId: id, name: x.name, traits: x.traits, range: x.range ?? null, damageDice: 1, damage: x.damage });
            const eff = (x: typeof hammer, id: string, ch: Character) => getExemplarStrikeEffects(ch, st(x, id, ch));
            const on = (...t: string[]) => t.reduce((ch, a) => setSituationToggle(ch, a, true), c);
            expect(getUsableIkonIds(c)).toHaveLength(3);
            // le tre righe del pannello, spente
            const rows = collectSituationalEffects(c).groups.map(g => g.toggle);
            for (const t of ['fracture-mountains', 'burn-out-of-time', 'heaven-rains-an-ending']) expect(rows, t).toContain(t);
            // la scintilla è nello Spezzatitani: la riga di Flowing Spirit Strike (Lama Scintillante) non c'è
            expect(rows).not.toContain('flowing-spirit-strike');
            // Spezzatitani con la scintilla: immanenza 2 spirituale per dado (martello leggero: 1 dado = 2); con «Fracture Mountains» (18° livello): 8 spirituale + 3 dadi dell'arma (3d6)
            expect(eff(hammer, 'qa-0', c).flat).toEqual([{ name: 'Titan\'s Breaker', value: 2, damageType: 'spirit' }]);
            const frac = on('fracture-mountains');
            expect(eff(hammer, 'qa-0', frac).flat).toEqual([{ name: 'Fracture Mountains', value: 8, damageType: 'spirit' }]);
            expect(eff(hammer, 'qa-0', frac).dice).toEqual([{ name: 'Fracture Mountains', dice: '3d6', damageType: 'spirit' }]);
            // Burn out of Time (Eternity-Incinerating Blaze impresso nello Spezzatitani, legato al martello): +3d8 spirituale +3d8 vuoto
            expect(eff(hammer, 'qa-0', on('burn-out-of-time')).dice).toEqual([
                { name: 'Eternity-Incinerating Blaze', dice: '3d8', damageType: 'spirit' }, { name: 'Eternity-Incinerating Blaze', dice: '3d8', damageType: 'void' }]);
            // Heaven Rains an Ending: Colpo a distanza −2, danno spirituale (arco lungo); lo stesso Colpo senza interruttore non cambia
            expect(eff(bow, 'qa-1', on('heaven-rains-an-ending')).optional.map(o => [o.bonus, o.selectors[0]])).toContainEqual([-2, 'ranged-attack']);
            expect(isExemplarSpiritStrike(on('heaven-rains-an-ending'), st(bow, 'qa-1', c))).toBe(true);
            expect(isExemplarSpiritStrike(c, st(bow, 'qa-1', c))).toBe(false);
        },
    },
    {
        // ST2 (terza tornata): Esemplare 12° con Lama Scintillante (scintilla nell'ikon) legata alla Spada lunga, Ascia da battaglia non legata, Compliant Gold impresso nella Lama
        file: 'O3S2-esemplare-lama-fluente-L12', no: 466, name: 'QA3 Esemplare Lama Fluente L12', cls: 'Exemplar', level: 12, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        feats: [{ feat: 'Compliant Gold', level: 12 }],
        items: [{ name: 'Asp Coil', kind: 'weapon', hands: 1 }, { name: 'Battle Axe', kind: 'weapon', hands: 1 }],
        patch: () => ({
            exemplarIkons: { selectedIkons: [IKON.blade, IKON.scar, IKON.wreath], activeIkon: IKON.blade, dailyChoices: {},
                imbues: { 'compliant-gold': IKON.blade }, weaponItems: { [IKON.blade]: 'qa-0' } },
        }) as Partial<Character>,
        note: 'ST2: Esemplare 12° con Lama Scintillante con la scintilla, legata alla Spirale dell\'Aspide (Asp Coil, gruppo spada, ha già il tratto portata; qa-0); Ascia da battaglia (qa-1) non legata; riga «Colpo dello Spirito Fluente» nel pannello situazionale; Oro Compiacente (passivo) dà alla Spira d\'Aspide portata 15 piedi',
        check: c => {
            const w = (name: string) => getWeapons().find(x => x.name === name)!;
            const sword = w('Asp Coil'), axe = w('Battle Axe');
            const st = (x: typeof sword, id: string) => ({ id: x.id, instanceId: id, name: x.name, traits: x.traits, range: x.range ?? null, damageDice: 1, damage: x.damage });
            const on = (...t: string[]) => t.reduce((ch, a) => setSituationToggle(ch, a, true), c);
            const rows = collectSituationalEffects(c).groups.map(g => g.toggle);
            expect(rows).toContain('flowing-spirit-strike');
            expect(rows).not.toContain('compliant-gold-extra-reach');
            // Flowing Spirit Strike: danno spirituale solo per l'arma legata alla Lama (la Spada lunga); l'Ascia non cambia; il secondo Colpo -2 (spunta)
            expect(isExemplarSpiritStrike(c, st(sword, 'qa-0'))).toBe(false);
            expect(isExemplarSpiritStrike(on('flowing-spirit-strike'), st(sword, 'qa-0'))).toBe(true);
            expect(isExemplarSpiritStrike(on('flowing-spirit-strike'), st(axe, 'qa-1'))).toBe(false);
            expect(getExemplarStrikeEffects(on('flowing-spirit-strike'), st(sword, 'qa-0')).optional.map(o => [o.bonus, o.selectors[0]])).toContainEqual([-2, 'attack']);
            // Compliant Gold (passivo, nessun interruttore): l'arma dell'ikon che aveva già il tratto portata ha +10 piedi invece di +5 (r. 1760): per Colpo (getStrikeReach)
            expect(getCharacterReach(c)).toBe(5);
            expect(sword.traits).toContain('reach');
            const reachOf = (x: typeof sword, id: string) => getStrikeReach(c, { range: x.range ?? null, instanceId: id }, x.traits);
            expect([reachOf(sword, 'qa-0'), reachOf(axe, 'qa-1')]).toEqual([15, 5]);
            // il Pugno resta a 5
            expect(getStrikeReach(c, { range: null }, [])).toBe(5);
        },
    },
    // Tiro dei danni dei compagni (docs/report/fix-danni-compagni.md): il costrutto dell'Inventore e un compagno di classe con dadi di un altro tipo
    {
        file: 'DCP1-inventore-costrutto-L3', no: 490, name: 'QA Inventore Costrutto L3', cls: 'Inventor', level: 3, classKey: 'int', boosts: ['int', 'str', 'dex', 'con'], specialization: 'Construct Innovation',
        note: 'Danni dei compagni: costrutto dell\'Inventore con i suoi Colpi (Schianto e il secondo attacco), danno, critico e triplo nella finestra dell\'Inventore',
        check: c => {
            const construct = calculateConstructStats(c)!;
            expect(construct.attacks.map(a => `${a.name} ${a.damage} ${a.damageType}`)).toEqual(['Slam 1d8+3 bludgeoning', 'Blade 1d6+3 slashing']);
        },
    },
    {
        file: 'DCP2-druido-scorpione-L5', no: 491, name: 'QA Druido Scorpione L5', cls: 'Druid', level: 5, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        patch: c => chooseCompanionType(c, 'druid', 'scorpion'),
        note: 'Danni dei compagni: Druido dell\'ordine Animale con lo scorpione (pungiglione con 1d4 veleno), carta di classe nella linguetta Compagni e nella finestra del Druido',
        check: c => {
            const companion = resolveCompanion(c, 'druid')!;
            expect(companion.combat.attacks.map(a => `${a.name} ${a.attackBonus} ${a.damage}`)).toEqual(['Stinger 10 1d6+3 + 1d4 poison', 'Pincer 10 1d6+3']);
        },
    },
    // Spunte delle capacità dei compagni sul tiro (docs/report/fix-danni-compagni.md, seconda parte)
    {
        file: 'DCP3-ranger-tasso-selvaggio-L10', no: 492, name: 'QA Ranger Tasso Selvaggio L10', cls: 'Ranger', level: 10, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        feats: [{ feat: 'Animal Companion (Ranger)', level: 1 }, { feat: 'Mature Animal Companion (Ranger)', level: 6 }, { feat: 'Incredible Companion (Ranger)', level: 10 }],
        patch: c => chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'ranger', 'badger') }, 'ranger', 'savage'),
        note: 'Spunte dei compagni: tasso selvaggio con Furia del Tasso (fauci +4, artiglio +2), una spunta sola per il compagno, accesa finché la spegni',
        check: c => {
            const companion = resolveCompanion(c, 'ranger')!;
            expect(companion.stage).toBe('savage');
            expect(companion.combat.attacks.map(a => `${a.name} ${a.damage}`)).toEqual(['Jaws 2d8+8', 'Claw 2d6+8']);
            expect(companion.combat.attacks.map(a => petStrikeExtras({ abilities: companion.abilities, level: c.level }, a).ticks.map(t => `${t.id} ${t.flat}`)))
                .toEqual([['ac-badger-badger-rage 4'], ['ac-badger-badger-rage 2']]);
        },
    },
    {
        file: 'DCP4-evocatore-rabbia-L10', no: 493, name: 'QA Evocatore Rabbia L10', cls: 'Summoner', level: 10, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        patch: () => ({ pets: [{ ...createEidolon('Ira', 'anger-phantom', 10), id: 'qa-eidolon-ira' }] }) as Partial<Character>,
        note: 'Spunte dei compagni: eidolon fantasma della rabbia al 10° con Colpo Furioso (+2 dadi +2, un Colpo), linguetta Compagni',
        check: c => {
            const stats = calculateEidolonStats(c.pets[0] as never, c)!;
            const furious = stats.attacks.map(a => petStrikeExtras({ abilities: stats.abilities, notes: stats.notes, level: c.level }, a).ticks.find(t => t.id === 'eid-anger-phantom-furious-strike'));
            expect(furious[0]).toMatchObject({ flat: 2, spentBy: 'damage' });
            expect(furious[0]!.dice).toMatch(/^2d\d+$/);
        },
    },
    {
        file: 'DCP5-druido-cinghiale-gatto-L8', no: 494, name: 'QA Druido Cinghiale Gatto L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        feats: [{ feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Incredible Companion (Druid)', level: 8 }],
        patch: c => ({
            ...chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'boar') }, 'druid', 'nimble'),
            pets: [{ ...createAnimalCompanion('Micio', 'cat', 8), id: 'qa-gatto-micio' }],
        }),
        note: 'Spunte dei compagni: cinghiale agile con Carica del Cinghiale (+2 al tiro per colpire della zanna, un Colpo) nella carta di classe; gatto con Predatore da Imboscata (+1d4 precisione)',
        check: c => {
            const boar = resolveCompanion(c, 'druid')!;
            expect(boar.stage).toBe('nimble');
            expect(boar.combat.attacks.map(a => petStrikeExtras({ abilities: boar.abilities, level: c.level }, a).ticks.map(t => `${t.id} ${t.attackBonus}`)))
                .toEqual([['ac-boar-boar-charge 2']]);
            const cat = calculateCompanionStats(c.pets[0] as never, c)!;
            expect(cat.attacks.map(a => petStrikeExtras({ abilities: cat.abilities, level: c.level }, a).ticks.map(t => t.id))).toEqual(cat.attacks.map(() => ['ac-cat-precision']));
        },
    },
    {
        file: 'DCP6-druido-squalo-rinoceronte-L8', no: 495, name: 'QA Druido Squalo Rinoceronte L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        feats: [{ feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Incredible Companion (Druid)', level: 8 }],
        patch: c => ({
            ...chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'shark') }, 'druid', 'nimble'),
            pets: [{ ...createAnimalCompanion('Corno', 'rhinoceros', 8), id: 'qa-rino-corno' }, { ...createAnimalCompanion('Rollo', 'crocodile', 8), id: 'qa-cocco-rollo' }],
        }),
        note: 'Spunte dei compagni: squalo agile (Dilaniare 2d8, pulsante a parte), rinoceronte «Corno» (Carica del Rinoceronte +2d8), coccodrillo «Rollo» (Avvitamento Mortale +2 alle fauci)',
        check: c => {
            const shark = resolveCompanion(c, 'druid')!;
            expect(shark.stage).toBe('nimble');
            expect(petStrikeExtras({ abilities: shark.abilities, level: c.level }, shark.combat.attacks[0]).separate.map(s => `${s.id} ${s.dice}`)).toEqual(['ac-shark-shred 2d8']);
            const [rhino, croc] = c.pets.map(p => calculateCompanionStats(p as never, c)!);
            expect(petStrikeExtras({ abilities: rhino.abilities, level: c.level }, rhino.attacks[0]).ticks.map(t => `${t.id} ${t.dice}`)).toEqual(['ac-rhinoceros-charge 2d8']);
            expect(croc.attacks.map(a => petStrikeExtras({ abilities: croc.abilities, level: c.level }, a).ticks.map(t => `${t.id} ${t.attackBonus}`))).toEqual([['ac-crocodile-death-roll 2'], []]);
        },
    },
    {
        file: 'DCP7-evocatore-bestia-L10', no: 496, name: 'QA Evocatore Bestia L10', cls: 'Summoner', level: 10, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        feats: [{ feat: 'Nimble Form', level: 10 }],
        patch: () => ({ pets: [{ ...createEidolon('Zanna', 'beast', 10), id: 'qa-eidolon-zanna' }] }) as Partial<Character>,
        note: 'Spunte dei compagni: eidolon bestia «Zanna» con Carica della Bestia (+1 al tiro per colpire, un Colpo) e Nimble Form (-3/-6 con l\'attacco agile)',
        check: c => {
            const stats = calculateEidolonStats(c.pets[0] as never, c)!;
            const extras = stats.attacks.map(a => petStrikeExtras({ abilities: stats.abilities, notes: stats.notes, level: c.level }, a));
            expect(extras.map(e => e.ticks.map(t => `${t.id} ${t.attackBonus}`))).toEqual(stats.attacks.map(() => ['eid-beast-beasts-charge 1']));
            expect(extras.map(e => e.agileMap)).toEqual(stats.attacks.map(a => (a.traits?.includes('agile') ? [3, 6] : undefined)));
            expect(stats.attacks.some(a => a.traits?.includes('agile'))).toBe(true);
        },
    },
    {
        file: 'DCP8-evocatore-psicopompo-L5', no: 497, name: 'QA Evocatore Psicopompo L5', cls: 'Summoner', level: 5, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        patch: () => ({ pets: [{ ...createEidolon('Vesper', 'psychopomp', 5), id: 'qa-eidolon-vesper' }] }) as Partial<Character>,
        note: 'Spunte dei compagni: eidolon psicopompo «Vesper» con Tocco Spirituale (+1 vuoto contro un vivente o +1 vitale contro un non morto, alternative)',
        check: c => {
            const stats = calculateEidolonStats(c.pets[0] as never, c)!;
            expect(petStrikeExtras({ abilities: stats.abilities, level: c.level }, stats.attacks[0]).ticks.map(t => `${t.typed?.damageType} ${t.qualifier}`))
                .toEqual(['void pets.tick.vsLiving', 'vitality pets.tick.vsUndead']);
        },
    },
    {
        file: 'DCP9-evocatore-elementale-fuoco-L5', no: 498, name: 'QA Evocatore Elementale Fuoco L5', cls: 'Summoner', level: 5, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        patch: () => {
            const eidolon = createEidolon('Brace', 'elemental', 5);
            return { pets: [{ ...eidolon, id: 'qa-eidolon-brace', data: { ...eidolon.data, evolution: { element: 'fire' } } }] } as Partial<Character>;
        },
        note: 'Spunte dei compagni: eidolon elementale del fuoco «Brace»: +1 fuoco in ogni tiro dei danni (regola, senza spunta), e «+ 1 [fuoco]» nella riga di ogni attacco',
        check: c => {
            const stats = calculateEidolonStats(c.pets[0] as never, c)!;
            expect(stats.attacks.map(a => petStrikeExtras({ abilities: stats.abilities, level: c.level }, a).always.map(r => `${r.damageType} ${r.value}`))).toEqual([['fire 1'], ['fire 1']]);
        },
    },
    // Seguiti della revisione della #716 e funzioni mancanti 3-4 (docs/report/fix-danni-compagni.md, terza parte)
    {
        file: 'DCP10-ranger-precisione-lupo-L5', no: 933, name: 'QA Ranger Precisione Lupo L5', cls: 'Ranger', level: 5, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], specialization: 'Precision',
        feats: [{ feat: 'Animal Companion (Ranger)', level: 1 }],
        patch: c => chooseCompanionType(c, 'ranger', 'wolf'),
        note: 'Compagni contro la preda: Ranger con Precisione e il lupo, la riga «contro la preda (+1d8 precisione)» anche nella finestra del Ranger',
        check: c => {
            const wolf = resolveCompanion(c, 'ranger')!;
            expect(wolf.combat.attacks.map(a => `${a.name} ${a.attackBonus} ${a.damage}`)).toEqual(['Jaws 10 1d8+2']);
            expect(getPetPreyView(c, wolf.combat)?.precision?.first).toBe('1d8');
        },
    },
    {
        file: 'DCP11-druido-alberello-agile-L8', no: 934, name: 'QA Druido Alberello Agile L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Leaf Order',
        feats: [{ feat: 'Animal Companion', level: 2 }, { feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Incredible Companion (Druid)', level: 8 }],
        patch: c => chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'arboreal-sapling') }, 'druid', 'nimble'),
        note: 'Throw Rock: alberello arboreo agile, Colpo a distanza «Roccia» (da lancio) 2d6 + Forza con incremento 9 m, accanto al Ramo',
        check: c => {
            const sapling = resolveCompanion(c, 'druid')!;
            expect(sapling.stage).toBe('nimble');
            const str = sapling.combat.attributes.str;
            expect(sapling.combat.attacks.map(a => `${a.name} ${a.damage} ${a.traits?.filter(t => t !== 'magical').join(',')}`))
                .toEqual([`Branch 2d8+${str + 2} `, `Rock 2d6+${str} thrown,range-increment-30`]);
            expect(sapling.combat.attacks[1].nameIt).toBe('Roccia');
        },
    },
    {
        file: 'DCP12-inventore-lanciatore-L3', no: 935, name: 'QA Inventore Lanciatore L3', cls: 'Inventor', level: 3, classKey: 'int', boosts: ['int', 'str', 'dex', 'con'], specialization: 'Construct Innovation',
        patch: () => ({ inventorModifications: [{ name: 'Projectile Launcher', level: 1 }] }) as Partial<Character>,
        note: 'Lanciatore propulsivo del costrutto: 1d4 + metà della Forza (Forza +3: +1)',
        check: c => {
            expect(calculateConstructStats(c)!.attacks.map(a => `${a.name} ${a.damage}`)).toEqual(['Slam 1d8+3', 'Blade 1d6+3', 'Launcher 1d4+1']);
        },
    },
    {
        file: 'DCP13-evocatore-elementale-fuoco-distanza-L4', no: 936, name: 'QA Evocatore Fuoco a Distanza L4', cls: 'Summoner', level: 4, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        feats: [{ feat: 'Ranged Combatant', level: 2 }],
        patch: () => {
            const eidolon = createEidolon('Tizzone', 'elemental', 4);
            return { pets: [{ ...eidolon, id: 'qa-eidolon-tizzone', data: { ...eidolon.data, evolution: { element: 'fire', rangedDamageType: 'bludgeoning' } } }] } as Partial<Character>;
        },
        note: 'Elementale del fuoco con Ranged Combatant: il tratto fuoco e il +1 fuoco anche sull\'attacco a distanza (terzo attacco)',
        check: c => {
            const stats = calculateEidolonStats(c.pets[0] as never, c)!;
            expect(stats.attacks.map(a => a.traits?.includes('fire'))).toEqual([true, true, true]);
            expect(stats.attacks.map(a => petStrikeExtras({ abilities: stats.abilities, level: c.level }, a).always.map(r => `${r.damageType} ${r.value}`))).toEqual([['fire 1'], ['fire 1'], ['fire 1']]);
        },
    },
    {
        file: 'DCP14-ranger-fitta-lupo-L5', no: 937, name: 'QA Ranger Fitta Lupo L5', cls: 'Ranger', level: 5, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], specialization: 'Flurry',
        feats: [{ feat: 'Animal Companion (Ranger)', level: 1 }],
        patch: c => chooseCompanionType(c, 'ranger', 'wolf'),
        note: 'Compagni contro la preda: Ranger con la Fitta e il lupo, la riga dei tiri per colpire contro la preda anche nella finestra del Ranger',
        check: c => {
            const wolf = resolveCompanion(c, 'ranger')!;
            expect(getPetPreyView(c, wolf.combat)?.flurry).toBeTruthy();
        },
    },
    // Supporto e danni d'area dei compagni (docs/report/fix-supporto-compagni.md)
    {
        file: 'DCP15-druido-supporti-L8', no: 938, name: 'QA Druido Supporti L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        feats: [{ feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Incredible Companion (Druid)', level: 8 }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        patch: c => ({
            ...chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'boar') }, 'druid', 'nimble'),
            pets: [
                { ...createAnimalCompanion('Bruno', 'bear', 8), id: 'qa-orso-bruno' }, { ...createAnimalCompanion('Fulmine', 'horse', 8), id: 'qa-cavallo-fulmine' },
                { ...createAnimalCompanion('Zanna', 'wolf', 8), id: 'qa-lupo-zanna' }, { ...createAnimalCompanion('Fumo', 'riding-drake', 8), id: 'qa-draghetto-fumo' },
            ],
        }),
        note: 'Supporto dei compagni sulle carte delle armi (cinghiale di classe, orso «Bruno», cavallo «Fulmine», lupo «Zanna», draghetto «Fumo») e Soffio di Fuoco del draghetto agile',
        check: c => {
            expect(getSupportCompanions(c).map(s => s.label.it)).toEqual([
                'Zanne Squarcianti (Cinghiale)', 'Squarcio (Bruno)', 'Carica (Fulmine)', 'Tendini Lacerati (Zanna)', 'Sbuffo Infuocato (Fumo)',
            ]);
            const on = getSupportCompanions(c).reduce((acc, s) => setCompanionSupport(acc, s.petId, true), c);
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            const mods = getWeaponOptionalModifiers(on, sword, undefined, undefined, 'qa').filter(m => m.id.includes('support:'));
            expect(mods.map(m => m.persistentRoll ? `${m.persistentRoll.base} ${m.persistentRoll.damageType}` : `+${m.bonus} ${m.bonusType}`))
                .toEqual(['2d6 bleed', '2d8 slashing', '+2 circumstance', '2d4 fire']);
            const drake = c.pets.find(p => p.id === 'qa-draghetto-fumo')!;
            expect(getPetAreaDamage(c, drake, calculateCompanionStats(drake as never, c)!).map(a => `${a.formula} ${a.damageType} CD ${a.dc}`)).toEqual(['4d6 fire CD 24']);
        },
    },
    {
        file: 'DCP16-evocatore-drago-L17', no: 939, name: 'QA Evocatore Drago L17', cls: 'Summoner', level: 17, classKey: 'cha', boosts: ['cha', 'str', 'con', 'dex'],
        patch: () => ({ pets: [{ ...createEidolon('Vampa', 'dragon', 17), id: 'qa-eidolon-vampa' }] }) as Partial<Character>,
        note: 'Danni ad area: eidolon drago «Vampa» con Soffio del Drago (tipo e area a scelta) e Soffio Potenziato',
        check: c => {
            const breath = getPetAreaDamage(c, c.pets[0], calculateEidolonStats(c.pets[0] as never, c)!);
            expect(breath.map(a => `${a.formula} ${a.damageType} CD ${a.dc} ${a.detail.it}`)).toEqual(['9d6 fire CD 38 cono di 9 m; non si può riusare per 1d4 round']);
        },
    },
    {
        file: 'DCP17-druido-draghetto-classe-L8', no: 942, name: 'QA Druido Draghetto L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        feats: [{ feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Incredible Companion (Druid)', level: 8 }],
        patch: c => chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'riding-drake') }, 'druid', 'nimble'),
        note: 'Soffio di Fuoco del draghetto di classe, nella linguetta Compagni e nella finestra del Druido',
        check: c => {
            const drake = resolveCompanion(c, 'druid')!;
            expect(drake.combat.stage).toBe('nimble');
            expect(getSupportCompanions(c).map(s => s.label.it)).toEqual(['Sbuffo Infuocato (Draghetto da Sella)']);
            const card = classCompanionPets(c)[0];
            expect(getPetAreaDamage(c, card, calculateCompanionStats(card as never, c)!).map(a => `${a.name.it} ${a.formula} CD ${a.dc}`)).toEqual(['Soffio di Fuoco 4d6 CD 24']);
        },
    },
    {
        file: 'DCP18-druido-unicorno-rinoceronte-L10', no: 943, name: 'QA Druido Unicorno Rinoceronte L10', cls: 'Druid', level: 10, classKey: 'wis', boosts: ['wis', 'str', 'dex', 'con'], specialization: 'Animal Order',
        feats: [{ feat: 'Mature Animal Companion (Druid)', level: 4 }, { feat: 'Beastmaster Dedication', level: 6 }, { feat: 'Incredible Companion (Druid)', level: 8 }, { feat: 'Ferocious Charge', level: 10 }],
        patch: c => ({
            ...chooseIncredibleAdvancement({ ...c, ...chooseCompanionType(c, 'druid', 'boar') }, 'druid', 'nimble'),
            pets: ['unicorn:Luce', 'rhinoceros:Corno'].map(entry => {
                const [type, name] = entry.split(':');
                const pet = createAnimalCompanion(name, type, 10);
                return { ...pet, id: `qa-${type}`, data: { ...pet.data, stage: 'nimble' } } as typeof pet;
            }),
        }),
        note: 'Nobiltà Rinvigorente (unicorno «Luce»), Carica Feroce (spunta sul Corno di «Luce» e «Corno»), supporto del cinghiale di classe',
        check: c => {
            const [unicorn, rhino] = c.pets.map(p => calculateCompanionStats(p as never, c)!);
            expect(unicorn.abilities.map(a => a.id)).toContain('ac-unicorn-invigorating-nobility');
            expect(rhino.attacks.map(a => petStrikeExtras({ abilities: rhino.abilities, level: c.level }, a).ticks.map(t => `${t.id} ${t.dice}`)))
                .toContainEqual(['ac-rhinoceros-charge 2d8', 'ac-ferocious-charge 1d8']);
        },
    },
];
