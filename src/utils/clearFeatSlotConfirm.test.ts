import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getClassIdByName } from '../data/classMetadata';
import { ancestries } from '../data';
import { getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { ensureCommanderShieldBlock } from './commanderSimpleFeats';
import { applyFeatSelection, clearFeatSlotType } from './featSelection';
import { characterAtLevel } from './characterAtLevel';
import { parseGrantedItems } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { applyHeritageFeat } from './heritageFeatChoices';
import { buildClearSlotConfirmMessage, pickerSlotType, summarizeClearSlot } from './clearFeatSlotConfirm';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (featId: string, level: number, slotType: CharacterFeat['slotType'], extra: Partial<CharacterFeat> = {}): CharacterFeat => ({
    featId, level, source: 'class', slotType, ...extra,
});
const withFeats = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), feats });
const isDedication = (id: string) => id.endsWith('-dedication');

const tpl = (d: Record<string, string>) => ({
    one: d['feats.clearConfirmOne'], many: d['feats.clearConfirm'],
    sharedOne: d['feats.clearConfirmSharedOne'], sharedMany: d['feats.clearConfirmSharedMany'],
    dedication: d['feats.clearConfirmDedication'], ask: d['feats.clearConfirmAsk'],
});
const names: Record<string, string> = { 'rogue-dedication': 'Dedizione del Ladro', x: 'Colpo X', y: 'Colpo Y' };

describe('summarizeClearSlot', () => {
    it('counts only the slot feats, with sorted unique levels', () => {
        const c = withFeats([
            feat('a', 6, 'archetype'), feat('b', 2, 'archetype'), feat('c', 4, 'archetype'), feat('d', 4, 'archetype'),
            feat('x', 2, 'class'),
        ]);
        expect(summarizeClearSlot(c, 'archetype', isDedication)).toEqual({
            count: 4, levels: [2, 4, 6], hasDedication: false,
            feats: [{ featId: 'b', level: 2 }, { featId: 'c', level: 4 }, { featId: 'd', level: 4 }, { featId: 'a', level: 6 }],
        });
    });

    it('flags a Dedication, also when it is a bonus feat granted by a removed feat', () => {
        const c = withFeats([
            feat('multitalented', 9, 'ancestry'),
            feat('wizard-dedication', 9, undefined, { source: 'bonus', grantedBy: 'multitalented' }),
        ]);
        expect(summarizeClearSlot(c, 'ancestry', isDedication).hasDedication).toBe(true);
        expect(summarizeClearSlot(withFeats([feat('wizard-dedication', 2, 'class')]), 'archetype', isDedication).count).toBe(0);
    });

    it('is empty without a character', () => {
        expect(summarizeClearSlot(undefined, 'class')).toEqual({ count: 0, levels: [], hasDedication: false, feats: [] });
    });
});

describe('buildClearSlotConfirmMessage', () => {
    const c = withFeats([
        feat('rogue-dedication', 2, 'archetype'), feat('x', 4, 'archetype'), feat('y', 6, 'archetype'),
    ]);
    const summary = summarizeClearSlot(c, 'archetype', isDedication);

    it('Italian plural with levels and Dedication warning', () => {
        expect(buildClearSlotConfirmMessage(summary, tpl(itDict as Record<string, string>), id => names[id] ?? id)).toBe(
            'Svuota non libera solo questo slot: rimuove tutti i 3 talenti di questo tipo, a ogni livello (L2, L4, L6). '
            + 'Verranno rimossi: L2 Dedizione del Ladro, L4 Colpo X, L6 Colpo Y. '
            + 'Perdi anche una Dedizione di archetipo e i talenti concessi solo da quella Dedizione. Continuare?');
    });

    it('English plural with levels and Dedication warning', () => {
        expect(buildClearSlotConfirmMessage(summary, tpl(en as Record<string, string>), id => names[id] ?? id)).toBe(
            'Clear does not free just this slot: it removes all 3 feats of this type, at every level (L2, L4, L6). '
            + 'These will be removed: L2 Dedizione del Ladro, L4 Colpo X, L6 Colpo Y. '
            + 'You also lose an archetype Dedication and any feats granted by that Dedication alone. Continue?');
    });

    it('singular, no Dedication: no explanation, the feat is named', () => {
        const one = summarizeClearSlot(withFeats([feat('x', 4, 'skill')]), 'skill', isDedication);
        expect(buildClearSlotConfirmMessage(one, tpl(itDict as Record<string, string>), id => names[id] ?? id)).toBe('Svuota rimuove il talento di questo tipo: L4 Colpo X. Continuare?');
        expect(buildClearSlotConfirmMessage(one, tpl(en as Record<string, string>), id => names[id] ?? id)).toBe('Clear removes the feat of this type: L4 Colpo X. Continue?');
    });

    it('without getName the stored id is shown', () => {
        const one = summarizeClearSlot(withFeats([feat('x', 4, 'skill')]), 'skill', isDedication);
        expect(buildClearSlotConfirmMessage(one, { one: '{list}', many: '', dedication: '' })).toBe('L4 x');
    });

    it('una copia coperta da un’altra fonte libera solo il posto, in entrambe le lingue', () => {
        const shared = summarizeClearSlot(withFeats([
            feat('shield-block', 3, 'general', { source: 'general' }), feat('viking-weapon-familiarity', 4, 'class'),
        ]), 'general');
        expect(buildClearSlotConfirmMessage(shared, tpl(itDict), () => 'Parare con lo Scudo')).toBe(
            'Svuota libera il posto di L3 Parare con lo Scudo. Il talento resta concesso da un’altra fonte. Continuare?');
        expect(buildClearSlotConfirmMessage(shared, tpl(en), () => 'Shield Block')).toBe(
            'Clear frees the slot for L3 Shield Block. Another source still grants the feat. Continue?');
    });

    it('più posti, con una concessione precedente già salvata e la copia manuale futura', () => {
        const c = withFeats([
            feat('viking-shieldbearer', 1, 'ancestry'),
            feat('shield-block', 1, 'ancestry', { source: 'bonus', grantedBy: 'viking-shieldbearer' }),
            feat(getFeatById('shield-block')!.rawId!, 3, 'general', { source: 'general' }),
            feat('fleet', 7, 'general', { source: 'general' }),
        ]);
        const summary = summarizeClearSlot(c, 'general');
        const name = (id: string) => getFeatById(id)!.name;
        expect(buildClearSlotConfirmMessage(summary, tpl(en), name)).toMatch(/Other sources still grant the following feats: Shield Block\. Continue\?$/);
        expect(clearFeatSlotType(c, 'general')!.feats).toEqual(c.feats.slice(0, 2));
    });
});

// Free grants occupy no slot (B599): "Clear" of the skill picker names and removes only the feat the player picked.
describe('Clear skill slot of a Commander with Deceptive Tactics', () => {
    const commander = () => ensureCommanderShieldBlock({
        ...createEmptyCharacter(), classId: getClassIdByName('Commander')!, level: 4,
        feats: [feat('deceptive-tactics', 2, 'class'), feat('assurance', 2, 'skill', { source: 'skill' as CharacterFeat['source'] })],
    });

    it('the summary lists only the picked skill feat, not Lengthy Diversion', () => {
        const c = commander();
        expect(c.feats.some(f => f.featId === 'lengthy-diversion' && f.slotType === 'skill')).toBe(true);
        const s = summarizeClearSlot(c, 'skill', isDedication);
        expect(s.count).toBe(1);
        expect(s.feats).toEqual([{ featId: 'assurance', level: 2 }]);
    });

    it('clearFeatSlotType removes the picked feat and keeps Lengthy Diversion', () => {
        const next = clearFeatSlotType(commander(), 'skill')!;
        expect(next.feats.some(f => f.featId === 'assurance')).toBe(false);
        expect(next.feats.some(f => f.featId === 'lengthy-diversion')).toBe(true);
        expect(next.feats.some(f => f.featId === 'deceptive-tactics')).toBe(true);
    });

    it('with only the granted feat in the slot type there is nothing to clear', () => {
        const c = commander();
        const onlyGranted = { ...c, feats: c.feats.filter(f => f.featId !== 'assurance') };
        expect(summarizeClearSlot(onlyGranted, 'skill', isDedication).count).toBe(0);
        expect(clearFeatSlotType(onlyGranted, 'skill')).toBeNull();
    });
});

// Alias (slug + Foundry _id) e concessioni a catena: un talento scelto è salvato col rawId, ma grantedBy delle concessioni
// create da applyGrantedFeats è lo slug. «Svuota» deve toglierle e contarle comunque.
describe('Clear: concessioni con grantedBy slug o a catena', () => {
    const multitalented = getFeatById('multitalented');

    it('la dedica salvata col rawId toglie anche il talento concesso (grantedBy slug) e il riepilogo lo conta', () => {
        expect(multitalented?.rawId).toBeTruthy();
        expect(multitalented!.rawId).not.toBe(multitalented!.id);
        const c = withFeats([
            feat(multitalented!.rawId!, 9, 'ancestry'),
            feat('wizard-dedication', 9, undefined, { source: 'bonus', grantedBy: multitalented!.id }),
        ]);
        expect(summarizeClearSlot(c, 'ancestry', isDedication).hasDedication).toBe(true);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(next.feats.some(f => f.featId === 'wizard-dedication')).toBe(false);
        expect(next.feats.some(f => f.featId === multitalented!.rawId)).toBe(false);
    });

    it('lo stesso caso con featId slug resta verde', () => {
        const c = withFeats([
            feat(multitalented!.id, 9, 'ancestry'),
            feat('wizard-dedication', 9, undefined, { source: 'bonus', grantedBy: multitalented!.id }),
        ]);
        expect(summarizeClearSlot(c, 'ancestry', isDedication).hasDedication).toBe(true);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(next.feats.some(f => f.featId === 'wizard-dedication')).toBe(false);
    });

    it('catena A (nello slot) → B (concesso da A) → C (concesso da B): toglie A, B e C', () => {
        const c = withFeats([
            feat('a', 2, 'ancestry'),
            feat('b', 2, 'ancestry', { source: 'bonus', grantedBy: 'a' }),
            feat('c-dedication', 2, undefined, { source: 'bonus', grantedBy: 'b' }),
            feat('keep', 4, 'class'),
        ]);
        const s = summarizeClearSlot(c, 'ancestry', isDedication);
        expect(s.count).toBe(1);
        expect(s.hasDedication).toBe(true); // C è una dedica concessa al secondo livello
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(next.feats.map(f => f.featId)).toEqual(['keep']);
    });

    it('un talento concesso da un talento che NON sta nello slot svuotato resta', () => {
        const c = withFeats([
            feat('a', 2, 'ancestry'),
            feat('other', 2, 'class'),
            feat('granted-by-other', 2, 'ancestry', { source: 'bonus', grantedBy: 'other' }),
        ]);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(next.feats.map(f => f.featId)).toEqual(['other', 'granted-by-other']);
    });
});

// B611: Alchemical Scholar (ancestry) e Munitions Crafter (class) concedono entrambi Alchemical Crafting. Esiste una sola
// voce (grantedBy = il primo genitore): «Svuota» di un tipo non deve toglierla finché l'altro genitore resta.
describe('Clear: talento concesso da due genitori (B611)', () => {
    const byName = (name: string) => getFeats().find(f => f.name === name)!;
    const pick = (ch: Character, name: string, slotType: 'ancestry' | 'class') => {
        const f = byName(name);
        return applyFeatSelection(ch, { feat: f, source: slotType, slotType, level: 1, grantedItems: parseGrantedItems(f) }, 0)!;
    };
    const base = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), level: 1 }) as Character;
    const crafting = byName('Alchemical Crafting');
    const hasX = (c: Character) => c.feats.some(f => f.featId === crafting.id || f.featId === crafting.rawId);
    const names = (c: Character) => chosenFeats(c.feats).map(f => getFeatById(f.featId)?.name ?? f.featId).sort();
    const both = () => pick(pick(base(), 'Alchemical Scholar', 'ancestry'), 'Munitions Crafter', 'class');

    it('premessa: una sola voce, con grantedBy del primo genitore', () => {
        const c = both();
        expect(c.feats.filter(f => f.featId === crafting.id || f.featId === crafting.rawId)).toHaveLength(1);
        expect(c.feats.find(f => f.featId === crafting.id)?.grantedBy).toBe(byName('Alchemical Scholar').id);
    });

    it('«Svuota ancestry» toglie A, lascia X e B; il riepilogo non conta X', () => {
        const c = both();
        const s = summarizeClearSlot(c, 'ancestry', id => getFeatById(id)?.name === 'Alchemical Crafting');
        expect(s.count).toBe(1);
        expect(s.hasDedication).toBe(false);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(names(next)).toEqual(['Alchemical Crafting', 'Munitions Crafter']);
    });

    it('«Svuota class» con A ancora presente: X resta', () => {
        const next = clearFeatSlotType(both(), 'class')!;
        expect(names(next)).toEqual(['Alchemical Crafting', 'Alchemical Scholar']);
    });

    it('svuotati uno dopo l\'altro (ancestry poi class, e viceversa): X sparisce con l\'ultimo genitore', () => {
        const a = clearFeatSlotType(clearFeatSlotType(both(), 'ancestry')!, 'class')!;
        expect(hasX(a)).toBe(false);
        expect(a.feats.filter(f => f.slotType === 'ancestry' || f.slotType === 'class')).toHaveLength(0);
        const b = clearFeatSlotType(clearFeatSlotType(both(), 'class')!, 'ancestry')!;
        expect(hasX(b)).toBe(false);
    });

    it('con un solo genitore (nessun altro lo concede) X sparisce con lui', () => {
        const c = pick(base(), 'Alchemical Scholar', 'ancestry');
        expect(hasX(c)).toBe(true);
        expect(hasX(clearFeatSlotType(c, 'ancestry')!)).toBe(false);
    });

    it('i test esistenti: un talento di un solo genitore e dati sconosciuti restano come prima', () => {
        const c = withFeats([feat('zz-unknown', 2, 'ancestry'), feat('zz-child', 2, 'ancestry', { source: 'bonus', grantedBy: 'zz-unknown' })]);
        expect(clearFeatSlotType(c, 'ancestry')!.feats).toEqual([]);
    });

    // Genitori a livelli diversi: X, riassegnato a B, prende livello, slot e collegamento di B (come una concessione nuova)
    describe('genitori a livelli diversi', () => {
        const pickAt = (ch: Character, name: string, slotType: 'ancestry' | 'class', level: number, extra: Partial<CharacterFeat> = {}) => {
            const f = byName(name);
            const next = applyFeatSelection(ch, { feat: f, source: slotType, slotType, level, grantedItems: parseGrantedItems(f) }, 0)!;
            if (!extra.planChoiceId) return next;
            return { ...next, feats: next.feats.map(e => (e.featId === (f.rawId || f.id) ? { ...e, ...extra } : e)) };
        };
        const staggered = () => pickAt(pickAt({ ...base(), level: 5 }, 'Alchemical Scholar', 'ancestry', 1), 'Munitions Crafter', 'class', 5);
        const xEntry = (c: Character) => c.feats.find(f => f.featId === crafting.id || f.featId === crafting.rawId)!;

        it('«Svuota ancestry»: X passa a livello 5, slot class, grantedBy B; a livello 3 non è attivo, a 5 torna', () => {
            const c = staggered();
            expect(xEntry(c).level).toBe(1);
            const next = clearFeatSlotType(c, 'ancestry')!;
            const x = xEntry(next);
            expect(x.grantedBy).toBe(byName('Munitions Crafter').id);
            expect(x.level).toBe(5);
            expect(x.slotType).toBe('class');
            const atThree = characterAtLevel(next, 3);
            expect(atThree.feats.some(f => f.featId === crafting.id || f.featId === crafting.rawId)).toBe(false);
            expect(characterAtLevel(next, 5).feats.some(f => f.featId === crafting.id || f.featId === crafting.rawId)).toBe(true);
        });

        it('X riassegnato prende choiceParentId (planChoiceId) di B e perde quello di A', () => {
            const c = pickAt(staggered(), 'Munitions Crafter', 'class', 5, { planChoiceId: 'mc-key' });
            const withOld = { ...c, feats: c.feats.map(f => (f === xEntry(c) ? { ...f, choiceParentId: 'as-key' } : f)) };
            const next = clearFeatSlotType(withOld, 'ancestry')!;
            expect(xEntry(next).choiceParentId).toBe('mc-key');
            // senza planChoiceId sul genitore superstite: nessun collegamento ereditato dal genitore tolto
            const noKey = clearFeatSlotType(staggered(), 'ancestry')!;
            expect(xEntry(noKey).choiceParentId).toBeUndefined();
        });

        it('con B che resta, «Svuota class» poi X sparisce solo con l\'ultimo genitore (livelli diversi)', () => {
            const a = clearFeatSlotType(clearFeatSlotType(staggered(), 'ancestry')!, 'class')!;
            expect(hasX(a)).toBe(false);
        });

        // Correttivo 2, punto 2: un figlio Z concesso da X segue X quando X cambia genitore
        it('catena: A (ancestry L1) e B (class L5) concedono X, X concede Z: «Svuota ancestry» porta Z a L5, slot di X', () => {
            const c = pickAt(staggered(), 'Munitions Crafter', 'class', 5, { planChoiceId: 'mc-key' });
            const x = xEntry(c);
            const zId = byName('Quick Draw').id; // un talento reale: il ricalcolo scarta le concessioni di id sconosciuto
            const withZ = { ...c, feats: [...c.feats, feat(zId, 1, 'ancestry', { source: 'bonus', grantedBy: crafting.id, choiceParentId: 'as-key' })] };
            const next = clearFeatSlotType(withZ, 'ancestry')!;
            const z = next.feats.find(f => f.featId === zId)!;
            expect(xEntry(next).level).toBe(5);
            expect(x.level).toBe(1);
            expect(z).toMatchObject({ level: 5, slotType: 'class', grantedBy: crafting.id, choiceParentId: 'mc-key' });
            // ... e sparisce con X quando l'ultimo genitore se ne va
            expect(clearFeatSlotType(next, 'class')!.feats.some(f => f.featId === zId || f.featId === crafting.id)).toBe(false);
        });

        // Correttivo 3, punto 2: la stessa catena nella sostituzione di slot (keepSharedGrants)
        it('sostituzione di A: X passa a B e il nipote Z (concesso da X) lo segue (livello, slot, choiceParentId)', () => {
            const c = pickAt(staggered(), 'Munitions Crafter', 'class', 5, { planChoiceId: 'mc-key' });
            const zId = byName('Quick Draw').id;
            const withZ = { ...c, feats: [...c.feats, feat(zId, 1, 'ancestry', { source: 'bonus', grantedBy: crafting.id, choiceParentId: 'as-key' })] };
            const next = applyFeatSelection(withZ, { feat: byName('Fleet'), source: 'ancestry', slotType: 'ancestry', level: 1 }, 0)!;
            expect(xEntry(next)).toMatchObject({ level: 5, slotType: 'class', grantedBy: byName('Munitions Crafter').id, choiceParentId: 'mc-key' });
            expect(next.feats.find(f => f.featId === zId)).toMatchObject({ level: 5, slotType: 'class', grantedBy: crafting.id, choiceParentId: 'mc-key' });
            // ... e con B tolto dopo, X e Z se ne vanno insieme
            const gone = clearFeatSlotType(next, 'class')!;
            expect(gone.feats.some(f => f.featId === zId || f.featId === crafting.id)).toBe(false);
        });
    });

    // Correttivo 2, punto 1: il superstite copre solo le copie che concede
    describe('copie dello stesso talento', () => {
        const sage = (): Character => ({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), level: 2,
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, // le voci in prova stanno anche nel posto d'archetipo
            ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id,
            heritageId: getHeritages().find(h => h.name === 'Sage Jotunborn')!.id,
        }) as Character;
        // Il Lore del retaggio Sage Jotunborn (source 'heritage') è un'altra cosa: lo rigenera il ricalcolo
        const loreCopies = (c: Character) => c.feats.filter(f => f.featId === 'additional-lore' && f.source === 'bonus');

        it('Jotunborn Lore concede 2 Additional Lore, Eagle Knight Dedication ne concede 1: «Svuota ancestry» ne lascia UNA, di Eagle Knight', () => {
            const jl = byName('Jotunborn Lore');
            const ek = byName('Eagle Knight Dedication');
            const c1 = applyFeatSelection(sage(), { feat: jl, source: 'ancestry', slotType: 'ancestry', level: 1, grantedItems: parseGrantedItems(jl) }, 0)!;
            expect(loreCopies(c1)).toHaveLength(2);
            const c = applyFeatSelection(c1, { feat: ek, source: 'general', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(ek) }, 0)!;
            expect(loreCopies(c)).toHaveLength(3); // Additional Lore è ripetibile: Eagle Knight ha la sua
            const next = clearFeatSlotType(c, 'ancestry')!;
            expect(loreCopies(next)).toHaveLength(1);
            expect(loreCopies(next)[0]).toMatchObject({ source: 'bonus', grantedBy: ek.id, level: 2, slotType: 'archetype' });
            // scheda salvata quando Eagle Knight non riceveva la sua copia: ne eredita una di Jotunborn Lore
            const legacy = { ...c, feats: c.feats.filter(f => !(f.featId === 'additional-lore' && f.grantedBy === ek.id)) };
            const handed = clearFeatSlotType(legacy, 'ancestry')!;
            expect(loreCopies(handed)).toHaveLength(1);
            expect(loreCopies(handed)[0]).toMatchObject({ grantedBy: ek.id, level: 2, slotType: 'archetype' });
        });

        // Correttivo 3, punto 1: la copia che resta prende il Lore fissato dal genitore superstite, non quello del genitore tolto
        it('la copia di Additional Lore che resta ha il Lore di Eagle Knight (Politics), non quello scelto per Jotunborn Lore', () => {
            const jl = byName('Jotunborn Lore');
            const ek = byName('Eagle Knight Dedication');
            const c1 = applyFeatSelection(sage(), { feat: jl, source: 'ancestry', slotType: 'ancestry', level: 1, grantedItems: parseGrantedItems(jl) }, 0)!;
            const picked = { ...c1, feats: c1.feats.map(f => (f.featId === 'additional-lore' && f.source === 'bonus' ? { ...f, choices: ['Jotunborn'], choiceMap: { lore: 'Jotunborn' } } : f)) };
            const c = applyFeatSelection(picked, { feat: ek, source: 'general', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(ek) }, 0)!;
            const next = clearFeatSlotType(c, 'ancestry')!;
            expect(loreCopies(next)).toHaveLength(1);
            expect(loreCopies(next)[0]).toMatchObject({ grantedBy: ek.id, choices: ['Politics'], choiceMap: { lore: 'Politics' } });
            // senza scelta fatta, la copia che resta riceve comunque il Lore fissato
            const bare = clearFeatSlotType(applyFeatSelection(c1, { feat: ek, source: 'general', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(ek) }, 0)!, 'ancestry')!;
            expect(loreCopies(bare)[0]).toMatchObject({ grantedBy: ek.id, choices: ['Politics'], choiceMap: { lore: 'Politics' } });
        });

        it('un talento ripetibile in due slot (stesso slug): svuotare uno slot non salva la copia di quel genitore', () => {
            const r = byName('Settlement Scholastics');
            const c = withFeats([
                feat(r.id, 4, 'archetype'), feat(r.id, 6, 'class'),
                feat('additional-lore', 4, 'archetype', { source: 'bonus', grantedBy: r.id }),
                feat('additional-lore', 6, 'class', { source: 'bonus', grantedBy: r.id }),
            ]);
            const next = clearFeatSlotType(c, 'archetype')!;
            expect(loreCopies(next)).toHaveLength(1);
            expect(loreCopies(next)[0]).toMatchObject({ level: 6, slotType: 'class', grantedBy: r.id });
        });
    });

    // Correttivo 2, punto 3: sostituire A nel suo slot non toglie X se B lo concede ancora
    describe('sostituzione di A nel suo slot', () => {
        const replaceAncestry = (ch: Character) => applyFeatSelection(ch, { feat: byName('Fleet'), source: 'ancestry', slotType: 'ancestry', level: 1 }, 0)!;

        it('X resta, riassegnato a B (livello, slot, grantedBy)', () => {
            const next = replaceAncestry(both());
            const x = next.feats.filter(f => f.featId === crafting.id || f.featId === crafting.rawId);
            expect(x).toHaveLength(1);
            expect(x[0]).toMatchObject({ grantedBy: byName('Munitions Crafter').id, level: 1, slotType: 'class' });
            expect(next.feats.some(f => f.featId === byName('Alchemical Scholar').rawId || f.featId === byName('Alchemical Scholar').id)).toBe(false);
        });

        it('con un solo genitore X sparisce con la sostituzione (come prima)', () => {
            const next = replaceAncestry(pick(base(), 'Alchemical Scholar', 'ancestry'));
            expect(hasX(next)).toBe(false);
        });

        // Verso un talento DIVERSO che concede X (Scholar's Inheritance): una sola copia, di un genitore che c'è davvero
        it('se il nuovo talento (diverso) concede X lo stesso, resta una sola copia', () => {
            const si = byName("Scholar's Inheritance");
            expect(parseGrantedItems(si).length).toBeGreaterThan(0);
            const next = applyFeatSelection(both(), { feat: si, source: 'ancestry', slotType: 'ancestry', level: 1, grantedItems: parseGrantedItems(si) }, 0)!;
            const x = next.feats.filter(f => f.featId === crafting.id || f.featId === crafting.rawId);
            expect(x).toHaveLength(1);
            expect([si.id, byName('Munitions Crafter').id]).toContain(x[0].grantedBy);
            expect(next.feats.some(f => f.featId === byName('Alchemical Scholar').rawId || f.featId === byName('Alchemical Scholar').id)).toBe(false);
            // tolti tutti e due i genitori, X sparisce
            expect(hasX(clearFeatSlotType(clearFeatSlotType(next, 'ancestry')!, 'class')!)).toBe(false);
        });
    });
});

// Come FL-A2: le voci del retaggio e la Dedizione imposta da un archetipo di classe non si cambiano da quel selettore («Seleziona»
// e' bloccato), quindi «Svuota» non le tocca e non le annuncia.
describe('Clear: le voci che non si cambiano da quel selettore restano', () => {
    const named = (name: string) => getFeats().find(f => f.name === name)!;
    const slugs = (c: Character) => c.feats.map(f => getFeatById(f.featId)?.id ?? f.featId);
    const entryOf = (c: Character, slug: string) => c.feats.find(f => (getFeatById(f.featId)?.id ?? f.featId) === slug);
    const listed = (c: Character, slotType: CharacterFeat['slotType']) => summarizeClearSlot(c, slotType).feats.map(f => getFeatById(f.featId)?.id ?? f.featId);
    const take = (c: Character, slug: string, slotType: 'ancestry' | 'class', level: number) =>
        applyFeatSelection(c, { feat: getFeatById(slug)!, source: slotType, slotType, level }, 0)!;

    /** Chierico del Credo Marziale: la Dedizione del Battle Harbinger e' imposta al 2° nel posto di classe, con una sua scelta fatta */
    const harbinger = (): Character => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_battle_creed', level: 4,
        } as Character);
        return {
            ...c, feats: c.feats.map(f => (getFeatById(f.featId)?.id === 'battle-harbinger-dedication'
                ? { ...f, choices: ['scelta'], choiceMap: { prova: 'scelta' } } : f)),
        };
    };

    it('la Dedizione imposta resta com\'era (con la sua scelta) e il riepilogo nomina solo il talento preso a mano', () => {
        const c = take(harbinger(), 'reach-spell', 'class', 4);
        expect(entryOf(c, 'battle-harbinger-dedication')?.grantedBy).toMatch(/^class-archetype:/);
        expect(listed(c, 'class')).toEqual(['reach-spell']);
        const next = clearFeatSlotType(c, 'class')!;
        expect(slugs(next)).not.toContain('reach-spell');
        expect(entryOf(next, 'battle-harbinger-dedication')).toEqual(entryOf(c, 'battle-harbinger-dedication'));
    });

    it('con il livello sotto quello della concessione la Dedizione imposta resta (invariante del builder)', () => {
        const c = { ...take(harbinger(), 'reach-spell', 'class', 4), level: 1 };
        expect(entryOf(clearFeatSlotType(c, 'class')!, 'battle-harbinger-dedication')?.choices).toEqual(['scelta']);
    });

    it('se nel posto c\'e\' solo la Dedizione imposta non c\'e\' niente da svuotare', () => {
        expect(listed(harbinger(), 'class')).toEqual([]);
        expect(clearFeatSlotType(harbinger(), 'class')).toBeNull();
    });

    it('il talento dato dal retaggio resta con la sua scelta', () => {
        const sage = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
            ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id,
            heritageId: getHeritages().find(h => h.name === 'Sage Jotunborn')!.id,
        } as Character);
        const lore = (c: Character) => c.feats.find(f => f.source === 'heritage' && getFeatById(f.featId)?.id === 'additional-lore');
        const withLore = { ...sage, feats: sage.feats.map(f => (f === lore(sage) ? { ...f, choices: ['Storia'], choiceMap: { lore: 'Storia' } } : f)) };
        const c = take(withLore, named('Jotunborn Lore').id, 'ancestry', 5);
        expect(listed(c, 'ancestry')).toEqual([named('Jotunborn Lore').id]);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(slugs(next)).not.toContain(named('Jotunborn Lore').id);
        expect(lore(next)?.choices).toEqual(['Storia']);
    });

    it('il talento scelto col retaggio resta: si cambia dalla riga del retaggio, non dai posti di stirpe', () => {
        const heritageId = getHeritages().find(h => h.name === 'Versatile Human')!.id;
        const human = recalculateCharacter(applyHeritageFeat({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, heritageId, feats: [],
        } as Character, heritageId, 'toughness'));
        const c = take(human, 'natural-ambition', 'ancestry', 1);
        expect(listed(c, 'ancestry')).toEqual(['natural-ambition']);
        const next = clearFeatSlotType(c, 'ancestry')!;
        expect(slugs(next)).not.toContain('natural-ambition');
        expect(entryOf(next, 'toughness')?.source).toBe('heritage');
    });
});

describe('pickerSlotType', () => {
    it('archetype picker uses the archetype slot, the others their category', () => {
        expect(pickerSlotType('class', true)).toBe('archetype');
        expect(pickerSlotType('class', false)).toBe('class');
        expect(pickerSlotType('skill', undefined)).toBe('skill');
    });
});
