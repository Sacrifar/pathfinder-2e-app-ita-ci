/**
 * Fixture QA per le ricette dell'ondata 3, area S3 (oggetti, rune, stampa). Numeri `no` da 500 a 549.
 * Ricette: docs/report/ricette-qa-ondata3.md, gruppo C. I numeri dei `check` vengono dai manuali (Player Core 1: tabella delle armature, «Check Penalty»,
 * «Strength»; Player Core/GM Core: bombe) o dalla stessa funzione che usa la UI, mai dall'output del costruttore.
 */
import { expect } from 'vitest';
import type { Character, EquippedItem } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { getArmor, getConditions, getShields, getWeapons } from '../../data/pf2e-loader';
import { getVersatileHeritages } from '../../data/pf2e-loader';
import { qaSpellId } from './qaFixtureBuilder';
import { hasGrantedCriticalSpecialization } from '../grantedCritSpec';
import { buildPredicateWeapon } from '../weaponOptionalModifiers';
import { getIntBonusSkillSlots } from '../recalcAbilitiesSkills';
import { getLoreLabel } from '../knownLore';
import { normalizeIntBonusPick } from '../intBonusSkills';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getItemRowStats } from '../spellPanelStats';
import { buildSpellPageLines } from '../printSpellPage';
import { getSpellPrintData } from '../printSpells';
import { toggleItemInvestment } from '../../components/desktop/InvestToggleLogic';
import { itemKey } from '../equipmentInstance';
import { completeCraftingProject } from '../sheetCharacterActions';
import { getBombOwnModifiers } from '../bombOwnDamage';
import { getCraftingFormulaItems } from '../alchemicalCraftingFormulas';
import { getGear, getSpells } from '../../data/pf2e-loader';
import { getBattleFormAtRank, getBattleFormNameIt } from '../../data/battleForms';
import { getBattleFormFamilyOptions, hasBattleFormTab } from '../battleFormTab';
import { maxBattleFormRank } from '../battleFormState';
import { localizeTrait } from '../traitLabel';
import { it as itStrings } from '../../i18n/it';
import { getEffectiveArmorPenalties } from '../inventorArmor';
import { getEquippedArmorEntry } from '../equippedDefense';
import { calculateSkills } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { addConditionToCharacter } from '../sheetCharacterActions';
import { getRecomposedItemName, getInventoryItemName } from '../inventoryData';
import { buildPrintPage1 } from '../printSheet';
import { buildPrintPage2 } from '../printPages';
import { buildArmorOptionsItem } from '../armorOptionsItem';
import { getEquippedStrikeItems, getStrikeLine } from '../strikeData';
import { ARMOR_PROPERTY_RUNES, getMaxArmorPropertyRunes } from '../../data/armorRunes';
import { SHIELD_PROPERTY_RUNES } from '../../data/shieldRunes';
import { selectableEquipmentEntries } from '../equipmentSelection';
import { PROPERTY_RUNES, getMaxPropertyRunes } from '../../data/weaponRunes';

type ArmorCustom = { checkPenaltyOverride?: number; speedPenaltyOverride?: number };

/** Le abilita' come le calcola la scheda (stessa catena di DesktopCharacterLayout): penalita' delle condizioni e dell'armatura equipaggiata */
export const sheetSkills = (c: Character) => {
    const armorData = c.equippedArmor ? getArmor().find(a => a.id === c.equippedArmor) : undefined;
    const custom = getEquippedArmorEntry(c)?.customization as ArmorCustom | undefined;
    return calculateSkills(c, calculateConditionPenalties(getEffectiveConditions(c)), getEffectiveArmorPenalties(c, armorData, custom));
};

export const QA_SPECS_O3S3: QaSpec[] = [
    {
        file: 'U1-animista-L16', no: 951, name: 'U1 Animista', cls: 'Animist', level: 16, classKey: 'wis',
        feats: [{ feat: 'Walk the Wilds' }, { feat: 'Wind Seeker' }, { feat: 'Monstrous Inclinations' }],
        effective: ['Walk the Wilds', 'Wind Seeker', 'Monstrous Inclinations'],
        patch: { animistApparitions: { boundApparitions: ['stalker-in-darkened-boughs', 'lurker-in-devouring-dark'], primaryApparition: 'stalker-in-darkened-boughs' } },
        note: 'B1553 e B1554. Repertorio e focus della foresta con cambio di apparizione primaria.',
    },
    {
        file: 'U1-affondo-L17', no: 952, name: 'U1 Affondo', cls: 'Fighter', level: 17, ancestry: 'Jotunborn',
        feats: [{ feat: 'Lunge' }, { feat: "Jotun's Heart", slot: 'ancestry' }],
        effective: ['Lunge', "Jotun's Heart"],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Asp Coil', kind: 'weapon', hands: 1 }],
        note: 'B1555. Portata di Affondo con e senza tratto Portata.',
    },
    // ------------------------------------------------------------------ QA n259: salvataggio vecchio con materiale e senza grado (dall'interfaccia di oggi non si crea)
    {
        file: 'N259-guerriero-materiale-senza-grado-L8', no: 504, name: 'QA n259 materiale senza grado', cls: 'Fighter', level: 8, classKey: 'dex', boosts: ['dex', 'con', 'wis', 'int'],
        note: 'QA n259: nello zaino una Spada Lunga di ferro freddo salvata senza grado (nome di allora «Spada Lunga (Ferro Freddo)», oggi «Spada d\'Arme»): vale la qualità bassa e il nome lo deve dire',
        patch: c => {
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            const old: EquippedItem = { id: sword.id, instanceId: 'qa-old-coldiron', name: 'Spada Lunga (Ferro Freddo)', bulk: 1, customization: { material: 'coldIron' } as never };
            return { equipment: [...c.equipment, old] };
        },
        check: c => {
            const saved = c.equipment.find(i => i.instanceId === 'qa-old-coldiron')!;
            expect(getInventoryItemName(saved, 'it')).toBe('Spada d\'Arme (Ferro Freddo di qualità bassa)');
        },
    },
    // ------------------------------------------------------------------ 3B2, 3C1, 3T2, 3T3: rune di arma, armatura e scudo; abilita' con armatura che penalizza
    {
        file: 'O3S3-guerriero-rune-armatura-scudo-L8', no: 500, name: 'QA3 Guerriero rune L8', cls: 'Fighter', level: 8, classKey: 'dex', boosts: ['dex', 'con', 'wis', 'int'],
        note: 'O3 S3 (3B2, 3C1, 3T2, 3T3): Corsaletto (Breastplate) +2 e Scudo d\'Acciaio equipaggiati senza rune di proprieta\', Forza 10 (il Corsaletto chiede +3: penalita\' −2 alle abilita\' di For/Des), Spada Corta con piu\' rune, Spada Lunga con nome «+1 Fiammante» salvato prima della correzione dei nomi',
        items: [
            { name: 'Breastplate', kind: 'armor', equip: true, runes: { potencyRune: 2, resilientRune: 1 } },
            // Scudo con la sola runa di proprieta' «Animata»: le rune di proprieta' degli scudi non sono piu' in vendita (`unsupported`), quindi
            // la finestra le mostra solo se l'oggetto le ha gia' (selectableEquipmentEntries): qui si prova la RIMOZIONE da casella, da carta e dalla X
            { name: 'Steel Shield', kind: 'shield', equip: true, runes: { propertyRunes: ['animated'] } },
            { name: 'Shortsword', kind: 'weapon', hands: 1, runes: { potencyRune: 2, strikingRune: 'striking', propertyRunes: ['flaming', 'frostGreater'] } },
        ],
        // 3T3: una scheda salvata prima del lotto 3F-b ha nello zaino «+1 Fiammante Spada Lunga» (nome composto di allora, rune salvate per id): non e' in `items`
        // perche' il test del contenuto confronta i nomi delle `items`; qui il nome e' quello salvato
        patch: c => {
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            const old: EquippedItem = { id: sword.id, instanceId: 'qa-old-flaming', name: '+1 Fiammante Spada Lunga', bulk: 1, runes: { potencyRune: 1, propertyRunes: ['flaming'] } as never };
            return { equipment: [...c.equipment, old] };
        },
        check: c => {
            // Corsaletto: Player Core 1, tabella delle armature medie: CA +4, Des max +1, penalita' −2, velocita' −5 ft, Forza +3, ingombro 2 (nessun tratto «flexible»)
            const breastplate = getArmor().find(a => a.name === 'Breastplate')!;
            expect([breastplate.acBonus, breastplate.dexCap, breastplate.checkPenalty, breastplate.speedPenalty, breastplate.strength, breastplate.bulk]).toEqual([4, 1, -2, -5, 3, 2]);
            expect(breastplate.traits).not.toContain('flexible');
            expect(c.equippedArmor).toBe(breastplate.id);
            // Forza 10 = modificatore 0 < +3: la penalita' di −2 vale (Player Core 1: «If you meet the armor's Strength threshold, you don't take this penalty»)
            expect(c.abilityScores.str).toBe(10);
            const armorData = getArmor().find(a => a.id === c.equippedArmor);
            const pen = getEffectiveArmorPenalties(c, armorData, undefined);
            expect(pen.strengthMet).toBe(false);
            expect(pen.checkPenalty).toBe(-2);
            // Abilita': il riferimento e' lo stesso personaggio SENZA armatura (Corsaletto tolto): la differenza e' −2 su For/Des e 0 sulle altre
            const bare = { ...c, equippedArmor: undefined, equippedArmorInstanceId: undefined } as Character;
            const withA = sheetSkills(c);
            const without = sheetSkills(bare);
            for (const s of withA) {
                const ref = without.find(x => x.id === s.id)!;
                const expected = s.ability === 'str' || s.ability === 'dex' ? -2 : 0;
                expect(s.breakdown?.armor, `${s.name}: armatura`).toBe(expected);
                expect(s.modifier - ref.modifier, `${s.name}: differenza con e senza Corsaletto`).toBe(expected);
                expect(s.breakdown?.other, `${s.name}: altri (nessuna condizione)`).toBe(0);
            }
            // Acrobatics (Des): non addestrata = Des + 0 + (−2); Des 14 al 8° livello (aumenti 1°: +2 stirpe, +2 background, +2 classe, +2 libero; piu' i due di livello 5): vedi sotto
            const acro = withA.find(s => s.id === 'acrobatics')!;
            const dexMod = Math.floor((c.abilityScores.dex - 10) / 2);
            const acroProf = c.skills.find(s => s.name.toLowerCase() === 'acrobatics')?.proficiency ?? 'untrained';
            const profBonus = acroProf === 'untrained' ? 0 : { trained: 2, expert: 4, master: 6, legendary: 8 }[acroProf as 'trained'] + c.level;
            expect(acro.modifier).toBe(dexMod + profBonus - 2);
            // Penalita' di stato dalla UI (Difesa → «Aggiungi condizione» → Spaventato 1): −1 a TUTTE le abilita', nella casella «Altri»; l'armatura resta −2 su For/Des
            const frightened = getConditions().find(x => x.name === 'Frightened')!;
            const afraid = addConditionToCharacter(c, frightened, 1)!;
            expect(afraid).not.toBeNull();
            const scared = sheetSkills(afraid);
            for (const s of scared) {
                const ref = withA.find(x => x.id === s.id)!;
                expect(s.breakdown?.other, `${s.name}: stato −1 in «Altri»`).toBe(-1);
                expect(s.breakdown?.armor, `${s.name}: armatura invariata`).toBe(ref.breakdown?.armor);
                expect(s.modifier - ref.modifier, `${s.name}: −1 dallo stato`).toBe(-1);
            }
            const scaredAcro = scared.find(s => s.id === 'acrobatics')!;
            expect(scaredAcro.modifier).toBe(dexMod + profBonus - 2 - 1);
            // Numeri scritti nella ricetta (Des 19 = +4, For 10 = +0, Sag 14 = +2, Int 16 = +3; Religione addestrata: 2 + livello 8): modificatore e casella «Arm»/«Altri», senza e con Spaventato 1
            const row = (list: typeof withA, id: string) => { const s = list.find(x => x.id === id)!; return [s.modifier, s.breakdown!.ability, s.breakdown!.proficiency, s.breakdown!.armor, s.breakdown!.other]; };
            expect(row(withA, 'acrobatics')).toEqual([2, 4, 0, -2, 0]);
            expect(row(withA, 'athletics')).toEqual([-2, 0, 0, -2, 0]);
            expect(row(withA, 'stealth')).toEqual([2, 4, 0, -2, 0]);
            expect(row(withA, 'thievery')).toEqual([2, 4, 0, -2, 0]);
            expect(row(withA, 'religion')).toEqual([12, 2, 10, 0, 0]);
            expect(row(withA, 'arcana')).toEqual([3, 3, 0, 0, 0]);
            expect(row(scared, 'acrobatics')).toEqual([1, 4, 0, -2, -1]);
            expect(row(scared, 'athletics')).toEqual([-3, 0, 0, -2, -1]);
            expect(row(scared, 'religion')).toEqual([11, 2, 10, 0, -1]);
            expect(row(scared, 'arcana')).toEqual([2, 3, 0, 0, -1]);
            // Scudo d'Acciaio equipaggiato con la runa «Animata» (livello 15, 9000 mo nella tabella): la finestra dira' «Rune di proprieta' (1/1)» e «Prezzo totale: 9000 mo»
            const steel = getShields().find(s => s.name === 'Steel Shield')!;
            expect(c.equippedShield).toBe(steel.id);
            expect(steel.nameIt).toBe("Scudo d'Acciaio");
            const shieldEntry = c.equipment.find(e => e.name === 'Steel Shield')!;
            expect(shieldEntry.runes).toEqual({ propertyRunes: ['animated'] });
            expect(SHIELD_PROPERTY_RUNES.animated).toMatchObject({ nameIt: 'Animata', price: 9000, level: 15, unsupported: 'unknown' });
            // Corsaletto: potenza +2 = al massimo 2 rune di proprieta', nessuna salvata: «Rune di proprieta' (0/2)»; Scivolosa (slick) 45 mo, Estinzione (quenching) 250 mo
            const armorEntry = c.equipment.find(e => e.name === 'Breastplate')!;
            expect(armorEntry.runes).toEqual({ potencyRune: 2, resilientRune: 1 });
            expect(getMaxArmorPropertyRunes(2)).toBe(2);
            expect(ARMOR_PROPERTY_RUNES.slick).toMatchObject({ nameIt: 'Scivolosa', price: 45 });
            expect(ARMOR_PROPERTY_RUNES.quenching).toMatchObject({ nameIt: 'Estinzione', price: 250 });
            expect(breastplate.nameIt).toBe('Corsaletto');
            // elenco delle rune di proprieta' dell'armatura nella finestra (nuova scelta: niente `unsupported`) e dell'arma; nomi del catalogo (T25)
            const armorList = selectableEquipmentEntries(Object.values(ARMOR_PROPERTY_RUNES), []);
            const weaponList = selectableEquipmentEntries(Object.values(PROPERTY_RUNES), ['flaming', 'frostGreater']);
            expect([armorList.length, weaponList.length]).toEqual([78, 89]); // le carte che le finestre elencano (QA ondata 3: 77 e 89; il 78° è il Sigillo del Padre delle Forge, lotto artefatti)
            const armorNames = armorList.map(r => r.nameIt);
            for (const n of ['Scivolosa', 'Estinzione', 'Estinzione (Maggiore)', 'Terrore (Inferiore)', 'Terrore (Moderato)', 'Assorbente di Energia']) expect(armorNames, n).toContain(n);
            // Carta del Colpo della Spada Corta (stessa funzione della scheda, in italiano): nome composto, dadi e righe delle rune
            const items = getEquippedStrikeItems(c, getWeapons());
            const sword = items.find(i => (i as unknown as { weaponData: { name: string } }).weaponData.name === 'Shortsword')!;
            const line = getStrikeLine(c, sword, { language: 'it', t: k => k });
            expect(line.displayName).toBe('Spada Corta Poderosa Infuocata Gelida Superiore +2');
            expect(line.damageBreakdown.base.map(b => `${b.labelIt}|${b.value}`)).toEqual(['Danno Base|1d6']);
            expect(line.damageBreakdown.runes.map(r => `${r.labelIt}|${r.value}|${r.damageType}`)).toEqual(['Runa Poderosa|+1d6|piercing', 'Infuocata|1d6|fire', 'Gelida (Superiore)|1d6|cold']);
            expect(line.damageBreakdown.total).toBe('2d6 + 2');
            // attacco: Des +4 (accurata) + competenza esperta (4 + livello 8) + potenza +2 = +18 (Player Core: il Guerriero e' esperto nelle armi dal 5°)
            expect(line.baseAttackBonus).toBe(18);
            // Stampa, pagina 1 (tabella dei Colpi) e pagina 2 (zaino), in italiano: il Colpo porta il nome intero con le rune, e ora
            // anche le righe dello zaino (scheda e stampa), armi comprese (QA n258)
            const p1 = buildPrintPage1(c, 'it');
            expect([...p1.strikes.melee, ...p1.strikes.ranged].map(s => s.name)).toContain('Spada Corta Poderosa Infuocata Gelida Superiore +2');
            expect(p1.ac.armorName).toBe('Corsaletto Resiliente +2');
            expect(p1.ac.shield?.name).toBe("Scudo d'Acciaio (Animata)");
            const inv = buildPrintPage2(c, 'it').inventory.groups.flatMap(g => g.items.map(i => i.name));
            expect(inv).toEqual(expect.arrayContaining(['Spada Corta Poderosa Infuocata Gelida Superiore +2', 'Corsaletto Resiliente +2', "Scudo d'Acciaio (Animata)", 'Spada d\'Arme Infuocata +1']));
            // Dopo il passo della ricetta (Opzioni armatura: scegli «Scivolosa» e «Estinzione», «Salva senza pagare»): la stessa funzione della finestra (buildArmorOptionsItem) e il nome della scheda
            const saved = buildArmorOptionsItem(armorEntry, breastplate, { potencyRune: 2, resilientRune: 1, propertyRunes: ['slick', 'quenching'] });
            expect(saved.runes).toEqual({ potencyRune: 2, resilientRune: 1, propertyRunes: ['slick', 'quenching'] });
            // nome composto: base, Resiliente, rune di proprieta' nell'ordine scelto (accordate), «+N» in fondo; in inglese «+3 Potency Resilient Acid Resistant Chain Mail»
            expect(getInventoryItemName(saved, 'it')).toBe('Corsaletto Resiliente Scivoloso Estinzione +2');
            expect(getInventoryItemName(saved, 'en')).toBe('+2 Resilient Slick Quenching Breastplate');
            // costo: solo le rune NUOVE (45 + 250 = 295 mo); il prezzo totale della finestra e' la somma delle rune di proprieta' scelte
            expect(ARMOR_PROPERTY_RUNES.slick.price + ARMOR_PROPERTY_RUNES.quenching.price).toBe(295);
            // Nome salvato «+1 Fiammante Spada Lunga»: la scheda lo ricompone dalle rune per id (T25: «Infuocata», non «Fiammante»)
            const old = c.equipment.find(e => e.instanceId === 'qa-old-flaming')!;
            expect(old.name).toBe('+1 Fiammante Spada Lunga');
            expect(getRecomposedItemName(old, 'it')).toBe('Spada d\'Arme Infuocata +1');
            expect(getRecomposedItemName(old, 'en')).toBe('+1 Flaming Longsword');
            expect(getInventoryItemName(old, 'it')).toBe('Spada d\'Arme Infuocata +1'); // anche la riga dello zaino porta le rune (QA n258)
            // Spada Corta con piu' rune: Poderosa, potenziamento +2, due rune di proprieta' (Infuocata, Gelida (Superiore))
            const multi = c.equipment.find(e => e.name === 'Shortsword')!;
            expect(multi.runes).toMatchObject({ potencyRune: 2, strikingRune: 'striking', propertyRunes: ['flaming', 'frostGreater'] });
            // finestra «Opzioni arma» della Spada Corta: due rune di proprieta' su due (potenza +2), «Prezzo totale: 7000 mo» (Infuocata 500 + Gelida (Superiore) 6500), nomi dalla tabella
            expect(getMaxPropertyRunes(2)).toBe(2);
            expect([PROPERTY_RUNES.flaming.nameIt, PROPERTY_RUNES.flaming.price, PROPERTY_RUNES.frostGreater.nameIt, PROPERTY_RUNES.frostGreater.price]).toEqual(['Infuocata', 500, 'Gelida (Superiore)', 6500]);
        },
    },
    // ------------------------------------------------------------------ FA1, FA5, FB4 (FL-9, FL-12, FL-13): Mago 5° con Garuda's Squall, oggetti con incantesimi, posto per l'abilita' bonus di INT
    {
        file: 'O3S3-mago-garuda-oggetti-L5', no: 501, name: 'QA3 Mago Nephilim L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['dex', 'con', 'wis', 'cha'],
        note: 'O3 S3 (FA1, FA5, FB4): Mago Umano-Nephilim 5° con Arco Lungo impugnato e Garuda\'s Squall (specializzazione critica degli archi), Bacchette, Cappello del Trovatore e Vischio Primordiale (Superiore); INT 16→18 al 5° = 1 abilita\' bonus di INT da scegliere',
        feats: [{ feat: 'Plumekith', slot: 'ancestry', level: 1 }, { feat: "Garuda's Squall", slot: 'ancestry', level: 5 }],
        items: [
            { name: 'Longbow', kind: 'weapon', hands: 2 },
            { name: 'Dagger', kind: 'weapon' },
            { name: 'Magic Wand (1st-Rank Spell)', kind: 'gear' },
            { name: 'Wand of Smoldering Fireballs (3rd-Rank Spell)', kind: 'gear' },
            { name: "Troubadour's Cap", kind: 'gear', equip: true },
            { name: 'Primeval Mistletoe (Greater)', kind: 'gear', equip: true },
        ],
        spells: { prepared: { 1: ['Force Barrage'], 2: ['Mirror Image'], 3: ['Fireball'] } },
        // Nephilim e' un retaggio versatile (`getVersatileHeritages`, ancestrySlug null): il costruttore cerca solo i retaggi dell'ascendenza, quindi l'id va nel `patch`.
        // L'aumento di INT del 5° livello: gli aumenti di livello della specifica sono uguali a tutti i livelli (dex, con, wis, cha): al 5° si sostituisce uno con INT
        // La bacchetta generica contiene un incantesimo scelto dal giocatore (`wand.spellId`): qui Force Barrage (Remaster di Magic Missile), di rango 1
        patch: c => ({
            heritageId: getVersatileHeritages().find(h => h.name === 'Nephilim')!.id,
            abilityBoosts: { ...c.abilityBoosts, levelUp: { ...c.abilityBoosts.levelUp, 5: ['int', 'dex', 'con', 'wis'] } },
            // Il Cappello del Trovatore e' INDOSSATO ma non investito: investito porta il Carisma a +4 (punteggio 18: «increase it to +4») e il file non sarebbe piu' quello degli
            // aumenti applicati a mano. L'investitura e' un passo della ricetta (pulsante «Investibile»)
            equipment: c.equipment.map(e => (e.name === 'Magic Wand (1st-Rank Spell)' ? { ...e, wand: { spellId: qaSpellId('Force Barrage') } }
                : e.name === "Troubadour's Cap" ? { ...e, worn: true, invested: false } : e)),
        }),
        effective: ["Garuda's Squall"],
        check: c => {
            // FA1: Garuda's Squall (feat: «Whenever you critically hit using a bow, you apply the weapon's critical specialization effect»): l'Arco Lungo lo ha, il Pugnale no
            const bow = getWeapons().find(w => w.name === 'Longbow')!;
            const dagger = getWeapons().find(w => w.name === 'Dagger')!;
            expect(hasGrantedCriticalSpecialization(c, buildPredicateWeapon(c, bow, undefined))).toBe(true);
            expect(hasGrantedCriticalSpecialization(c, buildPredicateWeapon(c, dagger, undefined))).toBe(false);
            const strike = getEquippedStrikeItems(c, getWeapons()).find(i => (i as unknown as { weaponData: { name: string } }).weaponData.name === 'Longbow')!;
            const line = getStrikeLine(c, strike, { language: 'it', t: k => k });
            expect(line.critSpecEnabled).toBe(true);
            // gruppo arco, Player Core: «If the target is adjacent to a surface, it pins the target to that surface»; Atletica CD 10 per liberarsi
            expect(line.critSpecEffect).toBe("Se il bersaglio è adiacente a una superficie, il proiettile lo inchioda: è Immobilizzato finché non spende un'azione Interagire con una prova di Atletica CD 10 per liberarsi.");
            expect(line.displayName).toBe('Arco Lungo');
            expect(line.damageText).toBe('1d8 perforante');
            // FL-13: l'INT sale di modificatore al 5° livello: da 16 (+3) a 18 (+4) = 1 posto; al 4° nessuno (aumenti applicati a mano, +2 fino a 18)
            const intScore = (upTo: number) => {
                let s = 10;
                const raise = () => { s += s >= 18 ? 1 : 2; };
                const b = c.abilityBoosts;
                [...b.ancestry, ...b.background, b.class, ...b.free].filter(a => a === 'int').forEach(raise);
                for (let lvl = 5; lvl <= upTo; lvl += 5) (b.levelUp[lvl] ?? []).filter(a => a === 'int').forEach(raise);
                return s;
            };
            expect(intScore(4)).toBe(16);
            expect(intScore(5)).toBe(18);
            expect(c.abilityScores.int).toBe(18);
            expect(getIntBonusSkillSlots(c, 5)).toBe(1);
            expect(getIntBonusSkillSlots(c, 4)).toBe(0);
            expect(c.intBonusSkills?.[5] ?? []).toEqual([]);
            // FL-12: la Sapienza libera «Scuola di Prova» si legge «Sapienza (Scuola di Prova)» (preposizione minuscola)
            expect(getLoreLabel(normalizeIntBonusPick('Scuola di Prova'), 'it')).toBe('Sapienza (Scuola di Prova)');
            // FL-9: il Cappello del Trovatore concede Ipnotizzare (CD 37) e Spruzzo Prismatico (CD 35) solo da INVESTITO (passo della ricetta: pulsante «Investibile»)
            const capEntry = c.equipment.find(e => e.name === "Troubadour's Cap")!;
            expect([capEntry.worn, !!capEntry.invested]).toEqual([true, false]);
            expect(getItemGrantedSpellEntries(c).filter(e => e.itemName === "Troubadour's Cap")).toEqual([]);
            const invested = toggleItemInvestment(c, itemKey(capEntry));
            expect(invested.status).toBe('toggled');
            const worn = (invested as { character: Character }).character;
            // «When you invest the cap, you either increase your Charisma modifier by 1 or increase it to +4, whichever would give you a higher value» (cap, Treasure Vault)
            expect(worn.abilityScores.cha).toBe(18);
            expect(c.abilityScores.cha).toBe(12);
            const cap = getItemGrantedSpellEntries(worn).filter(e => e.itemName === "Troubadour's Cap");
            const capNote = 'Attivazione: Ipnotizzare (CD 37) una volta ogni ora, Spruzzo Prismatico (CD 35) una volta al giorno (finché investito)';
            expect(cap.map(e => e.noteIt)).toEqual([capNote, capNote]);
            expect(cap.map(e => getItemRowStats(c, e.itemId, e.spellId)?.dc)).toEqual([37, 35]);
            // FA5: pagina incantesimi della stampa, sezione degli oggetti, in italiano: i nomi lunghi (> 24 caratteri) stanno su una riga loro, una sola per oggetto
            const lines = buildSpellPageLines(getSpellPrintData(worn), 'it');
            const at = lines.findIndex(l => l.kind === 'heading' && l.id === 'items');
            expect(at).toBeGreaterThan(-1);
            const itemLines = lines.slice(at + 1);
            const summary = itemLines.map(l => (l.kind === 'item-name' ? `N:${l.item}` : l.kind === 'item-stats' ? `S:${l.item}:${l.dc}` : l.kind === 'spell' ? `P:${l.name}` : l.kind)).join(' | ');
            // soglia: ITEM_NOTE_MAX_CHARS = 24 caratteri (printSpellPage.ts). «Berretto del Trovatore» (22) ha i numeri propri: righe `item-stats`, una per incantesimo
            const itNames = ['Bacchetta Magica (Incantesimo di 1° Grado)', 'Bacchetta delle Palle di Fuoco Fumanti (Incantesimo di Grado 3)', 'Berretto del Trovatore', 'Vischio Primordiale (Superiore)'];
            expect(itNames.map(n => n.length > 24)).toEqual([true, true, false, true]);
            expect(summary).toBe([
                'stats',
                'N:Bacchetta Magica (Incantesimo di 1° Grado)', 'P:Raffica di Forza',
                'N:Bacchetta delle Palle di Fuoco Fumanti (Incantesimo di Grado 3)', 'P:Palla di Fuoco',
                'S:Berretto del Trovatore:37', 'P:Ipnotizzare', 'S:Berretto del Trovatore:35', 'P:Spruzzo Prismatico',
                'N:Vischio Primordiale (Superiore)', 'P:Arma Runica', 'P:Corpo Runico', 'P:Unione Vegetale', 'P:Campo di Vita',
            ].join(' | '));
        },
    },
    // ------------------------------------------------------------------ FB1, FB2 (e FL-4), 3T3 (Progetti): Alchimista con bomba e progetti di artigianato finiti
    {
        file: 'O3S3-alchimista-bomba-progetti-L5', no: 502, name: 'QA3 Alchimista bombe L5', cls: 'Alchemist', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'O3 S3 (FB1, FB2, 3T3): Alchimista 5° con Fuoco dell\'Alchimista (Inferiore) in mano (nessuna runa) e due progetti di artigianato FINITI (la runa Flaming e la bomba), da ritirare',
        items: [{ name: "Alchemist's Fire (Lesser)", kind: 'weapon', hands: 1 }],
        // Progetti di artigianato (`character.crafting.projects`): il nome e' quello del catalogo in inglese (il progetto salva il nome nella lingua del giorno in cui parte, e
        // `findCraftingProjectItem` legge sia l'inglese sia l'italiano); targetValue e progress sono in mo×10 (sp): Flaming 500 mo = 5000 sp a 50 sp al giorno (addestrato: 5 mo) = 100 giorni;
        // la bomba Inferiore 3 mo = 30 sp, 1 giorno
        patch: () => ({
            crafting: {
                dailyItems: [],
                projects: [
                    { id: 'project_qa3_flaming', name: 'Flaming', targetValue: 5000, progress: 5000, daysSpent: 100, isFinished: true },
                    { id: 'project_qa3_bomba', name: "Alchemist's Fire (Lesser)", targetValue: 30, progress: 30, daysSpent: 1, isFinished: true },
                ],
            },
        }),
        check: c => {
            const bomb = getWeapons().find(w => w.name === "Alchemist's Fire (Lesser)") as unknown as { id: string; group: string; damage: string; damageType: string; bombPersistent: { number: number; faces: number | null; type: string }; bombSplash: number; nameIt: string };
            // Player Core, «Alchemical Bombs»: Fuoco dell'Alchimista (Inferiore): 1d8 fuoco, 1 fuoco persistente, 1 fuoco da schizzo
            expect([bomb.group, bomb.damage, bomb.damageType, bomb.bombPersistent.number, bomb.bombPersistent.type, bomb.bombSplash]).toEqual(['bomb', '1d8', 'fire', 1, 'fire', 1]);
            expect(bomb.nameIt).toBe("Fuoco dell'Alchimista (Inferiore)");
            // FL-4 (corretto dal branch claude/fix-qa-ondata3-cc6917, riga 4 di docs/report/fix-qa-ondata3.md): le righe del persistente e dello schizzo portano il nome ITALIANO
            // dell'oggetto, senza «persistente» / «schizzo» che il pulsante dice gia'
            const own = getBombOwnModifiers(c, bomb as never);
            expect(own.map(m => m.sourceIt)).toEqual(["Fuoco dell'Alchimista (Inferiore)", "Fuoco dell'Alchimista (Inferiore)"]);
            expect(own.map(m => m.source)).toEqual(["Alchemist's Fire (Lesser)", "Alchemist's Fire (Lesser)"]);
            const entry = c.equipment.find(e => e.name === "Alchemist's Fire (Lesser)")!;
            expect(entry.wielded).toEqual({ hands: 1 });
            expect(entry.runes ?? {}).toEqual({});
            // Riga della scheda senza rune: 1d8 fuoco (la ricetta sceglie poi «Poderosa» dalla UI: il danno deve restare 1d8, regola dei manuali: una bomba non ha rune)
            const strikeOf = (x: Character) => getEquippedStrikeItems(x, getWeapons()).find(i => (i as unknown as { weaponData: { name: string } }).weaponData.name === "Alchemist's Fire (Lesser)")!;
            const plain = getStrikeLine(c, strikeOf(c), { language: 'it', t: k => k });
            expect(plain.damageText).toBe('1d8 fuoco');
            const runed = { ...c, equipment: c.equipment.map(e => (e.name === "Alchemist's Fire (Lesser)" ? { ...e, runes: { strikingRune: 'striking' } as never } : e)) } as Character;
            expect(getStrikeLine(runed, strikeOf(runed), { language: 'it', t: k => k }).damageText).toBe('1d8 fuoco');
            // FB1: «Ritira» (completeCraftingProject, la stessa funzione del pannello) toglie il progetto e mette UNA voce nello zaino; l'oro non cambia
            const catalog = getCraftingFormulaItems();
            const afterRune = completeCraftingProject(c, 'project_qa3_flaming', catalog)!;
            expect(afterRune.crafting!.projects.map(p => p.id)).toEqual(['project_qa3_bomba']);
            expect(afterRune.equipment).toHaveLength(c.equipment.length + 1);
            const runeEntry = afterRune.equipment[afterRune.equipment.length - 1];
            expect(runeEntry.name).toBe('Flaming');
            expect(afterRune.currency).toEqual(c.currency);
            const afterBomb = completeCraftingProject(afterRune, 'project_qa3_bomba', catalog)!;
            expect(afterBomb.crafting!.projects).toEqual([]);
            const bombEntry = afterBomb.equipment[afterBomb.equipment.length - 1];
            expect(bombEntry.id).toBe(bomb.id);
            expect(bombEntry.wielded).toBeUndefined(); // fuori dalle mani: nello zaino
            expect(afterBomb.equipment.filter(e => e.id === bomb.id)).toHaveLength(2);
            // il catalogo italiano della runa: «Infuocata» (equipment.it.json)
            expect(getGear().find(g => g.name === 'Flaming')?.nameIt).toBe('Infuocata');
        },
    },
    // ------------------------------------------------------------------ FB4 (FL-11): Forma Angelica, tratto «Empireo»
    {
        file: 'O3S3-chierico-forma-angelica-L13', no: 503, name: 'QA3 Chierico Forma Angelica L13', cls: 'Cleric', level: 13, classKey: 'wis', specialization: 'doctrine_cloistered',
        note: 'O3 S3 (FB4 FL-11): Chierico 13° con Forma Angelica (grado 7) preparata: la linguetta «Forma» propone le varianti con il tratto «Empireo»',
        spells: { prepared: { 7: ['Angel Form'] } },
        check: c => {
            // Forma Angelica e' un incantesimo di 7° rango (Player Core 2); un Chierico di 13° ha slot di 7° rango (Player Core: tabella degli slot: 4 slot di rango 7 dal 13°)
            expect(getSpells().find(s => s.name === 'Angel Form')?.rank).toBe(7);
            expect(c.spellcasting?.spellSlots?.[7]?.max).toBeGreaterThan(0);
            expect(maxBattleFormRank(c)).toBe(7);
            expect(hasBattleFormTab(c)).toBe(true);
            const family = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Angel Form')!;
            expect(family.sources).toEqual(['spell']);
            // le varianti col tratto «empyrean» (Deva Monadico / Deva Movanico); la variante senza scelta ha «holy, angel»
            const rank7 = (d: (typeof family.forms)[number]) => getBattleFormAtRank(d, 7, {}).traits;
            const withEmpyrean = family.forms.filter(d => rank7(d).includes('empyrean')).map(d => d.name).sort();
            expect(withEmpyrean).toEqual(['Angel Form (Monadic Deva)', 'Angel Form (Movanic Deva)']);
            const tIt = (k: string) => (itStrings as Record<string, string>)[k] ?? k;
            expect(localizeTrait('empyrean', 'it', tIt, true)).toBe('Empireo');
            expect(rank7(family.forms.find(d => d.name === 'Angel Form (Movanic Deva)')!).map(t => localizeTrait(t, 'it', tIt, true))).toEqual(['Angelo', 'Empireo']);
            expect(getBattleFormNameIt(family.forms.find(d => d.name === 'Angel Form (Movanic Deva)')!)).toBe('Forma Angelica (Deva Movanico)');
            expect(getBattleFormNameIt(family.forms.find(d => d.name === 'Angel Form (Monadic Deva)')!)).toBe('Forma Angelica (Deva Monadico)');
            // la terza variante (scelta dell'angelo) ha «Sacro, Angelo»: non e' quella dell'Empireo
            expect(getBattleFormAtRank(family.forms.find(d => d.name === 'Angel Form')!, 7, { 'angel-form': 'balisse' }).traits.map(t => localizeTrait(t, 'it', tIt, true))).toEqual(['Sacro', 'Angelo']);
            expect(family.forms.map(d => d.legacy)).toEqual([true, true, true]);
            expect(tIt('battleForm.legacy')).toBe('legacy');
        },
    },
];
