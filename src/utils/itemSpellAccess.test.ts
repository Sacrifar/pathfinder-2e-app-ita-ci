/**
 * Bacchette e pergamene: chi può lanciare (GM Core «Wands» 17079 e «Scrolls» 15585: l'incantesimo deve essere nella propria lista), Trick Magic Item (Player Core 20383-20417)
 * e il bastone con le cariche messe da un altro preparatore (GM Core «Staves» 16702; Trick Magic Item). Un test per regola, sul risultato che il giocatore vede.
 * Fixture: BP1 (Mago, due bacchette), BP2 (Mago, pergamene), BP3 (Ladro con Trick Magic Item, bacchetta, pergamena e bastone con 3 cariche di un altro).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getItemGrantedSpellEntries, overchargeWand, recordItemSpellTrick, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getItemSpellAccess, getSpellListTradition, itemSpellLevel } from './itemSpellAccess';
import { endTrickTurn, getTrickCastStats, getTrickCheck } from './trickMagicItem';
import { calculateSkills } from './sheetStats';
import { statContext } from './defenseDCs';
import { getStaffViews, prepareStaff, recordStaffTrick, setStaffExternalCharges, spendStaffCast } from './staves';
import { qaSpellId } from './__fixtures__/qaFixtureBuilder';

const fixture = (name: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${name}.json`, 'utf8')));
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const gear = (name: string) => getGear().find(g => g.name === name)!;
const entryOf = (c: Character, spellName: string) => getItemGrantedSpellEntries(c).find(e => e.spellId === qaSpellId(spellName))!;
const keyOf = (c: Character, spellName: string) => entryOf(c, spellName).castItemKey!;
const accessOf = (c: Character, spellName: string) => entryOf(c, spellName).access!;
const mod = (c: Character, ability: 'int' | 'wis' | 'cha') => Math.floor((c.abilityScores[ability] - 10) / 2);

function caster(className: string, level: number, equipment: EquippedItem[], tweak: (c: Character) => Character = c => c): Character {
    return tweak(recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment } as Character)));
}
const wandItem = (name: string, spellName: string, instanceId = 'wand-1'): EquippedItem => ({ id: gear(name).id, instanceId, name, bulk: 0, quantity: 1, wand: { spellId: spell(spellName).id } } as EquippedItem);

describe('La lista di chi lancia (GM Core: «it must be on your spell list»)', () => {
    it('Mago arcano: la bacchetta di Force Barrage (arcano e occulto) si lancia, quella di Phantom Pain (solo occulto) no: il tasto è spento e il motivo è «non è nella lista»', () => {
        const c = fixture('BP1-mago-bacchette-lista-L5');
        expect(getSpellListTradition(c)).toBe('arcane');
        expect(accessOf(c, 'Force Barrage')).toMatchObject({ status: 'ok', canCast: true });
        expect(accessOf(c, 'Phantom Pain')).toMatchObject({ status: 'not-on-list', canCast: false });
        // la bacchetta della lista si spende; l'altra non cambia nulla (un lancio rifiutato non spende niente)
        expect(entryOf(spendItemGrantedSpell(c, keyOf(c, 'Force Barrage'), spell('Force Barrage').id), 'Force Barrage').castsLeft).toBe(0);
        expect(spendItemGrantedSpell(c, keyOf(c, 'Phantom Pain'), spell('Phantom Pain').id)).toBe(c);
        // neanche il sovraccarico: non si lancia niente
        expect(overchargeWand(c, keyOf(c, 'Phantom Pain'))).toEqual({ character: c, cast: false });
        expect(overchargeWand(c, keyOf(c, 'Force Barrage')).cast).toBe(true);
    });
    it('il rango fisso della bacchetta non dipende dagli slot di chi lancia: un Mago di livello 1 lancia da una bacchetta di 3° rango (a differenza dei bastoni)', () => {
        const c = caster('Wizard', 1, [wandItem('Magic Wand (3rd-Rank Spell)', 'Fireball')]);
        expect(getSpellListTradition(c)).toBe('arcane');
        expect(accessOf(c, 'Fireball')).toMatchObject({ status: 'ok', canCast: true });
        expect(entryOf(c, 'Fireball').rank).toBe(3);
    });
    it('senza una lista di incantesimi (Guerriero) e senza il talento: nessun lancio, motivo «non hai una lista»', () => {
        const c = caster('Fighter', 5, [wandItem('Magic Wand (1st-Rank Spell)', 'Force Barrage')]);
        expect(getSpellListTradition(c)).toBeUndefined();
        expect(accessOf(c, 'Force Barrage')).toMatchObject({ status: 'no-list', canCast: false });
        expect(spendItemGrantedSpell(c, keyOf(c, 'Force Barrage'), spell('Force Barrage').id)).toBe(c);
    });
    it('pergamene: due uguali della lista (ogni lancio ne consuma una: 2 → 1 → nessuna); la pergamena della lista sbagliata non si lancia e non si consuma', () => {
        const c = fixture('BP2-mago-pergamene-L5');
        const mm = spell('Force Barrage').id;
        expect(entryOf(c, 'Force Barrage')).toMatchObject({ maxCasts: 2, castsLeft: 2, scroll: true });
        const once = spendItemGrantedSpell(c, keyOf(c, 'Force Barrage'), mm);
        expect(entryOf(once, 'Force Barrage').castsLeft).toBe(1);
        const twice = spendItemGrantedSpell(once, keyOf(once, 'Force Barrage'), mm);
        expect(getItemGrantedSpellEntries(twice).map(e => e.spellId)).toEqual([spell('Phantom Pain').id]);
        // la pergamena fuori lista: nessun effetto
        expect(accessOf(c, 'Phantom Pain')).toMatchObject({ status: 'not-on-list', canCast: false });
        expect(spendItemGrantedSpell(c, keyOf(c, 'Phantom Pain'), spell('Phantom Pain').id)).toBe(c);
    });
    it('l\'oggetto con un incantesimo che non si risolve non viene bloccato (nessun `access`): il blocco vale solo per bacchette e pergamene riconosciute', () => {
        const c = fixture('BP1-mago-bacchette-lista-L5');
        const broken = { ...c, equipment: c.equipment.map(i => ({ ...i, wand: { spellId: 'non-esiste' } })) };
        expect(getItemGrantedSpellEntries(broken).every(e => e.access === undefined)).toBe(true);
    });
});

describe('Trick Magic Item su una bacchetta e su una pergamena (Ladro BP3, non incantatore, addestrato in Arcana)', () => {
    const rogue = () => fixture('BP3-ladro-ingannare-oggetti-L5');
    const wandKey = (c: Character) => keyOf(c, 'Force Barrage');
    const scrollKey = (c: Character) => keyOf(c, 'Breathe Fire');
    it('senza il talento: nessuna prova, nessun lancio', () => {
        const stripped = { ...rogue(), feats: [] as Character['feats'] };
        expect(accessOf(stripped, 'Force Barrage')).toMatchObject({ status: 'no-list', canCast: false });
        expect(accessOf(stripped, 'Force Barrage').trick).toBeUndefined();
        expect(accessOf(stripped, 'Breathe Fire')).toMatchObject({ status: 'no-list', canCast: false });
    });
    it('il Ladro non ha una lista di incantesimi anche se i suoi dati hanno una tradizione di partenza: i suoi numeri non sono «propri»', () => {
        const c = rogue();
        expect(c.spellcasting?.tradition).toBeDefined();
        expect(getSpellListTradition(c)).toBeUndefined();
    });
    it('la prova: Arcana, modificatore = Intelligenza + livello + 2 (addestrato), CD per livello dell\'oggetto (bacchetta di 1° rango = livello 3 → 18; pergamena di 1° = livello 1 → 15)', () => {
        const c = rogue();
        const expected = mod(c, 'int') + 5 + 2;
        expect(accessOf(c, 'Force Barrage')).toMatchObject({ status: 'trick-needed', canCast: false, trick: { skillName: 'Arcana', modifier: expected, dc: 18, ready: false } });
        expect(accessOf(c, 'Breathe Fire')).toMatchObject({ status: 'trick-needed', trick: { skillName: 'Arcana', modifier: expected, dc: 15 } });
        expect(itemSpellLevel(gear('Magic Wand (1st-Rank Spell)').id, 'wand', 1)).toBe(3);
        expect(itemSpellLevel('non-nel-catalogo', 'wand', 3)).toBe(7);
        expect(itemSpellLevel('non-nel-catalogo', 'scroll', 3)).toBe(5);
        // senza la prova il tasto è spento e non si spende niente
        expect(spendItemGrantedSpell(c, wandKey(c), spell('Force Barrage').id)).toBe(c);
    });
    it('un\'abilità non addestrata non basta: l\'incantesimo solo occulto (Phantom Pain) non si inganna con la sola Arcana', () => {
        const c = { ...rogue(), equipment: rogue().equipment.map(i => i.wand ? { ...i, wand: { spellId: spell('Phantom Pain').id } } : i) };
        expect(accessOf(c, 'Phantom Pain')).toMatchObject({ status: 'no-list', canCast: false });
        expect(accessOf(c, 'Phantom Pain').trick).toBeUndefined();
    });
    it('successo: si lancia fino a «Fine turno»; attacco e CD sono quelli del talento (livello come bonus, la più alta tra Int, Sag e Car), non quelli del blocco principale', () => {
        const c = recordItemSpellTrick(rogue(), wandKey(rogue()), spell('Force Barrage').id, 'success');
        expect(accessOf(c, 'Force Barrage')).toMatchObject({ status: 'ok', canCast: true, trick: { ready: true } });
        const best = Math.max(mod(c, 'int'), mod(c, 'wis'), mod(c, 'cha'));
        expect(accessOf(c, 'Force Barrage').stats).toEqual({ keyMod: best, spellAttack: best + 5, spellDC: 10 + best + 5 });
        expect(getTrickCastStats(c, 'arcane')).toMatchObject({ attack: best + 5, dc: 10 + best + 5 });
        // la riga si spende: un uso al giorno (castsLeft 0); il sovraccarico è ancora possibile nello stesso turno
        const spent = spendItemGrantedSpell(c, wandKey(c), spell('Force Barrage').id);
        expect(entryOf(spent, 'Force Barrage').castsLeft).toBe(0);
        expect(overchargeWand(spent, wandKey(spent)).cast).toBe(true);
        // «Fine turno»: serve di nuovo la prova, e il sovraccarico non c'è più
        const after = endTrickTurn(spent);
        expect(accessOf(after, 'Force Barrage').status).toBe('trick-needed');
        expect(overchargeWand(after, wandKey(after))).toEqual({ character: after, cast: false });
    });
    // Casi mai coperti (2026-12-03), caso 3: il talento preso a un livello sopra quello della scheda non vale (invariante del costruttore), anche con
    // l'abilità addestrata e un successo già salvato sulla bacchetta; la voce del talento e lo stato restano
    it('talento sopra il livello della scheda (Arcana addestrata, successo salvato): nessuna prova e nessun lancio; i dati restano', () => {
        const ready = recordItemSpellTrick(rogue(), wandKey(rogue()), spell('Force Barrage').id, 'success');
        const above = { ...ready, feats: ready.feats.map(f => (f.featId === 'trick-magic-item' ? { ...f, level: 6 } : f)) };
        expect(above.skills.find(s => s.name.toLowerCase() === 'arcana')?.proficiency).not.toBe('untrained');
        expect(accessOf(above, 'Force Barrage')).toMatchObject({ status: 'no-list', canCast: false });
        expect(accessOf(above, 'Force Barrage').trick).toBeUndefined();
        expect(above.equipment.find(i => i.wand)!.trick).toEqual({ ready: true });
        expect(accessOf({ ...above, level: 6 }, 'Force Barrage')).toMatchObject({ status: 'ok', canCast: true });
    });
    it('lo stato è dell\'oggetto: il successo sulla bacchetta non sblocca la pergamena', () => {
        const c = recordItemSpellTrick(rogue(), wandKey(rogue()), spell('Force Barrage').id, 'success');
        expect(accessOf(c, 'Breathe Fire').status).toBe('trick-needed');
    });
    it('fallimento: non di nuovo in questo turno (nessun nuovo tentativo), «Fine turno» lo riapre', () => {
        const failed = recordItemSpellTrick(rogue(), wandKey(rogue()), spell('Force Barrage').id, 'failure');
        expect(accessOf(failed, 'Force Barrage')).toMatchObject({ status: 'trick-failed', canCast: false });
        // un secondo tentativo non vale: la riga non chiede più la prova
        expect(recordItemSpellTrick(failed, wandKey(failed), spell('Force Barrage').id, 'success')).toBe(failed);
        expect(accessOf(endTrickTurn(failed), 'Force Barrage').status).toBe('trick-needed');
    });
    it('fallimento critico: niente fino alle preparazioni giornaliere; «Fine turno» non lo toglie, il riposo lungo sì', () => {
        const locked = recordItemSpellTrick(rogue(), scrollKey(rogue()), spell('Breathe Fire').id, 'criticalFailure');
        expect(accessOf(locked, 'Breathe Fire')).toMatchObject({ status: 'trick-locked', canCast: false });
        expect(accessOf(endTrickTurn(locked), 'Breathe Fire').status).toBe('trick-locked');
        expect(accessOf(resetItemGrantedSpellsOnRest(locked), 'Breathe Fire').status).toBe('trick-needed');
        // e la pergamena non si consuma
        expect(spendItemGrantedSpell(locked, keyOf(locked, 'Breathe Fire'), spell('Breathe Fire').id)).toBe(locked);
    });
    it('il modificatore della prova è il totale del pannello Abilità: un bonus d\'oggetto all\'abilità (+2 a Arcano) si somma', () => {
        const c = rogue();
        const withItem = { ...c, buffs: [...(c.buffs ?? []), { id: 'qa-item', name: 'Bonus d\'oggetto ad Arcano', bonus: 2, type: 'item' as const, selector: 'skill-arcana' as const }] };
        expect(accessOf(c, 'Force Barrage').trick!.modifier).toBe(mod(c, 'int') + 5 + 2);
        expect(accessOf(withItem, 'Force Barrage').trick!.modifier).toBe(mod(c, 'int') + 5 + 2 + 2);
        // un bonus di condizione (status -1 a tutte le prove di Int) riduce il totale come sul pannello
        const total = (ch: Character) => calculateSkills(ch, statContext(ch).penalties, statContext(ch).armor).find(s => s.id === 'arcana')!.modifier;
        expect(accessOf(withItem, 'Force Barrage').trick!.modifier).toBe(total(withItem));
    });
    it('«the item\'s magic tradition, or a tradition that has the spell»: i tratti dell\'oggetto aggiungono le loro tradizioni a quelle dell\'incantesimo', () => {
        const c = rogue(); // addestrato in Arcano e Religione, non in Occultismo
        const occultOnly = { traditions: ['occult'] as Array<'occult'> };
        expect(getTrickCheck(c, occultOnly, 3)).toBeUndefined();
        expect(getTrickCheck(c, occultOnly, 3, ['magical', 'wand'])).toBeUndefined();
        expect(getTrickCheck(c, occultOnly, 3, ['magical', 'arcane'])).toMatchObject({ tradition: 'arcane', skillName: 'Arcana' });
        // un oggetto di tradizione primordiale con un incantesimo arcano: vale la migliore delle due (qui Arcano, +11, su Natura non addestrata)
        expect(getTrickCheck(c, { traditions: ['arcane'] as Array<'arcane'> }, 3, ['primal'])).toMatchObject({ tradition: 'arcane' });
        // nessuna tradizione né dell'oggetto né dell'incantesimo: valgono tutte e quattro
        expect(getTrickCheck(c, { traditions: [] }, 3, ['magical'])).toMatchObject({ skillName: 'Arcana' });
    });
    it('un fallimento blocca l\'oggetto anche per un incantesimo della propria lista (stato di turno dell\'oggetto, bacchetta e pergamena)', () => {
        const wiz = fixture('BP1-mago-bacchette-lista-L5');
        const on = (state: { failed?: boolean; locked?: boolean }) => ({ ...wiz, equipment: wiz.equipment.map(i => i.wand?.spellId === spell('Force Barrage').id ? { ...i, trick: state } : i) });
        expect(accessOf(wiz, 'Force Barrage').status).toBe('ok');
        expect(accessOf(on({ failed: true }), 'Force Barrage')).toMatchObject({ status: 'trick-failed', canCast: false });
        expect(accessOf(on({ locked: true }), 'Force Barrage')).toMatchObject({ status: 'trick-locked', canCast: false });
        expect(spendItemGrantedSpell(on({ failed: true }), keyOf(wiz, 'Force Barrage'), spell('Force Barrage').id)).toEqual(on({ failed: true }));
        // la pergamena della pila: stessa regola
        const scrolls = fixture('BP2-mago-pergamene-L5');
        const blocked = { ...scrolls, equipment: scrolls.equipment.map(i => i.scroll?.spellId === spell('Force Barrage').id ? { ...i, trick: { failed: true } } : i) };
        expect(accessOf(blocked, 'Force Barrage').canCast).toBe(false);
        // un successo già ottenuto sulla bacchetta non vale più dopo un fallimento (BP3)
        const c = rogue();
        const ready = recordItemSpellTrick(c, wandKey(c), spell('Force Barrage').id, 'success');
        const failedToo = { ...ready, equipment: ready.equipment.map(i => i.wand ? { ...i, trick: { ...i.trick, failed: true } } : i) };
        expect(accessOf(failedToo, 'Force Barrage')).toMatchObject({ status: 'trick-failed', canCast: false });
    });
    it('chi lancia dalla propria lista non ha una prova da registrare: il risultato non cambia nulla', () => {
        const wiz = fixture('BP1-mago-bacchette-lista-L5');
        expect(recordItemSpellTrick(wiz, keyOf(wiz, 'Force Barrage'), spell('Force Barrage').id, 'criticalFailure')).toBe(wiz);
    });
    it('pergamena: il successo vale per la copia lanciata, che si consuma; la prossima copia della pila vuole una prova nuova', () => {
        const base = rogue();
        const pile = { ...base, equipment: base.equipment.map(i => i.scroll ? { ...i, quantity: 2 } : i) };
        const ready = recordItemSpellTrick(pile, scrollKey(pile), spell('Breathe Fire').id, 'success');
        expect(accessOf(ready, 'Breathe Fire').status).toBe('ok');
        const cast = spendItemGrantedSpell(ready, scrollKey(ready), spell('Breathe Fire').id);
        expect(entryOf(cast, 'Breathe Fire')).toMatchObject({ maxCasts: 1 });
        expect(accessOf(cast, 'Breathe Fire').status).toBe('trick-needed');
        // l'ultima copia lascia l'inventario con il suo stato
        const last = spendItemGrantedSpell(recordItemSpellTrick(cast, scrollKey(cast), spell('Breathe Fire').id, 'success'), scrollKey(cast), spell('Breathe Fire').id);
        expect(getItemGrantedSpellEntries(last).some(e => e.scroll)).toBe(false);
    });
    it('un caso a parte: la tradizione della prova segue l\'incantesimo, anche per chi lancia un\'altra tradizione (Mago arcano con Phantom Pain: Occultismo)', () => {
        const wiz = fixture('BP1-mago-bacchette-lista-L5');
        const withTrick = { ...wiz, feats: [...wiz.feats, { ...fixture('BP3-ladro-ingannare-oggetti-L5').feats.find(f => /trick/i.test(f.featId))! }], skills: wiz.skills.map(s => s.name.toLowerCase() === 'occultism' ? { ...s, proficiency: 'trained' as const } : s) };
        const a = getItemSpellAccess(withTrick, undefined, spell('Phantom Pain'), 3);
        expect(a).toMatchObject({ status: 'trick-needed', trick: { tradition: 'occult', skillName: 'Occultism', dc: 18 } });
        // il Mago non lancia la tradizione occulta: i numeri sono quelli del talento (livello 5 + Int)
        expect(a.stats).toEqual({ keyMod: mod(withTrick, 'int'), spellAttack: mod(withTrick, 'int') + 5, spellDC: 10 + mod(withTrick, 'int') + 5 });
    });
});

describe('Bastone preparato da un altro (cariche inserite a mano)', () => {
    const rogue = () => fixture('BP3-ladro-ingannare-oggetti-L5');
    const staffKey = (c: Character) => getStaffViews(c)[0].castItemKey;
    const fireball = (c: Character) => getStaffViews(c)[0].rows.find(r => r.spell.name === 'Fireball')!;
    it('Ladro con Trick Magic Item e 3 cariche: la riga di Fireball (3°, livello del bastone 8, CD 24) chiede la prova; riuscita, il lancio spende le 3 cariche del bastone', () => {
        const c = rogue();
        const v = getStaffViews(c)[0];
        expect(v).toMatchObject({ external: 3, max: 3, left: 3, prepared: false, prepareBlocked: 'external' });
        expect(fireball(c)).toMatchObject({ status: 'trick-needed', canCast: false, trick: { skillName: 'Arcana', dc: 24, ready: false } });
        // senza la prova non si spende niente
        expect(spendStaffCast(c, staffKey(c), fireball(c).spellId, 3)).toBe(c);
        const ready = recordStaffTrick(c, staffKey(c), fireball(c).spellId, 'success');
        expect(fireball(ready)).toMatchObject({ status: 'ok', canCast: true });
        const cast = spendStaffCast(ready, staffKey(ready), fireball(ready).spellId, 3);
        expect(getStaffViews(cast)[0]).toMatchObject({ left: 0, max: 3, external: 3 });
        // le cariche sono finite: i lanci di rango 1-3 si spengono («cariche insufficienti»)
        expect(getStaffViews(cast)[0].rows.filter(r => r.rank > 0).every(r => r.status === 'no-charges' || r.status === 'trick-needed')).toBe(true);
        expect(fireball(recordStaffTrick(cast, staffKey(cast), fireball(cast).spellId, 'success')).status).toBe('no-charges');
    });
    it('un successo sul bastone di un altro vale per tutto il bastone nel turno: dopo Fireball il trucchetto non chiede un\'altra prova', () => {
        const c = rogue();
        const ready = recordStaffTrick(c, staffKey(c), fireball(c).spellId, 'success');
        const rows = getStaffViews(ready)[0].rows;
        expect(rows.filter(r => r.status === 'trick-needed')).toEqual([]);
        expect(rows.find(r => r.rank === 0)).toMatchObject({ status: 'ok', canCast: true, trick: { ready: true } });
        // le cariche restano quelle del bastone: Fireball le spende, il trucchetto no
        const cast = spendStaffCast(ready, staffKey(ready), fireball(ready).spellId, 3);
        expect(getStaffViews(cast)[0].rows.find(r => r.rank === 0)!.canCast).toBe(true);
        expect(getStaffViews(endTrickTurn(cast))[0].rows.find(r => r.rank === 0)!.status).toBe('trick-needed');
    });
    it('il trucchetto non spende cariche, ma anche lui vuole la prova (il bastone è di un altro)', () => {
        const c = rogue();
        const ignition = () => getStaffViews(c)[0].rows.find(r => r.rank === 0)!;
        expect(ignition()).toMatchObject({ cost: 0, status: 'trick-needed' });
        const ready = recordStaffTrick(c, staffKey(c), ignition().spellId, 'success');
        const cast = spendStaffCast(ready, staffKey(ready), ignition().spellId, 0);
        expect(getStaffViews(cast)[0].left).toBe(3);
    });
    it('senza il talento solo il preparatore lo usa: ogni riga è spenta col motivo «preparato da un altro», anche per un Mago con l\'incantesimo in lista', () => {
        const c = rogue();
        const noFeat = { ...c, feats: [] as Character['feats'] };
        expect(getStaffViews(noFeat)[0].rows.every(r => r.status === 'external-no-trick' && !r.canCast && !r.trick)).toBe(true);
        const wiz = caster('Wizard', 5, c.equipment.filter(i => i.name === 'Staff of Fire (Greater)').map(i => ({ ...i, staff: { external: { max: 3 }, spent: 0 } })));
        const wizView = getStaffViews(wiz)[0];
        expect(wizView.rows.every(r => r.status === 'external-no-trick' && !r.canCast)).toBe(true);
        expect(wizView.prepareBlocked).toBe('external');
    });
    it('con il talento anche un incantatore deve ingannarlo: l\'incantesimo in lista non basta (solo il preparatore lo usa)', () => {
        const base = rogue();
        const wiz = caster('Wizard', 5, base.equipment.filter(i => i.name === 'Staff of Fire (Greater)').map(i => ({ ...i, staff: { external: { max: 3 }, spent: 0 } })), c => ({ ...c, feats: base.feats }));
        const row = getStaffViews(wiz)[0].rows.find(r => r.spell.name === 'Fireball')!;
        expect(row.status).toBe('trick-needed');
        expect(row.slotOption).toBeUndefined();
    });
    it('un preparatore per bastone: non si prepara quello di un altro, e le cariche non si inseriscono su quello che hai preparato tu', () => {
        const c = rogue();
        expect(prepareStaff(c, staffKey(c))).toBe(c);
        const wiz = caster('Wizard', 5, [{ id: getStaffViews(c)[0].itemId, instanceId: 'staff-w', name: 'Staff of Fire (Greater)', bulk: 1, quantity: 1 } as EquippedItem]);
        const prepared = prepareStaff(wiz, 'staff-w');
        expect(setStaffExternalCharges(prepared, 'staff-w', 3)).toBe(prepared);
        // il bastone di un altro non conta come «un altro bastone preparato oggi»
        const wiz2 = caster('Wizard', 5, [
            { ...wiz.equipment[0], instanceId: 'staff-a', staff: { external: { max: 3 }, spent: 0 } },
            { ...wiz.equipment[0], instanceId: 'staff-b' },
        ]);
        expect(getStaffViews(wiz2).find(v => v.castItemKey === 'staff-b')!.prepareBlocked).toBeUndefined();
    });
    it('inserire, cambiare e togliere le cariche: il numero riparte da zero cariche spese, 0 le toglie, il riposo lungo le toglie', () => {
        const wiz = caster('Fighter', 5, rogue().equipment.filter(i => i.name === 'Staff of Fire (Greater)').map(i => ({ ...i, staff: undefined })));
        const key = getStaffViews(wiz)[0].castItemKey;
        const four = setStaffExternalCharges(wiz, key, 4);
        expect(getStaffViews(four)[0]).toMatchObject({ external: 4, max: 4, left: 4 });
        expect(setStaffExternalCharges(four, key, 4)).toBe(four);
        expect(setStaffExternalCharges(four, key, -2).equipment[0].staff).toBeUndefined();
        expect(setStaffExternalCharges(four, key, 500).equipment[0].staff).toEqual({ spent: 0, external: { max: 99 } });
        expect(resetItemGrantedSpellsOnRest(four).equipment[0].staff).toBeUndefined();
    });
    it('le cariche inserite si salvano e si importano (migrateCharacter); un valore non valido si scarta', () => {
        const c = rogue();
        const round = migrateCharacter(JSON.parse(JSON.stringify(c)));
        expect(round.equipment.find(i => i.name === 'Staff of Fire (Greater)')!.staff).toEqual({ spent: 0, external: { max: 3 } });
        const junk = migrateCharacter(JSON.parse(JSON.stringify({ ...c, equipment: c.equipment.map(i => i.staff ? { ...i, staff: { external: { max: 'tre' }, spent: -1 } } : i) })));
        expect(junk.equipment.find(i => i.name === 'Staff of Fire (Greater)')!.staff).toBeUndefined();
    });
});
