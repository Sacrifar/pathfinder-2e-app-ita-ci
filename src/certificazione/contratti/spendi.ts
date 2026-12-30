/**
 * L'azione «spendi» (contratto K5): porta un PG in uno stato di gioco avviato, deterministico dal seme. Sta fuori da `stato.ts` perché
 * la esegue `banco/sessione.ts`, che `stato.ts` importa già attraverso gli strati.
 *
 * Il resto del seme diviso 3 dà il modo:
 * - 1: tutto speso, PF a 0;
 * - 2: almeno un uso di ogni risorsa, ma non tutti dove ce n'è più di uno, e pochi PF persi (restano sopra il massimo dei livelli bassi);
 * - 0: come il 2, ma con circa metà dei PF e senza Risucchiato, che da solo cambia il massimo e la strada dei PF messi da parte.
 */
import { getConditions } from '../../data';
import type { Character } from '../../types';
import { COMPANION_SOURCES } from '../../utils/companionIds';
import { healCompanion, resolveCompanion } from '../../utils/animalCompanion';
import { startRaging } from '../../utils/barbarianRage';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { hasClassFeatureOf } from '../../utils/classFeatureOf';
import { drawCard, remainingCards } from '../../utils/criticalDeck';
import { activateEffect } from '../../utils/effectActivation';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { getSuggestedEffects } from '../../utils/effectSuggestions';
import { characterHasEffectiveFeatId } from '../../utils/featIdMatch';
import { innateRowKey, spendInnateUse } from '../../utils/innateRows';
import { getVersatileVialsRemaining, spendVersatileVial } from '../../utils/investigatorVials';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';
import { increaseCurseboundValue } from '../../utils/oracleCurse';
import { calculateCompanionStats, calculateFamiliarStats, changeFamiliarHp, isAnimalCompanionPet, isFamiliarPet } from '../../utils/petStats';
import { castPreparedSlot, getPreparableSpellIds, getVisiblePreparedSlots, isPreparedCaster, prepareSpellInSlot } from '../../utils/preparedSlots';
import { applyPoisonWeapon, clearPoisonWeapon, getPoisonWeaponRemaining, getStratagemAllies, hasInspiredStratagem, MAX_STRATAGEM_ALLIES,
    setStratagemAllies, setStratagemUsed } from '../../utils/rogueDailyResources';
import { getAvailableDebilitations, getMaxDebilitations, toggleDebilitation } from '../../utils/rogueDebilitations';
import { addBuffToCharacter, addConditionToCharacter, applyHpChange } from '../../utils/sheetCharacterActions';
import { armBarSpellshape, consumeArmedSpellshape, getAvailableBarSpellshapes } from '../../utils/spellshapeBar';
import { consumeRestrictedSlotOf, findArchetypeEntry, toggleArchetypeSlotOf } from '../../utils/spellsPanelState';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { mulberry32 } from '../banco/seme';

/** Chi non è una classe con quella risorsa non ha il comando nella UI: la riga innata a volontà o di rango 0 non si spende (SpellsPanel). */
export const innatoSpendibile = (r: { spellId: string; uses: number; maxUses: number; itemGrantKey?: string }) =>
    !r.itemGrantKey && r.maxUses > 0 && r.maxUses < 999 && getSpellByStoredId(r.spellId)?.rank !== 0;

// Una condizione applicata da spendi può far comparire un bonus di talento.
// La carta e il bonus manuale restano nello stato, la proiezione dipende dalla fonte.
export const daTalento = (b: Character['buffs'][number]) => b.id.startsWith('feat:') && b.source?.startsWith('feat:');

export function spendi(c: Character, seme: number): Character {
    const sorte = mulberry32(seme);
    const tutto = seme % 3 === 1, aMeta = seme % 3 === 0;
    /** Quanti usi spendere di `max`: tutti, oppure da 1 a max - 1 (1 se ce n'è uno solo) */
    const quanti = (max: number) => tutto ? max : Math.min(max, 1 + Math.floor(sorte() * Math.max(1, max - 1)));
    const scegli = <T>(elenco: readonly T[]) => elenco[Math.floor(sorte() * elenco.length)];
    /** Ripete un comando della UI. Un comando che non cambia nulla è finito prima del previsto: lo vede la verifica della spesa. */
    const ripeti = (n: number, comando: (pg: Character) => Character | undefined) => {
        for (let i = 0; i < n; i++) c = comando(c) ?? c;
    };

    // Effetti, condizioni e bonus prima delle risorse: possono cambiare i massimi.
    const suggeriti = getSuggestedEffects(c);
    if (suggeriti.length) {
        const { def } = scegli(suggeriti);
        const scelte = defaultEffectChoices(def, effectChoiceFacts(c));
        c = activateEffect(c, createActiveEffect(def, 'banco-effetto', { rank: defaultEffectRank(def), choices: scelte }));
    }
    // Pulsante della classe, o interruttore nel pannello situazionale con la sola Dedizione.
    if (hasClassFeatureOf(c, 'Barbarian') || characterHasEffectiveFeatId(c, 'barbarian-dedication')) c = startRaging(c);
    c = addBuffToCharacter(c, { id: 'banco-bonus', name: 'Bonus del banco', bonus: 1, type: 'circumstance', selector: 'perception', duration: 3 });
    // I PF a zero precedono Morente. Senza zero PF Morente non si può avere.
    if (tutto) c = applyHpChange(c, { current: 0 }, 'damage');
    for (const condizione of getConditions().filter(x => x.isValued)) {
        if (condizione.name === 'Dying' && !tutto || condizione.name === 'Drained' && aMeta) continue;
        c = addConditionToCharacter(c, condizione, tutto ? 1 + Math.floor(sorte() * 2) : 1) ?? c;
    }
    c = salva(c);
    if (aMeta) c = applyHpChange(c, { current: Math.floor(c.hitPoints.max * (0.4 + sorte() * 0.2)) }, 'damage');
    else if (!tutto) c = applyHpChange(c, { current: c.hitPoints.current - 1 - Math.floor(sorte() * c.level) }, 'damage');
    // Scrittura diretta anche nel pannello dei PF: quelli temporanei non hanno un massimo.
    c = applyHpChange(c, { current: c.hitPoints.current, temporary: 1 + Math.floor(sorte() * 9) });

    // SpellsPanel scrive slot e punti sul posto. Gli altri blocchi hanno un comando.
    const formule = getAvailableBarSpellshapes(c);
    if (formule.length) {
        c = consumeArmedSpellshape(armBarSpellshape(c, scegli(formule).id));
        c = armBarSpellshape(c, scegli(formule).id);
    }
    const armata = c.armedSpellshape;
    for (const [chiave, slot] of Object.entries(c.spellcasting?.spellSlots ?? {})) {
        const rango = Number(chiave);
        let n = quanti(slot.max - slot.used);
        if (isPreparedCaster(c)) {
            const magia = getPreparableSpellIds(c).map(getSpellByStoredId).find(s => s && s.rank > 0 && s.rank <= rango);
            for (const [i, posto] of getVisiblePreparedSlots(c, rango).entries()) {
                if (!n) break;
                if (!posto.spellId && magia) c = prepareSpellInSlot(c, rango, i, magia.id, magia.rank);
                const lanciato = castPreparedSlot(c, rango, i);
                if (lanciato !== c) n--;
                c = lanciato;
            }
        }
        ripeti(n, pg => {
            const magie = pg.spellcasting!;
            const s = magie.spellSlots[rango];
            return { ...pg, spellcasting: { ...magie, spellSlots: { ...magie.spellSlots, [rango]: { ...s, used: s.used + 1 } } } };
        });
    }
    for (const [i, s] of (c.spellcasting?.restrictedSlots ?? []).entries()) ripeti(quanti(s.max - s.used), pg => consumeRestrictedSlotOf(pg, i));
    const voci = [c.spellcasting?.archetypeEntry, ...c.spellcasting?.archetypeEntries ?? [], c.spellcasting?.apparitionEntry];
    for (const voce of voci) for (const [rango, s] of Object.entries(voce?.spellSlots ?? {})) {
        ripeti(quanti(s.max - s.used), pg => toggleArchetypeSlotOf(pg, findArchetypeEntry(pg, voce!.archetypeSlug)!, Number(rango), true));
    }
    const punti = c.spellcasting?.focusPool?.current ?? 0;
    if (punti) ripeti(quanti(punti), pg => {
        const magie = pg.spellcasting!, focus = magie.focusPool!;
        return { ...pg, spellcasting: { ...magie, focusPool: { ...focus, current: focus.current - 1 } } };
    });
    for (const riga of c.spellcasting?.innateSpells ?? []) {
        if (!innatoSpendibile(riga)) continue;
        const attuale = c.spellcasting!.innateSpells!.find(r => innateRowKey(r) === innateRowKey(riga))!;
        if (attuale.uses === riga.uses) ripeti(quanti(riga.uses), pg => ({ ...pg, spellcasting: { ...pg.spellcasting!,
            innateSpells: spendInnateUse(pg.spellcasting!.innateSpells!, innateRowKey(riga)) } }));
    }
    for (const e of getItemGrantedSpellEntries(c)) {
        if (e.castItemKey && e.castsLeft) ripeti(quanti(e.castsLeft), pg => spendItemGrantedSpell(pg, e.castItemKey!, e.spellId));
    }
    // Uno slot lanciato consuma la formula pronta. Resta armata quella scelta dopo l'ultimo lancio.
    if (armata && !c.armedSpellshape) c = armBarSpellshape(c, armata);

    // ResourcesPanel: aggiunge la risorsa scritta a mano e scala le altre sul posto.
    c = { ...c, customResources: [...c.customResources ?? [], { id: 'banco-risorsa', name: 'Risorsa del banco', max: 3, current: 3, frequency: 'daily' }] };
    for (const r of c.customResources ?? []) ripeti(quanti(r.current), pg => ({ ...pg,
        customResources: pg.customResources!.map(x => x.id === r.id && x.current > 0 ? { ...x, current: x.current - 1 } : x) }));

    const veleni = quanti(getPoisonWeaponRemaining(c));
    ripeti(veleni, pg => applyPoisonWeapon(clearPoisonWeapon(pg)));
    if (hasInspiredStratagem(c)) {
        c = setStratagemAllies(c, MAX_STRATAGEM_ALLIES);
        c = setStratagemUsed(c, quanti(getStratagemAllies(c)));
    }
    for (const d of getAvailableDebilitations(c).slice(0, quanti(getMaxDebilitations(c)))) c = { ...c, rogueDebilitations: toggleDebilitation(c, d.id) };
    ripeti(quanti(getVersatileVialsRemaining(c)), spendVersatileVial);
    c = increaseCurseboundValue(c);

    // PetsPanel: compagni di classe con un comando, gli altri con la stessa scrittura della scheda.
    for (const fonte of COMPANION_SOURCES) {
        const pf = resolveCompanion(c, fonte)?.hitPoints;
        if (pf) c = { ...c, ...healCompanion(c, fonte, -quanti(pf.current)) };
    }
    if (c.pets?.length) c = { ...c, pets: c.pets.map(p => {
        if (isFamiliarPet(p)) return changeFamiliarHp(p, c, -quanti(calculateFamiliarStats(p, c).hitPoints.current));
        const pf = isAnimalCompanionPet(p) && !p.data.classSource ? calculateCompanionStats(p, c)?.hitPoints : undefined;
        if (!pf || !isAnimalCompanionPet(p)) return p;
        return { ...p, data: { ...p.data, hitPoints: { current: pf.current - quanti(pf.current), max: pf.max } } };
    }) };
    if (c.shieldState && c.equippedShield) {
        c = { ...c, shieldState: { ...c.shieldState, raised: false, currentHp: c.shieldState.currentHp - quanti(c.shieldState.currentHp) } };
    }

    // Mazzo dei critici: stessa scrittura di useCriticalDeckSheet. Le carte uscite restano anche quando il tavolo spegne l'opzione.
    for (const mazzo of ['hit', 'fumble'] as const) {
        ripeti(quanti(remainingCards(c.criticalDeck, mazzo)), pg => ({ ...pg, criticalDeck: drawCard(pg.criticalDeck, mazzo, sorte).state }));
    }

    // Vendita divisa dall'esito ignoto: `deliverSale` la scrive sul venditore e aspetta la rete, che qui non c'è.
    c = { ...c, pendingSale: { saleId: 'banco-vendita', code: 'BANCO001', fromUid: 'banco-io', fromName: c.name,
        shares: [{ uid: 'banco-altro', name: 'Compagno del banco', copper: 12 }], lines: [{ key: 'banco-oggetto', label: 'Oggetto del banco', quantity: 1 }],
        sellerCp: 13, totalCp: 25, retry: tutto ? 'refused' : 'attempted' } };

    return salva({ ...c, heroPoints: tutto ? 0 : 2, xp: 100 + Math.floor(sorte() * 800),
        currency: { cp: Math.floor(sorte() * 10), sp: Math.floor(sorte() * 10), gp: tutto ? 0 : 1 + Math.floor(sorte() * 50), pp: 0 } });
}
