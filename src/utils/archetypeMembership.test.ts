import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { createEmptyCharacter, type CharacterFeat } from '../types/character';
import type { CustomFeat } from '../types/customPack';
import {
    ARCHETYPE_ENTRY_FEATS, findIrregularDedications, isFeatOfArchetype,
    recalculateDedicationTracking, removeDedicationAndArchetypeFeats, updateDedicationTrackingOnAdd,
} from './archetypeDedication';
import { recalculateCharacter } from './characterRecalculator';
import { emptyCustomClass } from './customClass';
import { getCustomPack, setCustomPack } from './customPack';
import { getRequiredDedications } from './dedicationRequirements';
import { isFeatAvailableForCharacter } from './featAvailability';
import { removeFeat } from './featActions';
import { getChoiceOptions } from './featChoiceOptions';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { checkSlotFeatPrerequisites, getPrerequisiteCharacter, getSlotFeats } from './featOffers';
import { getEffectiveFeats } from './featSlotUsage';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const pick = (name: string, level: number, raw = false): CharacterFeat => ({
    featId: raw ? feat(name).rawId! : feat(name).id, source: 'class', slotType: 'class', level,
});
const fighter = (...feats: CharacterFeat[]) => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, feats,
});
const names = (feats: CharacterFeat[]) => feats.map(f => getFeatById(f.featId)!.name);
const remove = removeDedicationAndArchetypeFeats;

describe('appartenenza e piano delle Dedizioni', () => {
    it.each([
        ['Ghost', 'Ghost Hunter', 'Ghost Strike'],
        ['Magaambyan Attendant', 'Halcyon Speaker', 'Dualistic Synergy'],
        ['Familiar Master', 'Scion of Domora', "Guardian's Embrace"],
        ['Snarecrafter', 'Trapsmith', 'Recycled Cogwheels'],
        // Knights of Lastwall p. 79 e World Guide p. 47 indicano Lastwall Sentry, anche se la cartella è diversa.
        ['Ghoul', 'Lastwall Sentry', 'Grave Sight'],
        ['Undead Slayer', 'Lastwall Sentry', 'Necromantic Resistance'],
    ])('tolta %s resta il talento di %s (%s)', (other, owner, talent) => {
        for (const raw of [false, true]) {
            const a = pick(other + ' Dedication', 2, raw);
            const b = pick(owner + ' Dedication', Math.max(4, feat(owner + ' Dedication').level), !raw);
            const child = pick(talent, Math.max(8, feat(talent).level), raw);
            const sheet = fighter(a, b, child);
            expect.soft(remove(sheet, a.featId).character.feats).toContainEqual(child);
            expect.soft(remove(sheet, b.featId).character.feats).not.toContainEqual(child);
            expect.soft(isFeatAvailableForCharacter(recalculateDedicationTracking(fighter(a)), feat(talent), 20).reason)
                .toBe('missing-dedication');
        }
    });

    it('distingue la versione di Undead Slayer', () => {
        const d = pick('Undead Slayer Dedication', 2);
        const child = pick('Necromantic Resistance (Undead Slayer)', 4);
        expect(remove(fighter(d, child), d.featId).character.feats).toEqual([]);
    });

    it.each([['Psychic', 'Psychic Duelist'], ['Magaambyan Attendant', 'Halcyon Speaker']])(
        'con %s da completare il selettore non anticipa la Dedizione di %s', (first, next) => {
            const character = recalculateDedicationTracking(fighter(pick(first + ' Dedication', 2)));
            const d = feat(next + ' Dedication');
            const list = (level: number) => getSlotFeats(getFeats(), { character, level, archetypeOnly: true, category: 'class' });
            expect(list(d.level - 2).includes(d)).toBe(false);
            expect(list(d.level).includes(d)).toBe(true);
        });

    it('le scelte filtrate per Ghost escludono Ghost Strike', () => {
        const options = getChoiceOptions({ type: 'feat', prompt: '', flag: 'pick', filter: { archetype: 'ghost' } });
        expect(options).not.toContain('ghost-strike');
    });

    it('riapertura corregge il conteggio e l’avviso per la Dedizione successiva senza perdere prese', () => {
        const c = fighter(pick('Ghost Dedication', 2), pick('Ghost Hunter Dedication', 4, true),
            pick('Ghost Strike', 8, true), pick('Peer Beyond', 10), pick('Rogue Dedication', 12));
        const opened = prepareStoredCharacter({ ...c, archetypeDedications: {
            ghost: { dedicationLevel: 2, featsCount: 3 }, 'ghost hunter': { dedicationLevel: 4, featsCount: 1 },
        } });
        expect(names(opened.feats)).toEqual(expect.arrayContaining(names(c.feats)));
        expect.soft(opened.archetypeDedications?.ghost.featsCount).toBe(1);
        expect.soft(opened.archetypeDedications?.['ghost hunter'].featsCount).toBe(3);
        expect(findIrregularDedications(opened).find(w => w.archetypeName === 'rogue')?.constraints)
            .toMatchObject([{ archetypeName: 'ghost', remainingFeatsNeeded: 2 }]);
    });

    it.each([
        ['Celebrity', 'Dandy', 'Perfect Pitch'], ['Acrobat', 'Gladiator', 'Tempo Shift'],
        ['Rogue', 'Investigator', 'Skill Mastery'], ['Rogue', 'Swashbuckler', 'Evasiveness'],
        ['Wizard', 'Druid', "Storyteller's Mask"], ['Celebrity', 'Acrobat', 'More Real Than Real'],
    ])('%s e %s contano %s una volta e lo perdono solo all’ultima rimozione', (one, two, talent) => {
        for (const [first, second] of [[one, two], [two, one]]) {
            const a = pick(first + ' Dedication', 2, true);
            const b = pick(second + ' Dedication', 4);
            const child = pick(talent, feat(talent).level, true);
            const c = recalculateDedicationTracking(fighter(b, child, a));
            expect.soft(c.archetypeDedications![first.toLowerCase()].featsCount).toBe(2);
            expect.soft(c.archetypeDedications![second.toLowerCase()].featsCount).toBe(1);
            for (const [drop, keep] of [[a, b], [b, a]]) {
                const result = remove(c, drop.featId);
                expect.soft(result.removedFeatIds).not.toContain(child.featId);
                expect.soft(result.character.feats).toContainEqual(child);
                expect.soft(Object.values(result.character.archetypeDedications!)[0].featsCount).toBe(2);
                expect.soft(remove(result.character, keep.featId).character.feats).toEqual([]);
            }
        }
    });

    it('al 1° conserva Skill Mastery nel piano anche con Archetipo Gratuito spento, al 20° torna in gioco', () => {
        const rogue = pick('Rogue Dedication', 2);
        const investigator = { ...pick('Investigator Dedication', 4), slotType: 'archetype' as const };
        const child = pick('Skill Mastery', 8);
        const c = fighter(rogue, investigator, child);
        const low = recalculateCharacter({ ...c, level: 1, variantRules: { ...c.variantRules, freeArchetype: false } });
        const remaining = remove(low, rogue.featId).character;
        expect(names(remaining.feats)).toContain('Skill Mastery');
        const high = recalculateCharacter({ ...remaining, level: 20 });
        expect(high.archetypeDedications?.investigator).toBeUndefined();
        expect(names(getEffectiveFeats(high))).not.toContain('Skill Mastery');
        const on = recalculateCharacter({ ...high, variantRules: { ...high.variantRules, freeArchetype: true } });
        expect(names(getEffectiveFeats(on))).toContain('Skill Mastery');
        expect(on.archetypeDedications?.investigator.featsCount).toBe(2);
    });

    it('tolta Vigilante, It Was Me All Along! segue Alter Ego concessa da Social Purview', () => {
        for (const raw of [false, true]) {
            const vigilante = pick('Vigilante Dedication', 2, raw);
            const social = feat('Social Purview');
            const shared = pick('It Was Me All Along!', 14, raw);
            const solo = pick('Change of Face', 6, raw);
            const choose = (...others: CharacterFeat[]) => applyFeatSelection(fighter(vigilante, ...others, solo, shared), {
                feat: social, level: 4, source: 'class', slotType: 'class', choices: { feat: 'alter-ego-dedication' },
                grantedItems: parseGrantedItems(social),
            }, 0)!;
            const c = choose();
            expect(names(getEffectiveFeats(c))).toContain('Alter Ego Dedication');
            const low = prepareStoredCharacter(structuredClone({ ...c, level: 1 }));
            expect(names(low.feats)).toContain('It Was Me All Along!');
            expect(names(getEffectiveFeats(low))).not.toContain('It Was Me All Along!');
            for (const sheet of [c, low, recalculateCharacter({ ...low, level: 20 })]) {
                const result = remove(sheet, vigilante.featId);
                const high = recalculateCharacter({ ...result.character, level: 20 });
                expect.soft(names(high.feats)).not.toContain('It Was Me All Along!');
                expect.soft(result.removedFeatIds.map(id => getFeatById(id)?.name)).toEqual(expect.arrayContaining([
                    'Vigilante Dedication', 'Social Purview', 'Alter Ego Dedication', 'It Was Me All Along!',
                ]));
                expect(names(high.feats)).toContain('Change of Face');
                expect(names(getEffectiveFeats(high))).not.toContain('Change of Face');
            }
            const manual = choose(pick('Alter Ego Dedication', 2, !raw));
            const granted = { ...pick('Alter Ego Dedication', 6, !raw), source: 'bonus' as const, grantedBy: 'other' };
            for (const independent of [manual, { ...c, feats: [...c.feats, granted] }]) {
                const kept = remove(independent, vigilante.featId).character;
                expect(names(getEffectiveFeats(kept))).toContain('It Was Me All Along!');
                expect(kept.archetypeDedications?.['alter ego'].featsCount).toBe(3);
            }
        }
    });

    const orders = <T,>(list: T[]): T[][] => list.length < 2 ? [list]
        : list.flatMap((item, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [item, ...rest]));

    it('Vigilante e Alter Ego concessa allo stesso livello: la rimozione non dipende dall’ordine delle voci', () => {
        const social = feat('Social Purview');
        for (const raw of [false, true]) {
            const variantRules = { ...createEmptyCharacter().variantRules, freeArchetype: true };
            const vigilante = pick('Vigilante Dedication', 2, raw);
            const start = applyFeatSelection({ ...fighter(vigilante, pick('It Was Me All Along!', 14, raw)), variantRules }, {
                feat: social, level: 4, source: 'class', slotType: 'class', choices: { feat: 'alter-ego-dedication' },
                grantedItems: parseGrantedItems(social),
            }, 0)!;
            // Al 2° Acrobat prende il posto di Vigilante, ripresa poi al 4° nel posto d'archetipo.
            const again = { ...pick('Vigilante Dedication', 4, raw), slotType: 'archetype' as const };
            const planned = start.feats.filter(f => f.featId !== vigilante.featId && f.featId !== 'shield-block'); // Shield Block è del Guerriero
            const feats = [...planned, pick('Acrobat Dedication', 2, raw), again];
            expect(feats.map(f => [getFeatById(f.featId)!.name, f.level])).toEqual(expect.arrayContaining([
                ['Alter Ego Dedication', 4], ['Vigilante Dedication', 4], ['Social Purview', 4], ['It Was Me All Along!', 14],
            ]));
            for (const order of orders(feats)) {
                const label = names(order).join(', ');
                const c = { ...start, feats: order };
                expect.soft(names(remove(c, again.featId).character.feats), label).toEqual(['Acrobat Dedication']);
                // Un'Alter Ego presa per conto suo regge il talento, ma non Social Purview.
                const own = { ...pick('Alter Ego Dedication', 4, !raw), level: 6 };
                expect.soft(names(remove({ ...c, feats: [own, ...order] }, again.featId).character.feats).sort(), label)
                    .toEqual(['Acrobat Dedication', 'Alter Ego Dedication', 'It Was Me All Along!']);
            }
            const c = recalculateCharacter({ ...start, feats });
            const low = prepareStoredCharacter(structuredClone(recalculateCharacter({ ...c, level: 1 })));
            for (const sheet of [c, prepareStoredCharacter(structuredClone(c)), low, recalculateCharacter({ ...low, level: 20 })]) {
                const left = names(recalculateCharacter({ ...remove(sheet, again.featId).character, level: 20 }).feats);
                expect.soft(left).toContain('Acrobat Dedication');
                for (const gone of ['Vigilante Dedication', 'Social Purview', 'Alter Ego Dedication', 'It Was Me All Along!']) {
                    expect.soft(left).not.toContain(gone);
                }
            }
        }
    });

    it('due Dedizioni allo stesso livello: il talento condiviso resta finché una delle due lo regge, in ogni ordine', () => {
        const rogue = pick('Rogue Dedication', 4);
        const investigator = { ...pick('Investigator Dedication', 4, true), slotType: 'archetype' as const };
        const child = pick('Skill Mastery', 8);
        for (const order of orders([rogue, investigator, child])) {
            for (const [drop, keep] of [[rogue, investigator], [investigator, rogue]]) {
                const left = remove(fighter(...order), drop.featId).character;
                expect.soft(left.feats).toEqual(order.filter(f => f !== drop));
                expect.soft(remove(left, keep.featId).character.feats).toEqual([]);
            }
        }
    });

    it('un talento solo aggiuntivo offerto da due Dedizioni resta se quella rimasta non è stata presa dopo, in ogni ordine', () => {
        for (const [one, two, talent] of [['Guerrilla', 'Poisoner', 'Blowgun Poisoner'], ['Martial Artist', 'Wild Mimic', 'Crane Stance']]) {
            for (const [first, second] of [[4, 4], [4, 6], [6, 4]]) for (const slotType of ['class', 'archetype'] as const) {
                const a = pick(one + ' Dedication', first);
                const b = { ...pick(two + ' Dedication', second, true), slotType: 'archetype' as const };
                const child = { ...pick(talent, 14), slotType };
                for (const order of orders([a, b, child])) for (const [drop, keep] of [[a, b], [b, a]]) {
                    const label = `${talent} ${slotType}: ${order.map(f => getFeatById(f.featId)!.name + ' ' + f.level).join(', ')} senza ${names([drop])[0]}`;
                    const sheet = recalculateCharacter(fighter(...order));
                    for (const c of [sheet, prepareStoredCharacter(structuredClone(sheet)), recalculateCharacter({ ...sheet, level: 1 })]) {
                        const left = remove(c, drop.featId).character;
                        const stays = keep.level <= drop.level;
                        expect.soft(names(left.feats).filter(n => n !== 'Shield Block').sort(), label)
                            .toEqual((stays ? [keep, child] : [keep]).map(f => getFeatById(f.featId)!.name).sort());
                        expect.soft(names(remove(left, keep.featId).character.feats).filter(n => n !== 'Shield Block'), label).toEqual([]);
                    }
                }
            }
        }
    });

    it('riesamina anche le Dedizioni concesse da una presa condivisa che esce al passaggio successivo', () => {
        // Synthetic grant links: Celebrity → Never Tire → Dandy, Perfect Pitch → Gladiator.
        const grant = (name: string, parent: string, level: number): CharacterFeat => ({
            featId: feat(name).rawId!, level, grantedBy: feat(parent).id, source: 'bonus',
        });
        const celebrity = pick('Celebrity Dedication', 2);
        const c = fighter(celebrity, pick('More Real Than Real', 18), grant('Gladiator Dedication', 'Perfect Pitch', 10),
            pick('Perfect Pitch', 10), grant('Dandy Dedication', 'Never Tire', 6), pick('Never Tire', 6));
        expect(names(remove(c, celebrity.featId).character.feats)).toEqual([]);
    });

    it('una Dedizione successiva alla presa non la protegge', () => {
        const a = pick('Rogue Dedication', 2);
        const b = pick('Investigator Dedication', 10);
        expect(remove(fighter(a, pick('Skill Mastery', 8), b), a.featId).character.feats).toEqual([b]);
    });

    it('il posto spento al 10° non può cancellare una presa dell’8° rimasta senza Dedizione', () => {
        const late = { ...pick('Investigator Dedication', 10), slotType: 'archetype' as const };
        const child = pick('Skill Mastery', 8);
        const c = fighter(late, child);
        const off = { ...c, variantRules: { ...c.variantRules, freeArchetype: false } };
        expect(remove(off, late.featId).character.feats).toEqual([child]);
    });

    it('anche in anteprima il livello prevale sull’ordine delle chiavi salvate', () => {
        const c = { ...fighter(pick('Rogue Dedication', 2), pick('Investigator Dedication', 4)), archetypeDedications: {
            investigator: { dedicationLevel: 4, featsCount: 1 }, rogue: { dedicationLevel: 2, featsCount: 1 },
        } };
        expect(updateDedicationTrackingOnAdd(c, feat('Skill Mastery'), 8).archetypeDedications?.rogue.featsCount).toBe(2);
    });

    it('Rimuovi dalla riga al 1°, riapertura e ritorno al 20° con l’altra Dedizione allo stesso livello del talento', () => {
        const rogue = pick('Rogue Dedication', 2, true);
        const child = pick('Skill Mastery', 8, true);
        const c = fighter(rogue, child, pick('Investigator Dedication', 8));
        const low = recalculateCharacter({ ...c, level: 1 });
        const next = removeFeat(low, { selectionType: null, selectionLevel: 2, selectionSlotIndex: 0, entryIndex: 0 }, rogue.featId)!;
        const opened = prepareStoredCharacter(structuredClone(next));
        expect(names(opened.feats)).toContain('Skill Mastery');
        expect(names(getEffectiveFeats(opened))).not.toContain('Skill Mastery');
        const high = recalculateCharacter({ ...opened, level: 20 });
        expect(names(getEffectiveFeats(high))).toContain('Skill Mastery');
        expect(high.archetypeDedications?.investigator.featsCount).toBe(2);
    });

    it('Echoing Fury appartiene al destino mitico senza avviso di Dedizione mancante', () => {
        expect(isFeatOfArchetype(feat('Echoing Fury'), 'timewracked')).toBe(true);
        expect(getUnmetDedicationFeats(fighter(pick('Echoing Fury', 16)))).toEqual([]);
    });

    const custom = (name: string, required?: string, trait?: string): CustomFeat => ({
        id: 'custom:' + name.toLowerCase().replace(/ /g, '-'), name, level: 8, actionType: 'passive',
        timesTakable: 1, traits: trait ? ['archetype', trait] : ['archetype'], effects: [], description: '',
        requirements: required ? [{ type: 'feat', featName: required }] : [],
    });

    describe('catena personale dopo un Additional Feat', () => {
        beforeEach(() => {
            const store = new Map<string, string>();
            vi.stubGlobal('localStorage', {
                getItem: (key: string) => store.get(key) ?? null,
                setItem: (key: string, value: string) => store.set(key, value),
            });
        });
        afterEach(() => { vi.unstubAllGlobals(); });

        const charge = 'Trampling Charge';
        const origin = 'Cavalier Dedication';
        const mammoth = 'Mammoth Lord Dedication';
        const first: CustomFeat = { ...custom('After Charge', charge), level: 14,
            effects: [{ kind: 'bonus', target: 'ac', bonusType: 'status', value: 1 }] };
        const last = { ...custom('After Stampede', first.name), level: 16 };
        const rogue = (...entries: CharacterFeat[]) => {
            const base = createEmptyCharacter();
            return recalculateCharacter({ ...base, classId: getClassIdByName('Rogue')!, level: 20,
                variantRules: { ...base.variantRules, freeArchetype: true }, feats: entries });
        };
        const bonus = (c: ReturnType<typeof rogue>) => c.buffs?.filter(b =>
            b.source?.startsWith('customPack:') && b.selector === 'ac').map(b => b.bonus) ?? [];
        const offered = (character: ReturnType<typeof rogue>, f: CustomFeat, archetypeOnly = true) =>
            getSlotFeats(getFeats(), { character, category: 'class', level: f.level, archetypeOnly,
                classId: archetypeOnly ? undefined : character.classId }).some(x => x.id === f.id);

        const aim = "Archer's Aim", archer = 'Archer Dedication', wrestler = 'Wrestler Dedication';
        const follow = (level: number, ...parents: string[]): CustomFeat => ({
            ...custom('Doppio Filo'), level, effects: first.effects,
            requirements: parents.map(featName => ({ type: 'feat', featName })),
        });
        type Sheet = ReturnType<typeof rogue>;
        const removeRow = (sheet: Sheet, name: string) => {
            const entryIndex = names(sheet.feats).indexOf(name);
            expect(entryIndex).toBeGreaterThanOrEqual(0);
            const entry = sheet.feats[entryIndex];
            return removeFeat(sheet, { selectionType: 'classFeat', selectionLevel: entry.level,
                selectionSlotIndex: 0, entryIndex }, entry.featId)!;
        };
        const roundTrip = (sheet: Sheet) => {
            const reopened = prepareStoredCharacter(structuredClone(sheet));
            const low = recalculateCharacter({ ...reopened, level: 1 });
            expect(bonus(low)).toEqual([]);
            return [sheet, reopened, recalculateCharacter({ ...low, level: 20 })];
        };
        const active = (sheet: Sheet, child: CustomFeat, owner: string, count: number) => {
            expect.soft(names(getEffectiveFeats(sheet))).toContain(child.name);
            expect.soft(getUnmetDedicationFeats(sheet)).toEqual([]);
            expect.soft(bonus(sheet)).toEqual([1]);
            expect.soft(sheet.archetypeDedications?.[owner]?.featsCount).toBe(count);
        };
        const withPack = (feats: CustomFeat[], run: () => void) => {
            const previous = getCustomPack();
            try {
                setCustomPack({ ...previous, feats });
                run();
            } finally {
                setCustomPack(previous);
            }
        };

        it('Doppio Filo completa Archer in entrambi gli ordini e non rende Dandy irregolare', () => {
            for (const parents of [[charge, aim], [aim, charge]]) {
                const child = follow(18, ...parents);
                withPack([child], () => {
                    for (const raw of [false, true]) {
                        const entries = [pick(mammoth, 4, raw), pick('Quick Mount', 6, raw), pick(charge, 12, raw),
                            pick(archer, 14, raw), pick(aim, 16, raw)];
                        const ready = rogue(...entries);
                        const choices = (archetype: string) => getChoiceOptions({
                            type: 'feat', prompt: '', flag: 'pick', filter: { archetype },
                        }, ready);
                        expect.soft(choices('archer')).toContain(child.id);
                        expect.soft(choices('mammoth lord')).toContain(child.id);
                        expect.soft(choices('cavalier')).not.toContain(child.id);
                        const dandy = 'Dandy Dedication';
                        entries.push(pick(child.name, 18));
                        for (const sheet of roundTrip(rogue(...entries.reverse()))) {
                            active(sheet, child, 'archer', 3);
                            expect.soft(sheet.archetypeDedications?.['mammoth lord'].featsCount).toBe(3);
                            expect.soft(isFeatAvailableForCharacter(sheet, feat(dandy), 20)).toEqual({ available: true });
                            expect.soft(findIrregularDedications(rogue(pick(dandy, 20, raw), ...sheet.feats))).toEqual([]);
                        }
                    }
                });
            }
        });

        it('Rimuovi Mammoth Lord conserva Doppio Filo per Archer', () => {
            const child = follow(14, charge, aim);
            withPack([child], () => {
                for (const raw of [false, true]) {
                    const c = rogue(pick(child.name, 14), pick(charge, 12, raw), pick(mammoth, 10, raw),
                        pick(aim, 8, raw), pick(archer, 2, raw));
                    for (const sheet of roundTrip(c)) {
                        const left = removeRow(sheet, mammoth);
                        expect(names(left.feats)).not.toContain(charge);
                        active(left, child, 'archer', 3);
                        expect(names(removeRow(left, archer).feats)).not.toContain(child.name);
                    }
                }
            });
        });

        it('Rimuovi una delle due offerte di Sneak Attacker trasferisce anche il seguito', () => {
            const child = follow(8, 'Sneak Attacker');
            withPack([child], () => {
                const assassin = 'Assassin Dedication', shadow = 'Verduran Shadow Dedication';
                for (const raw of [false, true]) for (const reverse of [false, true]) {
                    const entries = [pick(assassin, 2, raw), { ...pick(shadow, 2, raw), slotType: 'archetype' as const },
                        pick('Sneak Attacker', 6, raw), pick(child.name, 8)];
                    const c = recalculateCharacter({ ...fighter(...(reverse ? entries.reverse() : entries)),
                        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } });
                    for (const sheet of roundTrip(c)) for (const [drop, keep] of [[assassin, shadow], [shadow, assassin]]) {
                        const left = removeRow(sheet, drop);
                        expect(names(left.feats)).toContain('Sneak Attacker');
                        active(left, child, keep === shadow ? 'verduran shadow' : 'assassin', 3);
                        expect(names(removeRow(left, keep).feats)).not.toContain(child.name);
                    }
                }
            });
        });

        it('Rimuovi Mammoth Lord lascia il seguito a Cavalier preso al livello del seguito', () => {
            withPack([first], () => {
                for (const raw of [false, true]) {
                    const c = rogue({ ...pick(origin, 14, raw), slotType: 'archetype' }, pick(first.name, 14),
                        pick(charge, 12, raw), pick(mammoth, 4, raw));
                    for (const sheet of roundTrip(c)) {
                        const left = removeRow(sheet, mammoth);
                        expect(names(left.feats)).not.toContain(charge);
                        active(left, first, 'cavalier', 2);
                    }
                }
            });
        });

        it('Snagging Strike trasmette Wrestler solo se non è una presa nativa del Guerriero', () => {
            const strike = 'Snagging Strike', child = follow(10, strike);
            withPack([child], () => {
                for (const raw of [false, true]) for (const native of [false, true]) {
                    const build = native ? (...entries: CharacterFeat[]) => recalculateCharacter(fighter(...entries)) : rogue;
                    const rows = [pick(strike, 4, raw), pick(wrestler, 2, raw)];
                    const ready = build(...rows);
                    expect.soft(offered(ready, child, false)).toBe(!native);
                    expect.soft(isFeatAvailableForCharacter(ready, feat(child.name), 10).available).toBe(!native);
                    if (!native) expect(checkSlotFeatPrerequisites(feat(child.name), ready, getPrerequisiteCharacter(ready, 10)!).met).toBe(true);
                    for (const sheet of roundTrip(build(pick(child.name, 10), ...rows))) {
                        active(sheet, child, 'wrestler', native ? 1 : 3);
                        const left = removeRow(sheet, wrestler);
                        expect.soft(names(left.feats).includes(strike)).toBe(native);
                        expect.soft(names(left.feats).includes(child.name)).toBe(native);
                        expect.soft(bonus(left)).toEqual(native ? [1] : []);
                    }
                }
            });
        });

        it('catene casuali con due o tre Dedizioni, fino all’ultima rimozione', async () => {
            const routes = [
                { name: mammoth, key: 'mammoth lord', level: 4, parent: charge, at: 12 },
                { name: wrestler, key: 'wrestler', level: 2, parent: 'Snagging Strike', at: 6 },
                { name: archer, key: 'archer', level: 8, parent: aim, at: 10 },
            ];
            await fc.assert(fc.property(fc.shuffledSubarray(routes, { minLength: 2 }), fc.boolean(), fc.boolean(), (order, raw, reverse) => {
                const child = follow(14, ...order.map(r => r.parent));
                const tail = { ...custom('Ultimo passo', child.name), level: 16 };
                withPack([child, tail], () => {
                    const entries = order.flatMap(r => [pick(r.name, r.level, raw), pick(r.parent, r.at, !raw)]);
                    if (reverse) entries.reverse();
                    const ready = rogue(...entries);
                    expect(offered(ready, child)).toBe(true);
                    expect(offered(rogue(pick(child.name, 14), ...entries), tail)).toBe(true);
                    let sheet = rogue(pick(tail.name, 16), pick(child.name, 14), ...entries);
                    for (const [i, drop] of order.entries()) {
                        const remaining = order.slice(i);
                        for (const r of routes) {
                            // Archer's Aim declares Archer even when the Dedication is no longer owned.
                            const belongs = r.name === archer ? order.includes(r) : remaining.includes(r);
                            expect(isFeatOfArchetype(feat(child.name), r.key, { character: sheet })).toBe(belongs);
                            expect(isFeatOfArchetype(feat(tail.name), r.key, { character: sheet })).toBe(belongs);
                            expect(!!sheet.archetypeDedications?.[r.key]).toBe(remaining.includes(r));
                        }
                        const beforePick = rogue(...sheet.feats.filter(f => f.featId !== child.id && f.featId !== tail.id));
                        expect(isFeatAvailableForCharacter(beforePick, feat(child.name), child.level).available).toBe(true);
                        expect(getUnmetDedicationFeats(sheet)).toEqual([]);
                        expect(bonus(sheet)).toEqual([1]);
                        expect(names(getEffectiveFeats(sheet))).toContain(tail.name);
                        expect(Object.values(sheet.archetypeDedications!).reduce((sum, d) => sum + d.featsCount, 0))
                            .toBe(2 * remaining.length + 2);
                        sheet = removeRow(sheet, drop.name);
                    }
                    expect(names(sheet.feats)).not.toContain(child.name);
                    expect(names(sheet.feats)).not.toContain(tail.name);
                    expect(bonus(sheet)).toEqual([]);
                });
            }), { numRuns: 10, seed: 4202 });
        }, 30000);

        it.each(['class', 'archetype'] as const)('posto %s, riapertura, livello, conteggio e rimozione', slotType => {
            const previous = getCustomPack();
            try {
                setCustomPack({ ...previous, feats: [first, last] });
                for (const raw of [false, true]) {
                    const d = pick(mammoth, raw ? 4 : 2, raw);
                    const ride: CharacterFeat = { featId: 'ride', level: 2, source: 'skill', slotType: 'skill' };
                    const parent = { ...pick(charge, 12, raw), slotType };
                    const a = { ...pick(first.name, 14), slotType };
                    const b = { ...pick(last.name, 16), slotType };
                    const ready = rogue(ride, d, parent);
                    const archetypeOnly = slotType === 'archetype';
                    expect(names(getEffectiveFeats(ready))).toContain(charge);
                    for (const [sheet, f] of [[ready, first], [rogue(ride, d, parent, a), last]] as const) {
                        expect.soft(isFeatAvailableForCharacter(sheet, { ...feat(f.name) }, f.level)).toEqual({ available: true });
                        expect.soft(offered(sheet, f, archetypeOnly)).toBe(true);
                        expect.soft(checkSlotFeatPrerequisites(feat(f.name), sheet, getPrerequisiteCharacter(sheet, f.level)!,
                            { archetypeOnly, classId: archetypeOnly ? undefined : sheet.classId }).met).toBe(true);
                    }
                    // L'ordine salvato può essere l'inverso dell'ordine di presa.
                    const c = rogue(b, a, parent, d, ride);
                    const reopened = prepareStoredCharacter(structuredClone(c));
                    const low = recalculateCharacter({ ...reopened, level: 1 });
                    expect(names(low.feats)).toEqual(expect.arrayContaining([first.name, last.name, charge, mammoth]));
                    expect(bonus(low)).toEqual([]);
                    for (const sheet of [c, reopened, recalculateCharacter({ ...low, level: 20 })]) {
                        expect.soft(getUnmetDedicationFeats(sheet)).toEqual([]);
                        expect.soft(names(getEffectiveFeats(sheet))).toEqual(expect.arrayContaining([first.name, last.name]));
                        expect.soft(bonus(sheet)).toEqual([1]);
                        expect.soft(sheet.archetypeDedications?.['mammoth lord']?.featsCount).toBe(4);
                    }
                    for (const sheet of [c, low]) {
                        expect.soft(names(remove(sheet, d.featId).character.feats)
                            .filter(n => [first.name, last.name, charge, mammoth].includes(n))).toEqual([]);
                    }
                }
            } finally {
                setCustomPack(previous);
            }
        });

        it('anteprima e scelte per archetipo seguono la Carica, anche dopo averla tolta e rimessa', () => {
            const previous = getCustomPack();
            try {
                setCustomPack({ ...previous, feats: [first, last] });
                const parent = pick(charge, 12, true);
                const ready = rogue(pick(mammoth, 4), parent);
                const choices = (archetype: string) => getChoiceOptions({
                    type: 'feat', prompt: '', flag: 'pick', filter: { archetype },
                }, ready);
                expect.soft(choices('mammoth lord')).toContain(first.id);
                expect.soft(choices('cavalier')).not.toContain(first.id);
                // Una Dedizione da completare mostra in anteprima i propri talenti futuri.
                expect.soft(getSlotFeats([feat(first.name)], { character: ready, category: 'class', archetypeOnly: true, level: 12 }))
                    .toHaveLength(1);
                const taken = applyFeatSelection(ready, { feat: feat(first.name), source: 'class', slotType: 'archetype', level: 14 }, 0)!;
                expect(taken.archetypeDedications?.['mammoth lord']?.featsCount).toBe(3);
                expect(bonus(taken)).toEqual([1]);
                const removed = removeFeat(taken, { selectionType: 'classFeat', selectionLevel: 12,
                    selectionSlotIndex: 0, entryIndex: null }, parent.featId)!;
                expect(getUnmetDedicationFeats(removed).map(u => u.missing)).toEqual([[origin]]);
                expect(bonus(removed)).toEqual([]);
                const restored = applyFeatSelection(removed, { feat: feat(charge), source: 'class', slotType: 'class', level: 12 }, 0)!;
                expect(getUnmetDedicationFeats(restored)).toEqual([]);
                expect(bonus(restored)).toEqual([1]);
            } finally {
                setCustomPack(previous);
            }
        });

        it('richiede ogni anello in gioco e segue il pacchetto modificato a scheda aperta', () => {
            const previous = getCustomPack();
            const install = (f = first) => setCustomPack({ ...previous, feats: [f, last] });
            try {
                install();
                const d = pick(mammoth, 4);
                const parent = { ...pick(charge, 12), slotType: 'archetype' as const };
                const a = pick(first.name, 14), b = pick(last.name, 16);
                const ready = rogue(d, parent);
                const c = rogue(d, parent, a, b);
                const active = () => names(getEffectiveFeats(c)).includes(last.name);
                expect.soft(active()).toBe(true);
                expect.soft(offered(ready, first)).toBe(true);
                install({ ...first, requirements: [...first.requirements, { type: 'feat', featName: origin }] });
                expect(active()).toBe(false);
                expect(offered(ready, first)).toBe(false);
                expect(getUnmetDedicationFeats(c).map(u => u.missing)).toEqual([[origin], [origin]]);
                install();
                expect.soft(active()).toBe(true);
                expect.soft(bonus(recalculateCharacter(c))).toEqual([1]);
                expect.soft(offered(ready, first)).toBe(true);
                // La Dedizione e i due talenti personali restano in posti di classe.
                const disabled = (...entries: CharacterFeat[]) => recalculateCharacter({
                    ...rogue(d, parent, ...entries), variantRules: { ...c.variantRules, freeArchetype: false },
                });
                const cases = [[d], [parent], [d, { ...parent, level: 10 }],
                    [d, { ...parent, source: 'bonus' as const, slotType: undefined }]];
                for (const build of [disabled, ...cases.map(rows => (...entries: CharacterFeat[]) => rogue(...rows, ...entries))]) {
                    expect(offered(build(), first, false)).toBe(false);
                    const missing = build(a, b);
                    expect(getUnmetDedicationFeats(missing).filter(u => [a.featId, b.featId].includes(u.feat.featId))
                        .map(u => u.missing)).toEqual([[origin], [origin]]);
                    expect(bonus(missing)).toEqual([]);
                }
                expect(offered(ready, last)).toBe(false);
                expect(getUnmetDedicationFeats(rogue(d, parent, b)).map(u => u.missing)).toEqual([[origin]]);
                const native = pick(origin, 2);
                for (const extra of [[], [d]]) {
                    const sheet = rogue(...extra, native, parent, a, b);
                    expect(sheet.archetypeDedications?.cavalier.featsCount).toBe(4);
                    expect(getUnmetDedicationFeats(sheet)).toEqual([]);
                    expect(bonus(sheet)).toEqual([1]);
                    expect(names(remove(sheet, native.featId).character.feats)).not.toContain(first.name);
                }
            } finally {
                setCustomPack(previous);
            }
        });
    });

    it('Pacchetto personale con requisito diretto, catena, tratto o solo prefisso', () => {
        const previous = getCustomPack();
        try {
            setCustomPack({ ...previous, feats: [
                custom('Compatriot', 'Ghost Dedication'), custom('Follow', 'Compatriot'),
                custom('Partner', 'Ghost Strike'), custom('Friend', undefined, 'ghost'), custom('Ghost Story'),
                custom('Afterword', 'trained in Occultism; Ghost Dedication'), custom('Follow Trait', 'Friend'),
                custom('Cross Training', 'Dandy Dedication', 'ghost'),
            ] });
            for (const name of ['Compatriot', 'Follow', 'Friend', 'Afterword', 'Follow Trait']) {
                expect.soft(isFeatOfArchetype(feat(name), 'ghost'), name).toBe(true);
            }
            expect(isFeatOfArchetype(feat('Cross Training'), 'ghost')).toBe(false);
            expect(isFeatOfArchetype(feat('Partner'), 'ghost hunter')).toBe(true);
            expect.soft(isFeatOfArchetype(feat('Partner'), 'ghost')).toBe(false);
            expect(isFeatOfArchetype(feat('Ghost Story'), 'ghost')).toBe(false);
        } finally {
            setCustomPack(previous);
        }
    });

    it('Bash Twice e la sua catena seguono la Dedizione anche cambiando pacchetto a scheda aperta', () => {
        const previous = getCustomPack();
        const name = 'Sword and Shield Dedication';
        const entry = { ...custom(name, undefined, 'dedication'), level: 2 };
        const bash = { ...custom('Bash Twice', name), level: 4 };
        const follow = custom('After Bash', bash.name);
        const change = (d?: CustomFeat, b = bash) => setCustomPack({ ...previous, feats: [...(d ? [d] : []), b, follow] });
        try {
            change(entry);
            const d = pick(name, 2);
            const c = recalculateCharacter(fighter(d, pick(bash.name, 4), pick(follow.name, 8)));
            const effective = () => getEffectiveFeats(c).map(f => f.featId);
            const ready = recalculateCharacter(fighter(d));
            const offered = () => getSlotFeats(getFeats(), {
                character: ready, category: 'class', level: 4, archetypeOnly: true,
            }).some(f => f.id === bash.id);
            expect.soft(offered()).toBe(true);
            expect.soft(checkSlotFeatPrerequisites(feat(bash.name), ready, ready).met).toBe(true);
            const low = prepareStoredCharacter(structuredClone({ ...c, level: 1 }));
            expect(names(low.feats)).toEqual(expect.arrayContaining([name, bash.name, follow.name]));
            expect(names(getEffectiveFeats(low))).not.toContain(bash.name);
            for (const sheet of [c, recalculateCharacter({ ...low, level: 20 })]) {
                expect.soft(names(getEffectiveFeats(sheet))).toEqual(expect.arrayContaining([bash.name, follow.name]));
                expect.soft(sheet.archetypeDedications?.['sword and shield']?.featsCount).toBe(3);
                expect.soft(getUnmetDedicationFeats(sheet)).toEqual([]);
                const remaining = remove(sheet, d.featId).character.feats.map(f => f.featId);
                expect.soft(remaining).not.toContain(bash.id);
                expect.soft(remaining).not.toContain(follow.id);
            }
            const renamed = { ...entry, name: 'Bow or Blade Dedication' };
            for (const missing of [renamed, undefined]) {
                change(missing);
                expect.soft(effective()).not.toContain(bash.id);
                expect.soft(effective()).not.toContain(follow.id);
                expect.soft(getUnmetDedicationFeats(c).map(u => u.missing)).toEqual([[name], [name]]);
                change(entry);
                expect.soft(effective()).toEqual(expect.arrayContaining([bash.id, follow.id]));
            }
            change(renamed, { ...bash, requirements: [{ type: 'feat', featName: renamed.name }] });
            expect.soft(effective()).toEqual(expect.arrayContaining([bash.id, follow.id]));
            expect.soft(recalculateCharacter(c).archetypeDedications?.['bow or blade']?.featsCount).toBe(3);
        } finally {
            setCustomPack(previous);
        }
    });

    it('nomi composti, requisiti misti e alternative anche sulle copie del selettore', () => {
        const previous = getCustomPack();
        const ghost = 'Ghost Dedication';
        try {
            for (const sep of [' and ', ' or ', ', ', '; ']) {
                const name = 'Sword' + sep + 'Shield Dedication';
                const entry = { ...custom(name, undefined, 'dedication'), level: 2 };
                const child = custom('Shield Bash', name);
                const either = custom('Either Way', name + ' or ' + ghost);
                const mixed = custom('Stealth Bash', 'expert in Stealth and ' + name);
                setCustomPack({ ...previous, feats: [entry, child, either, mixed] });
                for (const def of [child, mixed, either]) {
                    const f = feat(def.name);
                    const required = def === either ? [name, ghost] : [name];
                    expect.soft(getRequiredDedications(f)).toEqual(required);
                    expect.soft(getRequiredDedications({ ...f })).toEqual(required);
                    expect.soft(isFeatOfArchetype(f, name.replace(/ Dedication$/, ''))).toBe(true);
                    expect.soft(isFeatOfArchetype(f, 'shield')).toBe(false);
                }
                const novice = fighter(pick(name, 2));
                const expert = { ...novice, skills: [{ name: 'Stealth', ability: 'dex' as const, proficiency: 'expert' as const }] };
                expect.soft(checkSlotFeatPrerequisites(feat(mixed.name), novice, novice).met).toBe(false);
                expect.soft(checkSlotFeatPrerequisites(feat(mixed.name), expert, expert).met).toBe(true);
                for (const raw of [false, true]) {
                    const d = pick(ghost, 2, raw);
                    const alt = pick(either.name, 8);
                    const c = recalculateCharacter(fighter(d, alt));
                    expect.soft(getEffectiveFeats(c).map(f => f.featId)).toContain(either.id);
                    expect.soft(checkSlotFeatPrerequisites(feat(either.name), fighter(d), fighter(d)).met).toBe(true);
                    expect.soft(remove(c, d.featId).character.feats).not.toContainEqual(alt);
                }
            }
        } finally {
            setCustomPack(previous);
        }
    });

    const free = (name: string, text: string): CustomFeat => ({ ...custom(name), requirements: [{ type: 'special', text }] });

    it('un elenco di classi senza la parola «Dedication» non chiede Dedizioni, nemmeno con una classe del pacchetto', () => {
        const previous = getCustomPack();
        const lists = ['Fighter or Monk', 'Fighter, Monk', 'Bard, Cleric, or Druid', 'rogue or investigator', 'Wizard or Witch', 'Fighter or Archer',
            'Archer or Fighter', 'Arc-Mage or Archer', 'arc mage, archer'];
        const kept: [string, string[]][] = [
            ['Celebrity or Dandy', ['Celebrity', 'Dandy']], ['Acrobat or Archer', ['Acrobat', 'Archer']],
            ['Fighter or Monk Dedication', ['Fighter', 'Monk']], ['Fighter or Archer Dedication', ['Fighter', 'Archer']],
            ['Arc Mage or Archer Dedication', ['Arc Mage', 'Archer']], ['Fighter Dedication or Monk Dedication', ['Fighter', 'Monk']],
        ];
        const listed = lists.flatMap((text, i) => [free('Free ' + i, text), custom('Named ' + i, text)]);
        const feats = [{ ...custom('Arc Mage Dedication', undefined, 'dedication'), level: 2 }, ...listed, ...kept.map(([text], i) => free('Kept ' + i, text))];
        try {
            setCustomPack({ ...previous, feats, classes: [emptyCustomClass('custom:arc-mage', 'Arc Mage')] });
            for (const def of listed) {
                const label = JSON.stringify(def.requirements);
                expect.soft(getRequiredDedications(feat(def.name)), label).toEqual([]);
                expect.soft(getRequiredDedications({ ...feat(def.name) }), label).toEqual([]);
                const c = recalculateCharacter(fighter(pick(def.name, 8)));
                const low = recalculateCharacter({ ...c, level: 1 });
                for (const sheet of [c, prepareStoredCharacter(structuredClone(c)), recalculateCharacter({ ...low, level: 20 })]) {
                    expect.soft(names(getEffectiveFeats(sheet)), label).toContain(def.name);
                    expect.soft(getUnmetDedicationFeats(sheet), label).toEqual([]);
                }
            }
            kept.forEach(([text, required], i) => expect.soft(getRequiredDedications(feat('Kept ' + i)), text).toEqual(required.map(n => n + ' Dedication')));
            expect.soft(getRequiredDedications(feat('Tragic Lament'))).toEqual(['Celebrity Dedication', 'Dandy Dedication']);
            // Tolta la classe dal pacchetto, resta il solo archetipo con quel nome.
            setCustomPack({ ...previous, feats, classes: [] });
            expect.soft(getRequiredDedications(feat('Free ' + lists.indexOf('Arc-Mage or Archer')))).toEqual(['Arc Mage Dedication', 'Archer Dedication']);
        } finally {
            setCustomPack(previous);
        }
    });

    it.each([
        'Double Slice or Ghost Dedication', 'Power Attack or Ghost Dedication', 'Double Slice, or Ghost Dedication',
        'expert in Stealth or Ghost Dedication', 'expert in Stealth, Ghost Dedication',
        'expert in Stealth, Athletics, or Acrobatics and Ghost Dedication', 'expert in Stealth or Warfare Lore; Ghost Dedication',
        'trained in Occultism and expert in Stealth and Ghost Dedication',
        'Dexterity 14, Ghost Dedication', 'Dexterity 14 and Ghost Dedication', 'Strength or Dexterity +2 and Ghost Dedication',
        'level 4 and Ghost Dedication', '4th level or higher; Ghost Dedication',
        'level 4, Double Slice, and expert in Stealth or Ghost Dedication',
        'member of the Pathfinder Society and Ghost Dedication', 'worshipper of Sarenrae, Ghost Dedication',
        'a member of a thieves’ guild or the Ghost Dedication', 'spellcasting class feature and Ghost Dedication',
        'able to cast 3rd-level spells; expert in Stealth, and Ghost Dedication',
        'Dexterity 14, trained in Stealth, and member of a guild or Ghost Dedication',
    ])('requisito libero «%s»: la Dedizione è Ghost, in gioco, nel selettore e alla rimozione', text => {
        const previous = getCustomPack();
        const child = free('Pale Step', text);
        try {
            setCustomPack({ ...previous, feats: [child] });
            for (const f of [feat(child.name), { ...feat(child.name) }]) {
                expect.soft(getRequiredDedications(f)).toEqual(['Ghost Dedication']);
                expect.soft(isFeatOfArchetype(f, 'ghost')).toBe(true);
            }
            for (const raw of [false, true]) {
                const d = pick('Ghost Dedication', 2, raw);
                const ready = recalculateCharacter(fighter(d));
                expect.soft(getSlotFeats(getFeats(), { character: ready, category: 'class', level: 8, archetypeOnly: true })
                    .some(f => f.id === child.id)).toBe(true);
                const c = recalculateCharacter(fighter(d, pick(child.name, 8)));
                const low = prepareStoredCharacter(structuredClone(recalculateCharacter({ ...c, level: 1 })));
                expect(names(low.feats)).toContain(child.name);
                for (const sheet of [c, prepareStoredCharacter(structuredClone(c)), recalculateCharacter({ ...low, level: 20 })]) {
                    expect.soft(names(getEffectiveFeats(sheet))).toContain(child.name);
                    expect.soft(getUnmetDedicationFeats(sheet)).toEqual([]);
                    expect.soft(sheet.archetypeDedications?.ghost.featsCount).toBe(2);
                    expect.soft(names(remove(sheet, d.featId).character.feats)).toEqual(['Shield Block']); // concesso dal Guerriero
                }
                expect.soft(names(remove(low, d.featId).character.feats)).toEqual(['Shield Block']);
            }
            expect.soft(getUnmetDedicationFeats(fighter(pick(child.name, 8))).map(u => u.missing)).toEqual([['Ghost Dedication']]);
        } finally {
            setCustomPack(previous);
        }
    });

    it('una parte iniziale non riconoscibile resta nel nome, anche dopo una condizione riconosciuta', () => {
        const previous = getCustomPack();
        const unknown = ['Sword and Ghost Dedication', 'Stealth and Ghost Dedication', 'Dexterity and Ghost Dedication',
            'Double Trouble or Ghost Dedication', 'Ghost or Sword Dedication'];
        try {
            setCustomPack({ ...previous, feats: unknown.flatMap((name, i) => [
                free('Plain ' + i, name), free('Skilled ' + i, 'expert in Stealth, Athletics, or Acrobatics and ' + name),
                free('Leveled ' + i, 'level 4 or ' + name), free('Guild ' + i, 'member of the guild and ' + name),
            ]) });
            unknown.forEach((name, i) => {
                for (const kind of ['Plain ', 'Skilled ', 'Leveled ', 'Guild ']) {
                    if (kind === 'Skilled ' && name.startsWith('Stealth')) continue; // «… or Acrobatics and Stealth» è un elenco di abilità
                    expect.soft(getRequiredDedications(feat(kind + i)), kind + name).toEqual([name]);
                }
            });
        } finally {
            setCustomPack(previous);
        }
    });

    it('il nome di una Dedizione cancellata non perde la prima parte nemmeno scritto in minuscolo o con l’articolo', () => {
        const previous = getCustomPack();
        const texts = ['sword and ghost dedication', 'the Sword and Ghost Dedication', 'the sword, ghost dedication', 'expert in Stealth and sword and ghost dedication',
            'member of the guild and sword and ghost dedication', 'member of the guild and the Sword, Ghost Dedication', 'Sword of dawn or Ghost Dedication', 'The sword and Ghost Dedication'];
        const steps = texts.map((text, i) => free('Step ' + i, text));
        const entries = ['Sword and Ghost Dedication', 'Sword, Ghost Dedication', 'Sword of Dawn or Ghost Dedication']
            .map((name, i) => ({ ...custom(name, undefined, 'dedication'), id: 'custom:entry-' + i, level: 2 }));
        try {
            const read = (i: number) => getRequiredDedications(feat('Step ' + i));
            setCustomPack({ ...previous, feats: [...entries, ...steps] });
            // Tutto in minuscolo «member of the guild» può far parte del nome: resta intero anche con la Dedizione nel pacchetto.
            [0, 0, 1, 0, undefined, 1, 2, 0].forEach((entry, i) => expect.soft(read(i), texts[i])
                .toEqual([entry === undefined ? texts[i] : entries[entry].name]));
            setCustomPack({ ...previous, feats: steps });
            texts.forEach((text, i) => expect.soft(read(i), text).not.toContain('Ghost Dedication'));
        } finally {
            setCustomPack(previous);
        }
    });

    it.each(['Greater', 'Higher', 'More', 'Better', 'Above'])('una Dedizione personale «%s …» si riconosce dopo ogni condizione, «or higher» no', word => {
        const previous = getCustomPack();
        const own = word + ' Ghost Dedication';
        const pair = word + ' Ghost and Dandy Dedication';
        const conditions = ['Double Slice or ', 'Double Slice and ', 'level 4 and ', '4th level or higher and ', 'Dexterity 10 or ', 'expert in Stealth or ',
            'trained in Stealth or better and ', 'member of the guild or ', 'friend of 2 or more guilds and ', 'level 4, ', 'Double Slice and Greater Mercy, '];
        const cases: [string, string[]][] = [...conditions.map((text): [string, string[]] => [text + own, [own]]),
            ['double slice or ' + own.toLowerCase(), [own]], ['level 4 and ' + own.toLowerCase(), [own]],
            [`Ghost or ${own}`, ['Ghost Dedication', own]], [`ghost or ${own.toLowerCase()}`, ['Ghost Dedication', own]],
            [`Ghost Dedication or ${own}`, ['Ghost Dedication', own]], [`${word} Ghost or Dandy Dedication`, [own, 'Dandy Dedication']],
            ['level 4 or ' + pair, [pair]], ['Double Slice and Greater Mercy, Ghost Dedication', ['Ghost Dedication']],
            ['double slice and greater mercy, Ghost Dedication', ['Ghost Dedication']], ['4th level or higher; level 21; Ghost Dedication', ['Ghost Dedication']]];
        const steps = cases.map(([text], i) => custom('Step ' + i, text));
        // Dedizioni cancellate: nessuna deve diventare quella di un suo suffisso ufficiale.
        const gone = conditions.flatMap(text => [text + pair, text + own, 'expert in Stealth or ' + pair.toLowerCase()]);
        try {
            setCustomPack({ ...previous, feats: [own, pair].map((name, i): CustomFeat => ({ ...custom(name, undefined, 'dedication'), id: 'custom:own-' + i, level: 2 })).concat(steps) });
            cases.forEach(([text, required], i) => {
                const child = feat('Step ' + i);
                expect.soft(getRequiredDedications(child), text).toEqual(required);
                const entry = pick(required[required.length - 1], 2);
                const ready = recalculateCharacter(fighter(pick('Double Slice', 1), entry));
                const met = (proficiency: 'untrained' | 'expert') => {
                    const sheet = { ...ready, skills: [{ name: 'Stealth', ability: 'dex' as const, proficiency }] };
                    return checkSlotFeatPrerequisites(child, sheet, sheet).met;
                };
                const meets = !/level 21|Greater Mercy,/i.test(text);
                expect.soft([met('untrained'), met('expert')], text).toEqual([meets && !text.startsWith('trained'), meets]);
                const c = recalculateCharacter({ ...ready, feats: [...ready.feats, pick(child.name, 8)] });
                expect.soft(names(getEffectiveFeats(c)), text).toContain(child.name);
                expect.soft(names(remove(c, entry.featId).character.feats), text).not.toContain(child.name);
            });
            setCustomPack({ ...previous, feats: gone.map((text, i) => free('Gone ' + i, text)) });
            gone.forEach((text, i) => {
                const required = getRequiredDedications(feat('Gone ' + i));
                expect.soft(required.filter(name => ['Ghost Dedication', 'Dandy Dedication'].includes(name)), text).toEqual([]);
            });
        } finally {
            setCustomPack(previous);
        }
    });

    it('un requisito molto lungo si legge una volta sola per parte, senza bloccare la scheda', () => {
        for (const part of ['expert in Sea Lore and ', 'expert in Stealth, Double Slice, ', 'Dexterity 14, ', 'member of a guild or ']) {
            const long = { ...feat('Double Slice'), traits: [], requiredDedications: undefined, prerequisites: [part.repeat(40) + 'Unknown Dedication'] };
            expect(getRequiredDedications(long)).toEqual(['Unknown Dedication']);
        }
    });

    it('la parte iniziale non spezza una Dedizione personale che contiene un talento, una competenza o un livello', () => {
        const previous = getCustomPack();
        const own = ['Double Slice or Ghost Dedication', 'Expert in Stealth and Ghost Dedication', 'Level 4, Ghost Dedication',
            'Double Slice; Dandy, and Ghost Dedication'];
        const before = ['', 'expert in Athletics and ', 'Dexterity 14, ', 'Power Attack or '];
        try {
            setCustomPack({ ...previous, feats: own.flatMap((name, i) => [
                { ...custom(name, undefined, 'dedication'), id: 'custom:own-' + i, level: 2 },
                ...before.map((text, j) => free('Own ' + i + ' ' + j, text + name)),
            ]) });
            own.forEach((name, i) => before.forEach((text, j) => {
                expect.soft(getRequiredDedications(feat('Own ' + i + ' ' + j)), text + name).toEqual([name]);
            }));
        } finally {
            setCustomPack(previous);
        }
    });

    it('scritto come requisito «talento» conta anche la condizione prima della Dedizione', () => {
        const previous = getCustomPack();
        const met = (text: string, sheet: ReturnType<typeof fighter>, traits = ['archetype']) => {
            const child = { ...custom('Pale Step', text), traits };
            setCustomPack({ ...previous, feats: [child] });
            const ready = recalculateCharacter(sheet);
            const taken = getUnmetDedicationFeats(recalculateCharacter({ ...sheet, feats: [...sheet.feats, pick(child.name, 8)] }));
            return [checkSlotFeatPrerequisites(feat(child.name), ready, ready).met, taken.length === 0];
        };
        const slice = pick('Double Slice', 1);
        try {
            for (const raw of [false, true]) {
                const ghost = pick('Ghost Dedication', 2, raw);
                for (const text of ['Double Slice or Ghost Dedication', 'Power Attack or Ghost Dedication', 'level 4 and Ghost Dedication',
                    'Dexterity 30 or Ghost Dedication', 'Dexterity 10 and Ghost Dedication']) {
                    expect.soft(met(text, fighter(ghost)), text).toEqual([true, true]);
                    expect.soft(met(text, fighter()), text).toEqual([false, false]);
                }
                // «In gioco» un talento d'archetipo vuole comunque la Dedizione: il prerequisito dice lo stesso.
                expect.soft(met('Double Slice or Ghost Dedication', fighter(slice))).toEqual([false, false]);
                expect.soft(met('Double Slice or Ghost Dedication', fighter(slice), ['fighter'])[0]).toBe(true);
                expect.soft(met('Double Slice or Ghost Dedication', fighter(), ['fighter'])[0]).toBe(false);
                expect.soft(met('Double Slice and Ghost Dedication', fighter(ghost))[0]).toBe(false);
                expect.soft(met('Double Slice and Ghost Dedication', fighter(slice, ghost))[0]).toBe(true);
                expect.soft(met('Dexterity 30 and Ghost Dedication', fighter(ghost))[0]).toBe(false);
                expect.soft(met('level 21, Ghost Dedication', fighter(ghost))[0]).toBe(false);
                expect.soft(met('expert in Stealth, Athletics, or Acrobatics and Ghost Dedication', fighter(ghost))[0]).toBe(false);
                expect.soft(met('expert in Stealth or Ghost Dedication', fighter(ghost))[0]).toBe(true);
                // «or higher» e «or more» fanno parte della condizione, non sono un'alternativa.
                for (const text of ['4th level or higher; level 21; Ghost Dedication', 'level 21 or higher and Ghost Dedication',
                    'Dexterity 10 or more, Dexterity 30 or more, and Ghost Dedication']) {
                    expect.soft(met(text, fighter(ghost)), text).toEqual([false, true]);
                }
                for (const text of ['4th level or higher; Dexterity 10 or more; Ghost Dedication', 'friend of 2 or more guilds and Ghost Dedication']) {
                    expect.soft(met(text, fighter(ghost)), text).toEqual([true, true]);
                    expect.soft(met(text, fighter()), text).toEqual([false, false]);
                    expect.soft(met(text, fighter(), ['fighter'])[0], text).toBe(false);
                }
                // Una condizione che la scheda non può verificare non blocca e si mostra come avviso, ma la Dedizione serve sempre.
                for (const text of ['worshipper of Sarenrae and Ghost Dedication', 'at least 2 rivals and Ghost Dedication',
                    'able to cast 30th-level tricks and Ghost Dedication']) {
                    expect.soft(met(text, fighter(ghost)), text).toEqual([true, true]);
                    const ready = recalculateCharacter(fighter(ghost));
                    expect.soft(checkSlotFeatPrerequisites(feat('Pale Step'), ready, ready).warnings, text).toEqual([text]);
                    expect.soft(met(text, fighter()), text).toEqual([false, false]);
                }
                expect.soft(met('worshipper of Sarenrae or Ghost Dedication', fighter(ghost))).toEqual([true, true]);
                const plain = recalculateCharacter(fighter(ghost));
                expect.soft(checkSlotFeatPrerequisites(feat('Pale Step'), plain, plain).warnings ?? []).toEqual([]);
            }
        } finally {
            setCustomPack(previous);
        }
    });

    it.each([
        ['Dual Weapon Warrior Dedication', 'Dual-Weapon Warrior Dedication'], ['nantambu chime ringer dedication', 'Nantambu Chime-Ringer Dedication'],
        ['Venture Gossip Dedication', 'Venture-Gossip Dedication'], ['FIVE BREATH VANGUARD DEDICATION', 'Five-Breath Vanguard Dedication'],
        ['ghost  dedication', 'Ghost Dedication'], ['Ghost-Dedication', 'Ghost Dedication'], ['Ghost Dedication.', 'Ghost Dedication'],
        ['unassuming dedication', 'Unassuming Dedication'], ['cool dedication', 'Cool Dedication'], ['Hells Own Dedication', "Hell's Own Dedication"],
        ['Città dell’Eta Dedication', "Città-dell'Eta Dedication"],
        ['double-slice or dual weapon warrior dedication', 'Dual-Weapon Warrior Dedication'], ['Double Slice or Ghost-Dedication', 'Ghost Dedication'],
        ['Acrobat, dual weapon warrior, or Dandy Dedication', 'Dual-Weapon Warrior Dedication'],
    ])('«%s» vale come %s: prerequisito e «in gioco» concordano', (text, name) => {
        const previous = getCustomPack();
        const child = custom('Pale Step', text);
        const loose = free('Loose Step', text);
        try {
            // Senza tratti: «Cool Dedication» è una Dedizione solo di nome, come Unassuming Dedication.
            setCustomPack({ ...previous, feats: [child, loose, { ...custom('Cool Dedication'), level: 2, traits: [] },
                custom("Hell's Own Dedication"), custom("Città-dell'Eta Dedication")] });
            const verdict = (...feats: CharacterFeat[]) => {
                const ready = recalculateCharacter(fighter(...feats));
                const c = recalculateCharacter(fighter(...feats, pick(child.name, 8), pick(loose.name, 10)));
                const playing = names(getEffectiveFeats(c));
                return [checkSlotFeatPrerequisites(feat(child.name), ready, ready).met, playing.includes(child.name), playing.includes(loose.name)];
            };
            for (const raw of feat(name).rawId ? [false, true] : [false]) {
                expect.soft(verdict(pick(name, 2, raw))).toEqual([true, true, true]);
            }
            expect.soft(verdict()).toEqual([false, false, false]);
            expect.soft(verdict(pick('Vampire Dedication', 2))).toEqual([false, false, false]);
            expect.soft(getRequiredDedications(feat(child.name))).toContain(name);
        } finally {
            setCustomPack(previous);
        }
    });

    it.each(['Cool Move', 'cool move', 'Cool-Move', 'cool-move', 'Cool  Move.', ' Cool Move '])(
        'la catena passa dal talento richiesto scritto «%s»: posto, conteggio e rimozione', text => {
            const previous = getCustomPack();
            const last = custom('Cool Finale', 'Cool-Trick');
            try {
                setCustomPack({ ...previous, feats: [{ ...custom('Cool Dedication', undefined, 'dedication'), level: 2 },
                    { ...custom('Cool Move', 'Cool Dedication'), level: 4 }, { ...custom('Cool Trick', text), level: 6 }, last] });
                for (const f of [feat('Cool Trick'), { ...feat('Cool Trick') }, feat(last.name)]) {
                    expect.soft(getRequiredDedications(f)).toEqual(['Cool Dedication']);
                    expect.soft(isFeatOfArchetype(f, 'cool')).toBe(true);
                    expect.soft(isFeatOfArchetype(f, 'ghost')).toBe(false);
                }
                const entry = pick('Cool Dedication', 2);
                const ready = recalculateCharacter(fighter(entry, pick('Cool Move', 4)));
                expect.soft(getSlotFeats(getFeats(), { character: ready, category: 'class', level: 6, archetypeOnly: true })
                    .some(f => f.name === 'Cool Trick')).toBe(true);
                expect.soft(checkSlotFeatPrerequisites(feat('Cool Trick'), ready, ready).met).toBe(true);
                const c = recalculateCharacter(fighter(entry, pick('Cool Move', 4), pick('Cool Trick', 6), pick(last.name, 8)));
                const low = recalculateCharacter({ ...c, level: 1 });
                for (const sheet of [c, prepareStoredCharacter(structuredClone(c)), recalculateCharacter({ ...low, level: 20 })]) {
                    expect.soft(sheet.archetypeDedications?.cool.featsCount).toBe(4);
                    expect.soft(names(remove(sheet, entry.featId).character.feats)).toEqual(['Shield Block']);
                }
            } finally {
                setCustomPack(previous);
            }
        });

    it('la Dedizione chiesta da un talento personale si legge sulla scheda al livello del posto, non sul piano intero', () => {
        const previous = getCustomPack();
        const child = custom('Pale Step', 'Ghost Dedication');
        try {
            setCustomPack({ ...previous, feats: [child] });
            for (const raw of [false, true]) {
                const planned = recalculateCharacter(fighter(pick('Ghost Dedication', 10, raw)));
                for (const sheet of [planned, recalculateCharacter({ ...planned, level: 1 })]) {
                    const met = (level: number) => checkSlotFeatPrerequisites(feat(child.name), sheet, getPrerequisiteCharacter(sheet, level)!).met;
                    expect.soft([met(8), met(10), met(12)]).toEqual([false, true, true]);
                }
            }
        } finally {
            setCustomPack(previous);
        }
    });

    it('la tolleranza non confonde due Dedizioni:vince il nome esatto, le lettere fuori da a-z contano', () => {
        const previous = getCustomPack();
        const entries = ['Dual Weapon Warrior Dedication', 'Дар Dedication', 'Меч Dedication', 'Città Dedication', 'Citt Dedication'];
        try {
            setCustomPack({ ...previous, feats: entries.flatMap((name, i) => [
                { ...custom(name, undefined, 'dedication'), id: 'custom:entry-' + i, level: 2 }, custom('Step ' + i, name.toLowerCase()),
            ]) });
            entries.forEach((name, i) => {
                expect.soft(getRequiredDedications(feat('Step ' + i))).toEqual([name]);
                for (const other of [...entries, 'Dual-Weapon Warrior Dedication']) {
                    const sheet = recalculateCharacter(fighter(pick(other, 2)));
                    expect.soft(checkSlotFeatPrerequisites(feat('Step ' + i), sheet, sheet).met, name + ' con ' + other).toBe(other === name);
                }
            });
        } finally {
            setCustomPack(previous);
        }
    });

    it('una Dedizione rimossa dal pacchetto non viene sostituita da un suo suffisso ufficiale', () => {
        const previous = getCustomPack();
        const entry = custom('Sword and Ghost Dedication', undefined, 'dedication');
        const child = custom('Spectral Sword', entry.name);
        try {
            setCustomPack({ ...previous, feats: [entry, child] });
            const c = fighter(pick('Ghost Dedication', 2), pick(entry.name, 4), pick(child.name, 8));
            expect(getEffectiveFeats(c).map(f => f.featId)).toContain(child.id);
            setCustomPack({ ...previous, feats: [child] });
            expect(getUnmetDedicationFeats(c).map(f => f.missing)).toEqual([[entry.name]]);
            expect(getEffectiveFeats(c).map(f => f.featId)).not.toContain(child.id);
        } finally {
            setCustomPack(previous);
        }
    });
});


// Independent catalog check: match whole clauses against the catalog's actual entry names.
// No production prerequisite parser, folder index or tracking data in the expected values.
it('catalogo completo: solo gli archetipi dichiarati, comprese le Dedizioni', () => {
    const all = getFeats();
    const eligible = all.filter(f => f.traits.includes('archetype') || f.traits.includes('dedication')
        || (f.traits.includes('mythic') && f.archetypeFolder));
    const entries = new Map(eligible.filter(f => f.name.endsWith(' Dedication') || ARCHETYPE_ENTRY_FEATS[f.name])
        .map(f => [f, ARCHETYPE_ENTRY_FEATS[f.name] ?? f.name.replace(/ Dedication$/, '').toLowerCase()]));
    const owners = [...entries.values()].sort();
    const byName = new Map(eligible.map(f => [f.name.toLowerCase(), f]));
    function expected(f: LoadedFeat, path: LoadedFeat[] = []): string[] {
        if (entries.has(f)) return [entries.get(f)!];
        if (path.includes(f)) return [];
        const direct = f.prerequisites.flatMap(req => {
            const parts = req.toLowerCase().split(/, |\bor\b/).map(s => s.trim()).filter(Boolean);
            const list = parts.length > 1 && parts.every(p => owners.includes(p.replace(/ dedication$/, '')));
            return parts.flatMap(p => {
                const name = p.replace(/^(the|an?) /, '').split(' dedication')[0];
                return owners.includes(name) && (list || p.includes(' dedication')) ? [name] : [];
            });
        });
        if (direct.length) return direct;
        const folder = [...entries].filter(([d]) => f.archetypeFolder && d.archetypeFolder === f.archetypeFolder);
        if (folder.length === 1) return [folder[0][1]];
        const chain = f.prerequisites.flatMap(p => {
            const parent = byName.get(p.toLowerCase());
            return parent ? expected(parent, [...path, f]) : [];
        });
        return chain.length ? chain : owners.filter(o => f.traits.includes(o));
    }
    const differences: string[] = [];
    const candidates = new Set(eligible);
    for (const f of all) {
        const wanted = [...new Set(candidates.has(f) ? expected(f) : [])].sort();
        const actual = owners.filter(name => isFeatOfArchetype(f, name, 0, false));
        if (wanted.join('|') !== actual.join('|')) differences.push(f.name + ': ' + actual.join(', ') + ' → ' + wanted.join(', '));
    }
    expect(differences).toEqual([]);
}, 60_000);
