/** Fixture QA per le ricette dell'ondata 3, area S4 (V02: VA, VB, VC). Numeri `no` da 550 a 599. */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaFeatIs } from './qaFixtureBuilder';
import type { Character } from '../../types/character';
import { getEquippedStrikeItems, getStrikeLine } from '../strikeData';
import { getWeapons } from '../../data/pf2e-loader';
import { movedToSection } from '../inventoryData';
import { recalculateCharacter } from '../characterRecalculator';
import { setSituationToggle } from '../situationalToggles';
import { getAC } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { listArmorItemProficiencies } from '../armorItemProficiency';
import { getArmor, getFeats, getSpells } from '../../data/pf2e-loader';
import { spellHasAttackRoll } from '../spellModifications';
import { equipAndInvestArmor } from '../../components/desktop/InvestToggleLogic';
import { skills as skillsData } from '../../data';
import { activateEffect } from '../effectActivation';
import { defaultEffectRank } from '../effectInstances';
import { spendEffects } from '../spentEffects';
import { listOptionalRollModifiers, type OptionalRollModifier } from '../situationalEffects';
import { optionalModifierValueText } from '../optionalModifierLabel';
import { localizeSourceName } from '../sourceNameLabel';
import { signedModifierValue } from '../speedLabel';
import { formatSelectors } from '../selectorLabel';
import { calculateSavingThrow } from '../pf2e-math';
import { calculateSkills, getPerceptionMod } from '../sheetStats';
import { getEffectiveArmorPenalties } from '../inventorArmor';
import { getArmorPenalties } from '../armorPenalties';
import { getBulkStatus } from '../encumbrance';
import { itemKey } from '../equipmentInstance';
import { getWeaponOptionalModifiers, generalPanelModifiers } from '../weaponOptionalModifiers';
import { effectNameIt } from '../../data/effectLibrary';
import { qaSpellId } from './qaFixtureBuilder';
import { collectSituationalEffects, groupsForPanel } from '../situationalEffects';
import { isWeaponInnovation } from '../inventorWeapon';
import { parseGrantedItems } from '../featChoices';
import { applyFeatSelection } from '../featSelection';
import { getCountedAncestrySlugs } from '../originGrants';
import { getFeatPlanChoices } from '../featPlanChoices';
import { planLabels } from '../../audit/backgroundHeritageLib';
import { getSpellcastingStats } from '../spellStats';
import { filterOptionalModifiers, stackOptionalBonus } from '../optionalRollStore';
import { buildSaveRollDegree, saveRollOutcome } from '../saveRollDegree';
import { degreeName } from '../degreeOfSuccess';
import { effectsSpentBy } from '../spentEffects';
import { getEffectById } from '../../data/effectLibrary';
import { effectChoiceOptions, effectChoiceTitle } from '../effectChoiceLabels';
import { checkPrerequisites } from '../prereqValidator';
import { localizeUnmetPrerequisites } from '../spellText';
import { it as italian } from '../../i18n/it';
import { doubleVsText, localizeDefenseType } from '../defenseTypeLabel';
import { createActiveEffect } from '../effectInstances';
import { describeActiveEffect, previewEffect } from '../effectDescribe';
import { getEffectByName } from '../../data/effectLibrary';
import { buildPrintPage1 } from '../printSheet';
import { layoutPage1 } from '../printLayout';

/** La riga del Colpo `name` come la scrive il pannello Armi: tiro per colpire base, le tre colonne (con la penalita' di attacchi multipli) e il danno */
const strikeLine = (c: Character, name: string, language: 'en' | 'it' = 'en') => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === name);
    if (!item) return undefined;
    const line = getStrikeLine(c, item, { language, t: (k: string) => k });
    return { base: line.baseAttackBonus, columns: line.attackWithMAP, damage: line.damageText };
};
const entry = (c: Character, name: string) => c.equipment.find(i => i.name === name)!;
/** Lo stesso passo della UI: Equipaggiamento > Torcia > Posizione > Indossato (GearPanel.moveItem -> movedToSection), poi il ricalcolo della scheda */
const withTorchWorn = (c: Character): Character => {
    const torch = entry(c, 'Torch');
    return recalculateCharacter({ ...c, equipment: c.equipment.map(i => (i === torch ? movedToSection(i, 'worn') : i)) });
};

/** Trucchetto conosciuto (la tab Incantesimi lo elenca da `spellcasting.knownSpells`, gruppo rango 0), aggiunto a quelli gia' concessi dalla classe */
const withKnownCantrip = (c: Character, name: string): Partial<Character> =>
    ({ spellcasting: { ...c.spellcasting!, knownSpells: [...new Set([...(c.spellcasting?.knownSpells ?? []), qaSpellId(name)])] } });
const conditionPenalties = (c: Character) => calculateConditionPenalties(getEffectiveConditions(c));
/** La CA che mostra la scheda (SurvivalHeader: `getAC`, stessa funzione della CA pubblicata al GM) */
const sheetAC = (c: Character) => getAC(c, conditionPenalties(c));
const armorRow = (c: Character, language: 'en' | 'it') => listArmorItemProficiencies(c).map(({ armor, proficiency }) => `${language === 'it' ? armor.nameIt : armor.name}: ${proficiency}`);
const armorByName = (name: string) => getArmor().find(a => a.name === name)!;
/** «Equipaggiamento» > l'armatura > «Scambia»: GearPanel.handleSwapWithDefense chiama equipAndInvestArmor (l'armatura tolta resta in inventario) */
const swapArmor = (x: Character, name: string): Character => recalculateCharacter(equipAndInvestArmor(x, armorByName(name), itemKey(x.equipment.find(i => i.name === name)!)).character);
const tIt = (key: string) => italian[key] ?? key;
/** Il testo di una riga di resistenza nel pannello Difesa (DefensePanel: tipo, valore, «(eccetto …)», «(doppia contro …: N)») in italiano */
const resistanceRowText = (r: { type: string; value: number; exceptions?: string[]; doubleVs?: string[] }) => [
    localizeDefenseType(r.type, tIt, 'it'), String(r.value),
    r.exceptions?.length ? `(${tIt('defense.except')} ${r.exceptions.map(e => localizeDefenseType(e, tIt, 'it')).join(', ')})` : '',
    doubleVsText({ value: r.value, doubleVs: r.doubleVs }, tIt, 'it'),
].filter(Boolean).join(' ');

export const QA_SPECS_O3S4: QaSpec[] = [
    {
        file: 'O3S4-guerriero-torcia-randello-L5', no: 550, name: 'QA3 Torcia e Randello L5', cls: 'Fighter', level: 5,
        note: 'VC1: la Torcia in uso ha un Colpo improvvisato (1d4 contundente, -2 oggetto) da confrontare col Randello della stessa scheda; accesa fa +1 fuoco',
        items: [{ name: 'Club', kind: 'weapon', hands: 1 }, { name: 'Torch', kind: 'gear' }],
        check: c => {
            // Partenza: il Randello e' impugnato, la Torcia e' in «Pronto» (non indossata): nessun Colpo della Torcia
            expect(entry(c, 'Torch').worn).toBeFalsy();
            expect(entry(c, 'Club').wielded).toEqual({ hands: 1 });
            expect(strikeLine(c, 'Torch')).toBeUndefined();
            // NUMERI dalla regola (Player Core, Armi e Competenza): Guerriero 5 = esperto nelle armi semplici (+4) + livello 5 + For +4 (For 19) = +13;
            // il Randello (arma semplice, nessun tratto agile) fa +13/+8/+3 (penalita' degli attacchi multipli 0/-5/-10) e 1d6 + For 4.
            // Un'arma improvvisata e' semplice e ha -2 oggetto al tiro per colpire (Player Core p. 275, «Improvised Weapons»): la Torcia fa +11/+6/+1 e 1d4 + For 4.
            expect(c.abilityScores.str).toBe(19);
            const club = strikeLine(c, 'Club')!;
            expect(club).toEqual({ base: 13, columns: '+13/+8/+3', damage: '1d6+4 bludgeoning' });
            // Dopo «Posizione: Indossato» (la stessa funzione della UI): il Colpo della Torcia compare
            const worn = withTorchWorn(c);
            const torch = strikeLine(worn, 'Torch')!;
            expect(torch, 'la Torcia indossata ha un Colpo').toBeDefined();
            expect(torch).toEqual({ base: 11, columns: '+11/+6/+1', damage: '1d4+4 bludgeoning' });
            expect(club.base - torch.base, 'Torcia = Randello - 2 su tutte le tre colonne').toBe(2);
            // la casella «Torcia accesa» del pannello Effetti situazionali: c'e' solo con la Torcia indossata, spenta
            expect(panelToggles(c).map(g => g.toggle)).not.toContain('lit-torch');
            expect(panelToggles(worn).filter(g => g.toggle === 'lit-torch')).toEqual([expect.objectContaining({ toggle: 'lit-torch', on: false })]);
            // il Randello non cambia
            expect(strikeLine(worn, 'Club')).toEqual(club);
            // Accesa («Torcia accesa» nel pannello Effetti situazionali): il tiro per colpire non cambia, il danno aggiunge +1 fuoco (descrizione: «1d4 bludgeoning damage plus 1 fire damage»)
            const lit = recalculateCharacter(setSituationToggle(worn, 'lit-torch', true));
            expect(strikeLine(lit, 'Torch')).toEqual({ base: 11, columns: '+11/+6/+1', damage: '1d4+4 bludgeoning +1 fire' });
            expect(strikeLine(lit, 'Torch', 'it')).toEqual({ base: 11, columns: '+11/+6/+1', damage: '1d4+4 contundente +1 fuoco' });
            expect(strikeLine(worn, 'Torch', 'it')!.damage).toBe('1d4+4 contundente');
            expect(strikeLine(lit, 'Club')).toEqual(club);
        },
    },
    {
        file: 'O3S4-mago-armigero-L4', no: 551, name: 'QA3 Mago Armigero L4', cls: 'Wizard', level: 4, classKey: 'int', boosts: ['dex', 'str', 'con', 'wis'],
        note: "VA1: Protezione dell'Armigero (Armiger's Protection) con la scelta «corazza»: Mago addestrato solo nel Corsaletto dei Cavalieri Infernali indossata (CA +livello +2)",
        feats: [
            { feat: 'Hellknight Dedication', level: 2 },
            { feat: "Armiger's Protection", level: 4, choices: ['hellknight-breastplate'], choiceMap: { hellknightDedication: 'hellknight-breastplate' } },
        ],
        items: [{ name: 'Hellknight Breastplate', kind: 'armor', equip: true }, { name: 'Breastplate', kind: 'armor' }],
        effective: ['Hellknight Dedication', "Armiger's Protection"],
        check: c => {
            // La categoria «media» NON e' addestrata (il Mago e' addestrato solo senza armatura): la competenza e' di QUELLA armatura, non della categoria
            expect(c.armorProficiencies.find(p => p.category === 'medium')?.proficiency ?? 'untrained').toBe('untrained');
            expect(c.armorProficiencies.find(p => p.category === 'unarmored')?.proficiency).toBe('trained');
            // il talento da' l'addestramento nell'armatura leggera (categoria) e nella corazza dei Cavalieri Infernali (solo quella)
            expect(c.armorProficiencies.find(p => p.category === 'light')?.proficiency).toBe('trained');
            expect(c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency ?? 'untrained').toBe('untrained');
            expect(armorRow(c, 'it')).toEqual(['Corsaletto dei Cavalieri Infernali: trained']);
            expect(armorRow(c, 'en')).toEqual(['Hellknight Breastplate: trained']);
            const plate = armorByName('Hellknight Breastplate');
            expect(c.equippedArmor).toBe(plate.id);
            expect(c.armorClass.proficiency).toBe('trained');
            // CA = 10 + Des (entro il limite dell'armatura, +1) + bonus dell'armatura (+4) + competenza (livello 4 + addestrato 2 = 6)
            const dex = Math.floor((c.abilityScores.dex - 10) / 2);
            const expected = 10 + Math.min(dex, plate.dexCap) + plate.acBonus + 6;
            expect(sheetAC(c), 'CA con il Corsaletto dei Cavalieri Infernali indossata').toBe(expected);
            // Prima del fix la competenza era «non addestrato» (nessun livello): la CA era la stessa meno 6. Il livello 3 ignora il talento (di livello 4): stesso valore di «prima»
            const at3 = recalculateCharacter({ ...c, level: 3 });
            expect(at3.armorClass.proficiency).toBe('untrained');
            expect(sheetAC(at3)).toBe(expected - 6);
            expect(armorRow(at3, 'it')).toEqual([]);
            expect(recalculateCharacter({ ...at3, level: 4 })).toMatchObject({ armorClass: { proficiency: 'trained' } });
            // La corazza comune (Breastplate, stessa categoria media) resta non addestrata: la riga della tabella e' solo per l'armatura nominata dal talento
            const plain = armorByName('Breastplate');
            const withPlain = swapArmor(c, 'Breastplate'); // «Equipaggiamento» > «Corsaletto» > «Scambia» (GearPanel.handleSwapWithDefense = equipAndInvestArmor)
            expect(withPlain.armorClass.proficiency).toBe('untrained');
            // ... e di nuovo «Corsaletto dei Cavalieri Infernali» > «Scambia»: l'armatura tolta resta in inventario e torna a 21
            expect(withPlain.equipment.map(i => i.name).sort()).toEqual(['Breastplate', 'Hellknight Breastplate']);
            expect(sheetAC(swapArmor(withPlain, 'Hellknight Breastplate'))).toBe(expected);
            expect(sheetAC(withPlain), 'CA con il Corsaletto comune (senza addestramento): 10 + Des (limite) + bonus + 0').toBe(10 + Math.min(dex, plain.dexCap) + plain.acBonus);
            // Stampa (pagina 1, «Armature:»): la categoria senza armatura e poi la riga dell'armatura nominata, nessuna voce nascosta
            expect(buildPrintPage1(c, 'it').armorProficiencies.map(p => `${p.category} (${p.rank})`)).toEqual(['Senza armatura (trained)', 'Leggera (trained)', 'Corsaletto dei Cavalieri Infernali (trained)']);
            expect(layoutPage1(buildPrintPage1(c, 'it')).armors.hidden).toBe(0);
            // numeri fissi della ricetta
            expect([dex, plate.acBonus, plate.dexCap, plain.acBonus, plain.dexCap]).toEqual([3, 4, 1, 4, 1]);
            expect([sheetAC(c), sheetAC(at3), sheetAC(withPlain)]).toEqual([21, 15, 15]);
        },
    },
    {
        file: 'O3S4-ranger-piastre-L4', no: 552, name: 'QA3 Ranger Piastre L4', cls: 'Ranger', level: 4, classKey: 'dex', boosts: ['str', 'dex', 'con', 'wis'],
        note: "VA2/VA3: Protezione dell'Armigero con la scelta «piastre» (Ranger addestrato in leggera e media): mezza armatura e armatura completa dei Cavalieri Infernali, una di scorta (Ingombrato: 8 su 7); stampa",
        feats: [
            { feat: 'Hellknight Dedication', level: 2 },
            { feat: "Armiger's Protection", level: 4, choices: ['hellknight-plates'], choiceMap: { hellknightDedication: 'hellknight-plates' } },
        ],
        items: [{ name: 'Hellknight Plate', kind: 'armor', equip: true }, { name: 'Hellknight Half Plate', kind: 'armor' }],
        effective: ['Hellknight Dedication', "Armiger's Protection"],
        // L'armatura di scorta pesa 1 in piu' di quella indossata (Player Core, «Armor Statistics», Bulk): 4 + (3+1) = 8 contro un limite di 5 + For 2 = 7
        encumbered: true,
        check: c => {
            expect(c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency ?? 'untrained').toBe('untrained');
            expect(c.armorProficiencies.find(p => p.category === 'medium')?.proficiency).toBe('trained');
            expect(armorRow(c, 'it').sort()).toEqual(['Armatura Completa dei Cavalieri Infernali: trained', 'Mezza Armatura dei Cavalieri Infernali: trained']);
            expect(c.armorClass.proficiency).toBe('trained');
            const plate = armorByName('Hellknight Plate');
            const dex = Math.floor((c.abilityScores.dex - 10) / 2);
            // Ingombrato = Maldestro 1: -1 di stato alla CA, anche col limite di Des dell'armatura (la penalita' colpisce la CA, non la Des usata)
            expect(getBulkStatus(c)).toMatchObject({ currentBulk: 8, encumberedBulk: 7, isEncumbered: true });
            expect(conditionPenalties(c).dexBased).toBe(-1);
            expect(c.speed.land).toBe(5); // 25 ft, -10 dell'armatura (For sotto il requisito), -10 Ingombrato
            const expected = 10 + Math.min(dex, plate.dexCap) + plate.acBonus + 6 - 1;
            expect(sheetAC(c)).toBe(expected);
            // Livello 3: il talento (livello 4) e' ignorato, l'armatura e' non addestrata: stessa CA meno 6; le righe delle armature spariscono
            const at3 = recalculateCharacter({ ...c, level: 3 });
            expect(sheetAC(at3)).toBe(expected - 6);
            expect(armorRow(at3, 'it')).toEqual([]);
            // Mezza armatura indossata (Scambia dall'Equipaggiamento): stesso rango addestrato, bonus +5 e Des massima +1
            const half = armorByName('Hellknight Half Plate');
            const wearHalf = swapArmor(c, 'Hellknight Half Plate'); // «Equipaggiamento» > «Mezza Armatura dei Cavalieri Infernali» > «Scambia»
            expect(wearHalf.armorClass).toMatchObject({ proficiency: 'trained', acBonus: 5, dexCap: 1 });
            expect(sheetAC(swapArmor(wearHalf, 'Hellknight Plate'))).toBe(expected);
            // Dopo «Scambia» e' di scorta la Completa: 3 + (4+1) = 8, ancora Ingombrato
            expect(getBulkStatus(wearHalf)).toMatchObject({ currentBulk: 8, encumberedBulk: 7, isEncumbered: true });
            expect(sheetAC(wearHalf)).toBe(10 + Math.min(dex, half.dexCap) + half.acBonus + 6 - 1);
            // Stampa in italiano: il riquadro «Armature» e' piccolo; la riga dell'armatura indossata (Completa) sta tra quelle mostrate, le altre finiscono in «+N altri»
            const print = buildPrintPage1(c, 'it').armorProficiencies.map(p => `${p.category} (${p.rank})`);
            expect(print).toEqual(['Leggera (trained)', 'Media (trained)', 'Senza armatura (trained)', 'Armatura Completa dei Cavalieri Infernali (trained)', 'Mezza Armatura dei Cavalieri Infernali (trained)']);
            const layout = layoutPage1(buildPrintPage1(c, 'it')).armors;
            expect(layout.items.map(p => p.category)).toEqual(['Leggera', 'Media', 'Senza armatura', 'Armatura Completa dei Cavalieri Infernali']);
            expect(layout.hidden).toBe(1);
            // numeri fissi della ricetta: Des +4, Armatura Completa dei Cavalieri Infernali bonus +6 e Des massima 0, Mezza Armatura bonus +5 e Des massima +1
            expect([dex, plate.acBonus, plate.dexCap, half.acBonus, half.dexCap]).toEqual([4, 6, 0, 5, 1]);
            expect([sheetAC(c), sheetAC(at3), sheetAC(wearHalf)]).toEqual([21, 15, 21]);
        },
    },
];
QA_SPECS_O3S4.push({
    // Gnomo e non Umano: Resistenza Spettrale toglie ai PF massimi il livello del personaggio («Your maximum HP is reduced by your level»), e il test generale
    // «PF massimi = PF di stirpe + (PF di classe + Cos) x livello» si applica solo alle stirpi della sua tabella (Gnomo non c'e'): il valore e' controllato qui sotto
    file: 'O3S4-guerriero-spettrale-L10', no: 553, name: 'QA3 Guerriero Spettrale L10', cls: 'Fighter', level: 10, ancestry: 'Gnome',
    note: 'VA4: Resistenza Spettrale (Ghostly Resistance, Dedizione dello Spettro): resistenza a tutti i danni 2, doppia (4) contro non magico, dal 10° livello',
    feats: [{ feat: 'Ghost Dedication', level: 2 }, { feat: 'Ghostly Resistance', level: 4 }],
    effective: ['Ghost Dedication', 'Ghostly Resistance'],
    check: c => {
        const rows = (x: Character) => x.resistances.map(resistanceRowText);
        // livello 10 (la fixture): 2, doppia contro il non magico = 4; eccezioni del testo: forza, vitalita', tocco fantasma (ghost touch)
        expect(rows(c)).toEqual(['Tutti i danni 2 (eccetto Forza, Vitalità, Tocco Fantasma) (doppia contro non magico: 4)']);
        expect(c.resistances[0]).toMatchObject({ type: 'all-damage', value: 2, doubleVs: ['non-magical'] });
        // sotto il 10°: 1, doppia 2
        expect(rows(recalculateCharacter({ ...c, level: 9 }))).toEqual(['Tutti i danni 1 (eccetto Forza, Vitalità, Tocco Fantasma) (doppia contro non magico: 2)']);
        // PF massimi ridotti del livello (testo del talento): lo stesso scheda a livello 10 senza il talento ha 10 PF in piu'
        const without = recalculateCharacter({ ...c, feats: c.feats.filter(f => !qaFeatIs(f, 'Ghostly Resistance')) });
        expect(without.hitPoints.max - c.hitPoints.max).toBe(10);
        // Stampa (pagina 1, «Resistenze»): la nota del raddoppio c'e'; le eccezioni sono scritte con gli slug inglesi (difetto noto, V02-a «Visti, non corretti»)
        expect(buildPrintPage1(c, 'it').defenses.resistances).toEqual(['Tutti i danni 2 (force, vitality, ghost-touch) (doppia contro non magico: 4)']);
        expect(buildPrintPage1(c, 'en').defenses.resistances.join('|')).toContain('(double against non-magical: 4)');
        // PF: Gnomo 8 + (PF Guerriero 10 + Cos) x 10 livelli - 10 (livello) (tabelle del manuale)
        const con = Math.floor((c.abilityScores.con - 10) / 2);
        expect(c.hitPoints.max).toBe(8 + (10 + con) * 10 - 10);
        // dal 16°: due righe, 3 contro i danni magici e 5 contro i non magici (nessun «doppia contro»)
        expect(rows(recalculateCharacter({ ...c, level: 16 }))).toEqual([
            'Tutti i danni magici 3 (eccetto Forza, Vitalità, Tocco Fantasma)', 'Tutti i danni non magici 5 (eccetto Forza, Vitalità, Tocco Fantasma)']);
        expect(rows(recalculateCharacter({ ...c, level: 11 }))).toEqual(rows(c));
    },
});
QA_SPECS_O3S4.push({
    file: 'O3S4-oracolo-forma-ancestrale-L12', no: 554, name: 'QA3 Oracolo Forma Ancestrale L12', cls: 'Oracle', level: 12, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Ancestors',
    note: 'VA5/VC3: Oracolo del mistero Antenati con Rivelazione Superiore (Greater Revelation): lancia Forma Ancestrale; l\'effetto acceso dalla libreria da resistenza 10 a tutti i danni (eccetto forza, spirito, tocco fantasma), doppia contro non magico e precisione',
    feats: [{ feat: 'Greater Revelation', level: 12 }],
    // `oracleCurse.lastReset` e' l'ora della creazione (`new Date()` in oracleCurse.ts): fissata, o il file non e' ripetibile
    patch: c => ({ oracleCurse: { ...(c.oracleCurse ?? { curseboundValue: 0, maxCurseboundValue: 3 }), lastReset: '2026-11-19T12:00:00.000Z' } }),
    effective: ['Greater Revelation'],
    check: c => {
        // Partenza: nessun effetto acceso, nessuna resistenza; Forma Ancestrale e' fra gli incantesimi di focalizzazione (rivelazione maggiore del mistero Antenati)
        expect(c.activeEffects ?? []).toEqual([]);
        expect(c.spellcasting?.focusSpells).toContain(qaSpellId('Ancestral Form'));
        expect(c.resistances.filter(r => r.type === 'all-damage')).toEqual([]);
        // Dopo «+Bonus» > Effetti > Forma Ancestrale (rango 6) > Attiva (la stessa funzione di DesktopCharacterLayout.handleAddEffect: createActiveEffect + ricalcolo)
        const def = getEffectByName('Ancestral Form')!;
        expect(def.rankable).toBe(true);
        const on = recalculateCharacter({ ...c, activeEffects: [...(c.activeEffects ?? []), createActiveEffect(def, 'qa-ancestral-form', { rank: 6 })] });
        const rows = on.resistances.map(resistanceRowText);
        const preview = previewEffect(c, createActiveEffect(def, 'qa-ancestral-form', { rank: 6 }), tIt, 'it');
        const active = describeActiveEffect(on, on.activeEffects![0], tIt, 'it');
        // Player Core 2 p. 258: resistenza 10 a tutti i danni (eccetto forza, spirito e Colpi con la runa tocco fantasma), doppia contro non magico e precisione; +5 ogni due ranghi
        expect(def.level).toBe(6);
        expect(rows).toEqual(['Tutti i danni 10 (eccetto Forza, Tocco Fantasma, Spirituale) (doppia contro non magico, precisione: 20)']);
        expect(on.resistances[0]).toMatchObject({ type: 'all-damage', value: 10, doubleVs: ['non-magical', 'precision'], exceptions: ['force', 'ghost-touch', 'spirit'] });
        expect(on.resistances[0].source?.nameIt).toBe('Forma Ancestrale');
        // «Cosa fa» nel selettore e riga dell'effetto attivo (il raddoppio sta solo nella riga della Difesa)
        expect(preview).toEqual(['Volo 7,5 m', 'Resistenza: Tutti i danni 10 (eccetto Forza, Tocco Fantasma, Spirituale)']);
        expect(active).toEqual(preview);
        // il testo originale dell'effetto (in inglese) dice «except force, spirit, and damage from Strikes with the ghost touch property rune»
        expect(def.description).toContain('(except force, spirit, and damage from Strikes with the ghost touch property rune)');
        // rango 8: +5 (15, doppia 30)
        expect(recalculateCharacter({ ...c, activeEffects: [createActiveEffect(def, 'qa-rank8', { rank: 8 })] }).resistances.map(resistanceRowText))
            .toEqual(['Tutti i danni 15 (eccetto Forza, Tocco Fantasma, Spirituale) (doppia contro non magico, precisione: 30)']);
    },
});
const prereqOf = (c: Character, featName: string) => {
    const feat = getFeats().find(f => f.name === featName)!;
    const r = checkPrerequisites(feat, c);
    return { met: r.met, unmet: r.unmet ?? [] };
};
/** Il testo «Manca: …» della riga del catalogo talenti in italiano (FeatBrowser: `feats.prereqMissingShort` + `localizeUnmetPrerequisites`) */
const missingText = (unmet: string[]) => tIt('feats.prereqMissingShort').replace('{list}', localizeUnmetPrerequisites(unmet, 'it'));
QA_SPECS_O3S4.push({
    file: 'O3S4-guerriero-favore-L6', no: 555, name: 'QA3 Guerriero Favore L6', cls: 'Fighter', level: 6,
    note: 'VA6: Guerriero con la Dedizione del Cavaliere Infernale e lo slot di classe del 6° vuoto: il Favore dei Cavalieri Infernali (Hellknight Preferment) non ha prerequisiti mancanti',
    feats: [{ feat: 'Hellknight Dedication', level: 2 }],
    effective: ['Hellknight Dedication'],
    check: c => {
        // Guerriero (addestrato nell'armatura pesante): «trained in Hellknight plate» e' soddisfatto dal grado della categoria pesante
        expect(c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency).toBe('trained');
        expect(prereqOf(c, 'Hellknight Preferment')).toEqual({ met: true, unmet: [] });
        // Favore del Signifer: la corazza (addestrato nella media) non manca; resta il privilegio da incantatore, che un Guerriero non ha
        expect(prereqOf(c, 'Hellknight Signifer Preferment').unmet).toEqual(['you have a spellcasting class feature']);
        // voce d'elenco dopo «Manca:»: minuscola e senza punto (QA ondata 3 giro 3, Q21b)
        expect(missingText(prereqOf(c, 'Hellknight Signifer Preferment').unmet)).toBe('Manca: hai un privilegio di classe da incantatore');
        // Slot di classe del 6° vuoto (la scelta si fa dalla UI); Dedizione al 2°
        expect(c.feats.filter(f => f.level === 6 && f.slotType === 'class')).toEqual([]);
        // Mobilita' del Cavaliere Infernale (livello 8, esperto nelle armature pesanti): non e' del 6°, qui solo come riferimento di un prerequisito mancante
        expect(prereqOf(c, 'Hellknight Mobility').unmet).toEqual(['expert in Hellknight half plate or Hellknight plate']);
    },
});
QA_SPECS_O3S4.push({
    file: 'O3S4-mago-favore-L6', no: 556, name: 'QA3 Mago Favore L6', cls: 'Wizard', level: 6, classKey: 'int', boosts: ['dex', 'str', 'con', 'wis'],
    note: "VA6: Mago con la Dedizione del Cavaliere Infernale e Protezione dell'Armiger (corazza), slot di classe del 6° vuoto: il Favore del Signifer ha i prerequisiti, il Favore dei Cavalieri Infernali (armatura completa) no",
    feats: [
        { feat: 'Hellknight Dedication', level: 2 },
        { feat: "Armiger's Protection", level: 4, choices: ['hellknight-breastplate'], choiceMap: { hellknightDedication: 'hellknight-breastplate' } },
    ],
    items: [{ name: 'Hellknight Breastplate', kind: 'armor', equip: true }],
    effective: ['Hellknight Dedication', "Armiger's Protection"],
    check: c => {
        // Il Mago e' addestrato solo nel Corsaletto dei Cavalieri Infernali (per il talento), non nell'armatura completa: il Favore dei Cavalieri Infernali manca
        expect(c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency ?? 'untrained').toBe('untrained');
        expect(prereqOf(c, 'Hellknight Preferment')).toEqual({ met: false, unmet: ['trained in Hellknight plate'] });
        expect(missingText(prereqOf(c, 'Hellknight Preferment').unmet)).toBe('Manca: addestrato in Armatura Completa dei Cavalieri Infernali');
        // DIFETTO SOSPETTO (non asserito: sarebbe codificare il difetto): un Mago HA il privilegio da incantatore, ma `prereqValidator` (CLASS_FEATURE_PREREQS_MAP, riga ~721)
        // confronta `character.classId` (l'id Foundry) con i NOMI delle classi: «you have a spellcasting class feature» resta tra i mancanti del Favore del Signifer anche per un Mago
        // (oggi: ['you have a spellcasting class feature'])
        // Favore del Signifer: «trained in Hellknight breastplate» e' soddisfatto dal talento (prima del fix non lo era per nessuno): non e' piu' tra i mancanti
        expect(prereqOf(c, 'Hellknight Signifer Preferment').unmet).not.toContain('trained in Hellknight breastplate');
        expect(c.feats.filter(f => f.level === 6 && f.slotType === 'class')).toEqual([]);
    },
});
// ---------------------------------------------------------------------------------------------------------------------------------------------
// VB / VC4 / VC5: bonus da UN tiro (effetti della libreria). La partenza non ha effetti accesi; il `check` li accende con le stesse funzioni della UI
// («+Bonus» > Effetti > Attiva = createActiveEffect + activateEffect + ricalcolo) e li spegne con quella del tiro (spentEffects.spendEffects).
// ---------------------------------------------------------------------------------------------------------------------------------------------
const oneRoll = (c: Character, name: string, choices?: Record<string, string>, rank?: number): Character => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effetto mancante: ${name}`);
    return recalculateCharacter(activateEffect(c, createActiveEffect(def, `qa-${name}`, { rank: rank ?? defaultEffectRank(def), ...(choices ? { choices } : {}) })));
};
const effectId = (name: string) => `qa-${name}`;
/** Le spunte dell'effetto `name` nella lista dei tiri (listOptionalRollModifiers), con il testo che ne scrive la finestra dei dadi (OptionalModifierTicks) */
const ticks = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.source === name);
const tickLabel = (m: OptionalRollModifier) => `${optionalModifierValueText(m, tIt, 'it')} ${m.sourceIt ?? localizeSourceName(m.source, 'it')}`;
const skillSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');
/** La riga della spunta nel pannello «Effetti situazionali» (SituationalEffectsPanel: valore, tipo, tiri, fonte) */
const panelTickText = (m: OptionalRollModifier) => {
    const skillName = (slug: string) => { const def = skillsData.find(s => skillSlug(s.name) === slug); return def ? def.nameIt || def.name : undefined; };
    const type = tIt(`buff.type.${m.bonusType}`);
    return `${signedModifierValue(m.bonus, m.selectors, 'it')} ${type === `buff.type.${m.bonusType}` ? m.bonusType : type} – ${formatSelectors(m.selectors, { t: tIt, skillName })} (${m.sourceIt ?? localizeSourceName(m.source, 'it')})`;
};
/** Le righe del gruppo «Modificatori opzionali per un tiro» del pannello (SituationalEffectsPanel: `generalPanelModifiers(listOptionalRollModifiers(c))`) di una fonte */
const panelRows = (c: Character, name: string) => generalPanelModifiers(listOptionalRollModifiers(c)).filter(m => m.source === name).map(panelTickText);
const penaltiesOf = (c: Character) => calculateConditionPenalties(getEffectiveConditions(c));
const initiativeBase = (c: Character) => getPerceptionMod(c, penaltiesOf(c));
const skillModifier = (c: Character, name: string) => {
    const info = (() => { try { const a = c.equippedArmor ? getArmor().find(x => x.id === c.equippedArmor) : null; return getEffectiveArmorPenalties(c, a ?? undefined, undefined); } catch { return getArmorPenalties(0, null); } })();
    return calculateSkills(c, penaltiesOf(c), info).find(s => s.name === name)!.modifier;
};
const daggerLine = (c: Character, language: 'en' | 'it' = 'it') => strikeLine(c, 'Dagger', language);
const daggerTicks = (c: Character) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === 'Dagger')!;
    return getWeaponOptionalModifiers(c, item.weaponData, undefined, undefined, itemKey(item as never), { excludeMap: true, hands: 1 });
};

QA_SPECS_O3S4.push({
    file: 'O3S4-mago-un-tiro-L5', no: 557, name: 'QA3 Mago Un Tiro L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'str'],
    note: 'VB1-VB6, VC4, VC5: Mago di 5° con Pugnale impugnato, Raggio di Gelo (Ray of Frost legacy, attacco con incantesimo) e lo Scudo dell\'Avanguardia in inventario: nessun effetto acceso; i bonus da un tiro (Aiutare, Alleati Mitici, Scudo dell\'Avanguardia, Tempt Fate, Esplorare, Physical Boost, Battlefield Persistence, Orchestral Brooch, Skinstitch Salve, Cutting Eye) si accendono dalla UI',
    items: [{ name: 'Dagger', kind: 'weapon', hands: 1 }, { name: "Vanguard's Shield", kind: 'shield' }],
    patch: c => withKnownCantrip(c, 'Ray of Frost'),
    check: c => {
        expect(c.activeEffects ?? []).toEqual([]);
        const SPENT = ' (si spegne dopo quel tiro)';
        const saves = (x: Character) => [calculateSavingThrow(x, 'fortitude'), calculateSavingThrow(x, 'reflex'), calculateSavingThrow(x, 'will')];
        const skills4 = (x: Character) => ['Acrobatics', 'Athletics', 'Performance', 'Medicine'].map(s => skillModifier(x, s));
        const lines = (x: Character, i = 0) => describeActiveEffect(x, x.activeEffects![i], tIt, 'it');
        const spellAttack = getSpellcastingStats(c).spellAttack;
        // PARTENZA (nessun effetto acceso): Pugnale +11/+7/+3 (agile) e 1d4+2 perforante; TEM +9, RIF +13, VOL +9; Percezione (iniziativa) +7; CA 21; attacco con incantesimo +11
        expect(daggerLine(c, 'it')).toEqual({ base: 11, columns: '+11/+7/+3', damage: '1d4+2 perforante' });
        expect(saves(c)).toEqual([9, 13, 9]);
        expect(initiativeBase(c)).toBe(7);
        expect(sheetAC(c)).toBe(21);
        expect(spellAttack).toBe(11);
        expect(skills4(c)).toEqual([4, 2, 0, 0]);
        // VB1 Aiutare (+2): la colonna del Colpo NON cambia; la spunta «+2 Aiutare» sta sulla scheda del Pugnale e nel pannello; il tiro la usa (+11 diventa +13) e spegne l'effetto
        const aid = oneRoll(c, 'Aid', { aidBonus: '2' });
        expect(effectNameIt(getEffectByName('Aid')!)).toBe('Aiutare');
        expect(effectChoiceOptions(getEffectByName('Aid')!.choices[0], tIt, 'it').map(o => o.label)).toEqual(['-1', '+1', '+2', '+3', '+4']);
        expect(daggerLine(aid, 'it')).toEqual(daggerLine(c, 'it'));
        expect(daggerTicks(aid).filter(m => m.source === 'Aid').map(tickLabel)).toEqual(['+2 Aiutare']);
        expect(panelRows(aid, 'Aid')).toEqual(['+2 Circostanza – Attacchi, Tutte le abilità (Aiutare)']);
        expect(lines(aid)).toEqual([`+2 Circostanza Tiri per colpire${SPENT}`, `+2 Circostanza Tutte le abilità${SPENT}`]);
        expect(11 + stackOptionalBonus(daggerTicks(aid).filter(m => m.source === 'Aid'), 'attack')).toBe(13);
        expect(ticks(aid, 'Aid').every(m => m.endsEffect === effectId('Aid'))).toBe(true);
        const aidSpent = spendEffects(aid, [effectId('Aid')]);
        expect(aidSpent.activeEffects).toEqual([]);
        expect(ticks(aidSpent, 'Aid')).toEqual([]);
        expect(daggerLine(aidSpent, 'it')).toEqual(daggerLine(c, 'it'));
        // VB2 Scudo dell'Avanguardia (+2 circostanza al tiro salvezza): TEM/RIF/VOL non cambiano; tick «+2 Scudo dell'Avanguardia»; sul Riflessi +13 diventa +15
        const vs = oneRoll(c, "Vanguard's Shield");
        expect(effectNameIt(getEffectByName("Vanguard's Shield")!)).toBe("Scudo dell'Avanguardia");
        expect(saves(vs)).toEqual([9, 13, 9]);
        expect(ticks(vs, "Vanguard's Shield").map(tickLabel)).toEqual(["+2 Scudo dell'Avanguardia"]);
        expect(panelRows(vs, "Vanguard's Shield")).toEqual(["+2 Circostanza – Tutti i tiri salvezza (Scudo dell'Avanguardia)"]);
        expect(lines(vs)).toEqual([`+2 Circostanza Tutti i tiri salvezza${SPENT}`]);
        expect(13 + stackOptionalBonus(ticks(vs, "Vanguard's Shield"), 'reflex')).toBe(15);
        expect(spendEffects(vs, [effectId("Vanguard's Shield")]).activeEffects).toEqual([]);
        // VB3 Tentare la Sorte (Tempt Fate): +1 stato al tiro salvezza (al rango 4 della scelta), e la regola dei gradi: un successo diventa critico (resta finche' l'effetto e' acceso)
        const tf = oneRoll(c, 'Tempt Fate');
        expect(effectNameIt(getEffectByName('Tempt Fate')!)).toBe('Tentare la Sorte');
        expect(tf.activeEffects![0].rank).toBe(4);
        expect(panelRows(tf, 'Tempt Fate')).toEqual(['+1 Status – Tutti i tiri salvezza (Tentare la Sorte)']);
        expect(lines(tf)[0]).toBe(`+1 Status Tutti i tiri salvezza${SPENT}`);
        // Esito del tiro (RollOutcome): Totale 15, d20 10, CD 11 = un successo normale; con l'effetto acceso e la spunta usata diventa SUCCESSO CRITICO. Il personaggio che la finestra usa e' quello con l'effetto ancora acceso
        const tfTick = ticks(tf, 'Tempt Fate');
        const outcome = (x: Character, used: OptionalRollModifier[], total: number, dc: number) => saveRollOutcome({ total, d20: 10, saveRoll: buildSaveRollDegree(x, 'fortitude', used) }, dc);
        expect(outcome(tf, tfTick, 15, 11)?.degree).toBe(3);
        expect(degreeName(outcome(tf, tfTick, 15, 11)!.degree, 'it')).toBe('successo critico');
        // senza spunta armata ma con l'effetto acceso: la regola dei gradi c'e' lo stesso (e l'effetto non si spegne: nessuna spunta usata)
        expect(outcome(tf, [], 15, 11)?.degree).toBe(3);
        expect(effectsSpentBy([])).toEqual([]);
        // un fallimento diventa fallimento critico; un successo critico resta tale
        expect(outcome(tf, tfTick, 9, 11)?.degree).toBe(0);
        expect(outcome(tf, tfTick, 25, 11)?.degree).toBe(3);
        // senza l'effetto (riferimento): lo stesso tiro e' un successo normale
        expect(outcome(c, [], 15, 11)?.degree).toBe(2);
        expect(effectsSpentBy(tfTick)).toEqual([effectId('Tempt Fate')]);
        // Al rango 8: +2
        expect(ticks(oneRoll(c, 'Tempt Fate', undefined, 8), 'Tempt Fate').map(m => m.bonus)).toEqual([2]);
        // VB4 Esplorare (Scout): +1 circostanza all'iniziativa: la cifra dell'Iniziativa non cambia (+7); armata diventa +8
        const sc = oneRoll(c, 'Scout');
        expect(effectNameIt(getEffectByName('Scout')!)).toBe('Esplorare');
        expect(initiativeBase(sc)).toBe(7);
        expect(panelRows(sc, 'Scout')).toEqual(['+1 Circostanza – Iniziativa (Esplorare)']);
        expect(lines(sc)[0]).toBe(`+1 Circostanza Iniziativa${SPENT}`);
        expect(7 + stackOptionalBonus(ticks(sc, 'Scout'), 'initiative')).toBe(8);
        expect(spendEffects(sc, [effectId('Scout')]).activeEffects).toEqual([]);
        // VB5 Alleati Mitici (+4 circostanza al prossimo attacco): colonna del Pugnale invariata; la spunta «+4 Alleati Mitici (Bonus di circostanza)» e' anche sull'attacco con incantesimo (Raggio di Gelo +11 diventa +15)
        const MA = 'Mythic Allies (Circumstance Bonus)';
        const ma = oneRoll(c, MA);
        expect(effectNameIt(getEffectByName(MA)!)).toBe('Alleati Mitici (Bonus di circostanza)');
        expect(daggerLine(ma, 'it')).toEqual(daggerLine(c, 'it'));
        expect(panelRows(ma, MA)).toEqual(['+4 Circostanza – Attacchi (Alleati Mitici (Bonus di circostanza))']);
        expect(filterOptionalModifiers(ticks(ma, MA), ['spell-attack']).map(tickLabel)).toEqual(['+4 Alleati Mitici (Bonus di circostanza)']);
        expect(daggerTicks(ma).filter(m => m.source === MA).map(tickLabel)).toEqual(['+4 Alleati Mitici (Bonus di circostanza)']);
        expect(spellAttack + stackOptionalBonus(filterOptionalModifiers(ticks(ma, MA), ['spell-attack']), 'spell-attack')).toBe(15);
        expect(c.spellcasting?.knownSpells).toContain(qaSpellId('Ray of Frost'));
        // Raggio di Gelo (Ray of Frost legacy) ha un tiro per colpire (la funzione che la scheda degli incantesimi usa per offrire «Attacco incantesimo» e le spunte): senza non ci sarebbe niente da spuntare
        expect(spellHasAttackRoll(c, getSpells().find(s => s.name === 'Ray of Frost')!)).toBe(true);
        // VB6: tutti insieme, ogni riga che porta un numero dice «(si spegne dopo quel tiro)» (la CA di Cutting Eye no); a 375 la lista non sborda
        const all = oneRoll(oneRoll(oneRoll(oneRoll(oneRoll(c, 'Aid', { aidBonus: '2' }), MA), "Vanguard's Shield"), 'Tempt Fate'), 'Scout');
        expect(all.activeEffects!.map(e => effectNameIt(getEffectById(e.effectId)!))).toEqual(['Aiutare', 'Alleati Mitici (Bonus di circostanza)', "Scudo dell'Avanguardia", 'Tentare la Sorte', 'Esplorare']);
        const numberLines = all.activeEffects!.flatMap((_, i) => lines(all, i)).filter(l => /^[+−-]\d/.test(l));
        expect(numberLines).toEqual([
            `+2 Circostanza Tiri per colpire${SPENT}`, `+2 Circostanza Tutte le abilità${SPENT}`, `+4 Circostanza Tiri per colpire${SPENT}`,
            `+2 Circostanza Tutti i tiri salvezza${SPENT}`, `+1 Status Tutti i tiri salvezza${SPENT}`, `+1 Circostanza Iniziativa${SPENT}`]);
        expect([0, 1, 2, 3].map(d => degreeName(d as 0, 'it'))).toEqual(['fallimento critico', 'fallimento', 'successo', 'successo critico']);
        for (const line of numberLines) expect(line.endsWith(SPENT), line).toBe(true);
        expect(effectsSpentBy(listOptionalRollModifiers(all))).toHaveLength(5);
        // VC4: i quattro effetti da un tiro solo: la scheda non cambia, la spunta e' sul tiro, la riga dice «(si spegne dopo quel tiro)»
        const vc4 = (name: string) => oneRoll(c, name);
        const pb = vc4('Physical Boost'), bp = vc4('Battlefield Persistence'), ob = vc4('Orchestral Brooch'), ss = vc4('Skinstitch Salve');
        for (const e of [pb, bp, ob, ss]) { expect(skills4(e)).toEqual([4, 2, 0, 0]); expect(saves(e)).toEqual([9, 13, 9]); expect((e.buffs ?? []).filter(b => b.source?.startsWith('effect:'))).toEqual([]); }
        expect(effectNameIt(getEffectByName('Physical Boost')!)).toBe('Potenziamento Fisico');
        expect(panelRows(pb, 'Physical Boost')).toEqual(['+2 Status – Acrobazia, Atletica, Tempra, Riflessi (Potenziamento Fisico)']);
        expect(lines(pb)).toEqual([`+2 Status Acrobazia${SPENT}`, `+2 Status Atletica${SPENT}`, `+2 Status Tiro tempra${SPENT}`, `+2 Status Tiro riflessi${SPENT}`]);
        expect(effectNameIt(getEffectByName('Battlefield Persistence')!)).toBe('Persistenza sul Campo di Battaglia');
        expect(panelRows(bp, 'Battlefield Persistence')).toEqual(['+2 Status – Tutti i tiri salvezza (Persistenza sul Campo di Battaglia)']);
        expect(lines(bp)).toEqual([`+2 Status Tutti i tiri salvezza${SPENT}`]);
        expect(effectNameIt(getEffectByName('Orchestral Brooch')!)).toBe('Spilla Orchestrale');
        expect(panelRows(ob, 'Orchestral Brooch')).toEqual(['+1 Status – Esibizione (Spilla Orchestrale)']);
        expect(lines(ob)[0]).toBe(`+1 Status Esibizione${SPENT}`);
        expect(effectNameIt(getEffectByName('Skinstitch Salve')!)).toBe('Unguento Suturante');
        expect(ticks(ss, 'Skinstitch Salve').map(tickLabel)).toEqual(['+2 Unguento Suturante', 'successo → un grado migliore Unguento Suturante']);
        expect(lines(ss)[0]).toBe(`+2 Oggetto Medicina${SPENT}`);
        // VC5 Occhio Tagliente (Cutting Eye): con la scelta CA il +2 e' un bonus della scheda (la CA non si tira): CA 21 -> 23, riga senza «si spegne», con la nota di spegnerlo a mano; con Volonta' e' una spunta
        const ce = oneRoll(c, 'Cutting Eye', { defense: 'ac' });
        const cw = oneRoll(c, 'Cutting Eye', { defense: 'will' });
        expect(effectNameIt(getEffectByName('Cutting Eye')!)).toBe('Occhio Tagliente');
        expect(sheetAC(ce)).toBe(23);
        expect(lines(ce)[0]).toBe('+2 Circostanza Classe armatura (CA)');
        expect(lines(ce).some(l => l.includes(SPENT))).toBe(false);
        expect(lines(ce)[1]).toBe('Con la CA il +2 vale contro un solo attacco: spegni l\'effetto dopo quell\'attacco. Con un tiro salvezza, spunta il bonus su quel tiro e l\'effetto si spegne da solo');
        expect(sheetAC(cw)).toBe(21);
        expect(saves(cw)).toEqual([9, 13, 9]);
        expect(panelRows(cw, 'Cutting Eye')).toEqual(['+2 Circostanza – Volontà (Occhio Tagliente)']);
        expect(lines(cw)[0]).toBe(`+2 Circostanza Tiro volontà${SPENT}`);
        expect(9 + stackOptionalBonus(ticks(cw, 'Cutting Eye'), 'will')).toBe(11);
        // difetto sospetto (non asserito): la prima opzione della scelta di Occhio Tagliente si legge «ac» (valore grezzo) invece di «CA»
        // (visto con effectChoiceOptions: ["ac", "Tempra", "Riflessi", "Volontà"])
        // il menu della scelta ha il titolo generico «Scegli»; le altre tre opzioni sono i tiri salvezza («Tempra», «Riflessi», «Volontà»)
        expect(effectChoiceTitle(getEffectByName('Cutting Eye')!.choices[0], tIt)).toBe('Scegli');
        expect(effectChoiceOptions(getEffectByName('Cutting Eye')!.choices[0], tIt, 'it').map(o => o.label).slice(1)).toEqual(['Tempra', 'Riflessi', 'Volontà']);
        // DIFETTO SOSPETTO (non asserito): la prima opzione («CA») si legge «ac», il valore grezzo, in italiano e in inglese (effectChoiceOptions)
    },
});
const panelToggles = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).map(g => ({ toggle: g.toggle, on: g.on, effects: g.effects.length }));
QA_SPECS_O3S4.push({
    file: 'O3S4-inventore-sovraccarico-L5', no: 558, name: 'QA3 Inventore Sovraccarico L5', cls: 'Inventor', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'Weapon Innovation',
    note: 'VB7: Inventore con Innovazione Arma e Spada lunga impugnata: Sovraccarico (successo) acceso dal pannello situazionale, poi la spunta «Sovraccarico: danno extra di fuoco»',
    items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
    check: c => {
        const dmg = (x: Character, language: 'en' | 'it' = 'it') => strikeLine(x, 'Longsword', language)!.damage;
        const SUCCESS = 'self:effect:overdrive-success';
        const success = recalculateCharacter(setSituationToggle(c, SUCCESS, true));
        const fire = recalculateCharacter(setSituationToggle(success, 'overdrive-fire-damage', true));
        expect(isWeaponInnovation(c)).toBe(true);
        // Partenza: nessun esito di Sovraccarico acceso, nessuna riga del fuoco; la Spada lunga fa +9/+4/-1, 1d8 tagliente
        expect(strikeLine(c, 'Longsword', 'it')).toEqual({ base: 9, columns: '+9/+4/-1', damage: '1d8 tagliente' });
        expect(panelToggles(c).map(g => g.toggle)).not.toContain('overdrive-fire-damage');
        expect(panelToggles(c).filter(g => g.toggle.startsWith('self:effect:overdrive')).map(g => [g.toggle, g.on])).toEqual([['self:effect:overdrive-critical-success', false], ['self:effect:overdrive-success', false]]);
        // «Sovraccarico (successo)» acceso (casella del pannello situazionale): +3 al danno (meta' Int, +1 di livello di Sovraccarico) e compare la riga «Sovraccarico: danno extra di fuoco», spenta
        expect(dmg(success)).toBe('1d8+3 tagliente');
        expect(panelToggles(success).find(g => g.toggle === 'overdrive-fire-damage')).toMatchObject({ on: false });
        expect(strikeLine(success, 'Longsword', 'it')!.base).toBe(9);
        // Con la spunta del fuoco: lo stesso +3 passa da tagliente a fuoco (a parte nel danno del Colpo), il tiro per colpire non cambia
        expect(dmg(fire)).toBe('1d8 tagliente +3 fuoco');
        expect(dmg(fire, 'en')).toBe('1d8 slashing +3 fire');
        expect(strikeLine(fire, 'Longsword', 'it')!.base).toBe(9);
        // Spenta la spunta del fuoco il danno torna com'era; spento il successo la riga sparisce
        expect(dmg(recalculateCharacter(setSituationToggle(fire, 'overdrive-fire-damage', false)))).toBe(dmg(success));
        expect(panelToggles(recalculateCharacter(setSituationToggle(success, SUCCESS, false))).map(g => g.toggle)).not.toContain('overdrive-fire-damage');
        // Successo critico: la riga del fuoco c'e' anche li'
        const critical = recalculateCharacter(setSituationToggle(c, 'self:effect:overdrive-critical-success', true));
        expect(panelToggles(critical).map(g => g.toggle)).toContain('overdrive-fire-damage');
        expect(dmg(critical)).toBe('1d8+5 tagliente');
        expect(dmg(recalculateCharacter(setSituationToggle(critical, 'overdrive-fire-damage', true)))).toBe('1d8 tagliente +5 fuoco');
    },
});
QA_SPECS_O3S4.push({
    // Gnomo e non Umano: la Dedizione del Legato alla Pietra aggiunge ai PF massimi il livello, e il test generale dei PF delle fixture conosce solo alcune stirpi (Gnomo no)
    file: 'O3S4-guerriero-pietra-L5', no: 559, name: 'QA3 Guerriero Pietra L5', cls: 'Fighter', level: 5, ancestry: 'Gnome', boosts: ['str', 'dex', 'con', 'wis'],
    note: "VC2: Dedizione del Legato alla Pietra (livello 2), slot di classe del 4° e slot di stirpe del 5° vuoti: scegliere Esistenza Elementale (Elemental Existence) concede Adozione di Stirpe con oread gia' scelta e i talenti oread contano per la stirpe",
    feats: [{ feat: 'Stonebound Dedication', level: 2 }],
    effective: ['Stonebound Dedication'],
    check: c => {
        const f = getFeats().find(x => x.name === 'Elemental Existence')!;
        // Partenza: la Dedizione c'e', il talento no; nessuna stirpe adottata; il livello 4 di classe e il 5 di stirpe sono vuoti
        expect(c.feats.filter(x => x.level === 4 && x.slotType === 'class')).toEqual([]);
        expect(c.feats.filter(x => x.level === 5 && x.slotType === 'ancestry')).toEqual([]);
        expect(getCountedAncestrySlugs(c)).toEqual([]);
        // La UI: lo slot del 4° sceglie il talento SENZA scelte (FeatBrowser.handleSelectFeat passa `undefined`: `onSelect(feat, source, undefined, grantedItems)`); le scelte sono caselle del piano
        const after = recalculateCharacter(applyFeatSelection(c, { feat: f, source: 'class', slotType: 'class', level: 4, grantedItems: parseGrantedItems(f) }, 99) ?? c);
        const adopted = after.feats.find(x => x.grantedBy === f.id && /adopted-ancestry/.test(String(x.featId)));
        expect(adopted?.choiceMap).toEqual({ ancestry: 'oread' });
        expect(getCountedAncestrySlugs(after)).toEqual(['oread']);
        const boxes = getFeatPlanChoices(after, planLabels('it'));
        // casella 1, sotto «Esistenza Elementale»: «Talento di stirpe», non ancora scelto, 9 talenti oread di 1° livello (nomi italiani)
        const pick = boxes.find(b => b.id === 'feat-3-elementalExistence')!;
        expect([pick.label, pick.prompt, pick.value]).toEqual(['Esistenza Elementale', 'Talento di stirpe', '']);
        expect(pick.options.map(o => o.label)).toEqual(['Anima di Gemma', 'Anima di Palude', 'Anima di Polvere', 'Commercio Elementale', 'Familiarità con le Armi dei Genii', 'Occhi Elementali', 'Pietra Silenziosa', 'Saldo sulla Pietra', 'Sapienza Elementale']);
        // casella 2, sotto «Stirpe Adottata»: «Scelta», valore gia' «oread» (non vuota: prima del fix era vuota), insieme alle altre 53 stirpi
        const box = boxes.find(b => b.id === 'feat-4-ancestry')!;
        expect([box.label, box.prompt, box.value, box.options.length]).toEqual(['Stirpe Acquisita', 'Scelta', 'oread', 54]);
        // Decisione sui menu delle scelte (#755): gli elenchi di nomi sono in ordine alfabetico italiano e la voce salvata si legge col
        // nome del retaggio, non col valore grezzo. Il valore salvato non cambia.
        expect(box.options.find(o => o.value === 'oread')?.label).toBe('Oread');
        expect(box.options.map(o => o.label)).toEqual(box.options.map(o => o.label).sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })));
        // I talenti oread (tratto «oread») di livello 5 o meno sono ora fra quelli che lo slot di stirpe del 5° offre (FeatBrowser: tratto della stirpe, dell'eredita' o `getCountedAncestrySlugs`), con il nome italiano
        const oreadUpTo5 = getFeats().filter(x => x.traits.includes('oread') && x.level <= 5).map(x => x.nameIt ?? x.name).sort();
        expect(oreadUpTo5).toEqual(['Anima di Gemma', 'Anima di Palude', 'Anima di Polvere', 'Coda Abile', 'Commercio Elementale', 'Familiarità con le Armi dei Genii', 'Occhi Elementali', 'Pietra Silenziosa', 'Risolutezza Nobile', 'Saldo sulla Pietra', 'Sapienza Elementale', 'Scudo Fortificato', 'Terra Infida', 'Virtuosismo con le Armi dei Genii']);
        // «Scudo Fortificato» ha per prerequisito Blocco con lo Scudo, che il Guerriero ha dal 1° livello
        expect(prereqOf(after, 'Fortify Shield')).toEqual({ met: true, unmet: [] });
        // Il livello 3 (talento sotto il suo livello): la voce resta, il suo effetto no
        const at3 = recalculateCharacter({ ...after, level: 3 });
        expect(at3.feats.length).toBe(after.feats.length);
        expect(getCountedAncestrySlugs(at3)).toEqual([]);
    },
});
void setSituationToggle;
