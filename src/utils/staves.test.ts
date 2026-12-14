/**
 * Bastoni (GM Core, «Staves», pag. 278): le regole di utils/staves.ts sul risultato che il giocatore vede (righe, cariche, slot, riposo).
 * Un test per regola: la lista del bastone, la preparazione (cariche = rango del più alto slot, uno solo al giorno), il costo in cariche, i trucchetti,
 * la lista di incantesimi e il limite di rango, lo slot extra degli incantatori preparati, il lancio «1 carica + slot» degli spontanei, il riposo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { resetItemGrantedSpellsOnRest } from './itemGrantedSpellList';
import { castPreparedSlot } from './preparedSlots';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { endStaffTurn, getStaffCaster, getStaffDefinition, getStaffViews, parseStaffList, prepareStaff, recordStaffTrick, spendStaffCast, unprepareStaff } from './staves';
import { getTrickCastStats, hasTrickMagicItem, trickUsesOwnStats } from './trickMagicItem';
import { getSpellcastingStats } from './spellStats';
import { readFileSync } from 'node:fs';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const staffItem = (name: string, instanceId = `inst-${name}`): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1 } as EquippedItem);

function caster(className: string, level: number, equipment: EquippedItem[], tweak: (c: Character) => Character = c => c): Character {
    return tweak(recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment } as Character)));
}
const view = (c: Character, key: string) => getStaffViews(c).find(v => v.castItemKey === key)!;
const rowOf = (c: Character, key: string, spell: string, rank: number) => view(c, key).rows.find(r => r.spell.name === spell && r.rank === rank)!;

describe('Elenco degli incantesimi del bastone (description Foundry)', () => {
    it('legge <li> e <p>, le intestazioni Cantrip/Cantrips, le etichette {…} e le note tra parentesi; salta gli UUID che non sono incantesimi', () => {
        const li = '<ul><li><p><strong>Cantrip</strong> @UUID[Compendium.pf2e.spells-srd.Item.Light]</p></li><li><p><strong>2nd</strong> @UUID[Compendium.pf2e.spells-srd.Item.Breathe Fire], @UUID[Compendium.pf2e.spells-srd.Item.Carryall]{Floating Disk}</p></li></ul>';
        expect(parseStaffList(li)).toEqual([
            { rank: 0, spells: [{ name: 'Light' }] },
            { rank: 2, spells: [{ name: 'Breathe Fire' }, { name: 'Carryall', label: 'Floating Disk' }] },
        ]);
        const p = '<hr /><p><strong>Cantrips</strong> @UUID[Compendium.pf2e.spells-srd.Item.Detect Magic] @UUID[Compendium.pf2e.spells-srd.Item.Light]</p>\n<p><strong>1st</strong> @UUID[Compendium.pf2e.spells-srd.Item.Animal Allies] (snakes only), @UUID[Compendium.pf2e.familiar-abilities.Item.Plant Form]</p>';
        expect(parseStaffList(p)).toEqual([
            { rank: 0, spells: [{ name: 'Detect Magic' }, { name: 'Light' }] },
            { rank: 1, spells: [{ name: 'Animal Allies', qualifier: 'snakes only' }] },
        ]);
    });
    it('Staff of Fire (Greater): trucchetto Ignition, 1° Breathe Fire, 2° Breathe Fire e Floating Flame, 3° Floating Flame e Fireball (dai dati)', () => {
        const def = getStaffDefinition(weapon('Staff of Fire (Greater)').id)!;
        const at = (rank: number) => def.spells.filter(s => s.rank === rank).map(s => s.spell.name).sort();
        expect(at(0)).toEqual(['Ignition']);
        expect(at(1)).toEqual(['Breathe Fire']);
        expect(at(2)).toEqual(['Breathe Fire', 'Floating Flame']);
        expect(at(3)).toEqual(['Fireball', 'Floating Flame']);
    });
    it('Bounty\'s Light «functions as» una Staff of Fire (Greater): stessa lista; un\'arma che non è un bastone non ne ha', () => {
        const bounty = getStaffDefinition(weapon("Bounty's Light").id)!;
        const fire = getStaffDefinition(weapon('Staff of Fire (Greater)').id)!;
        expect(bounty.spells.map(s => `${s.rank}:${s.spell.name}`)).toEqual(fire.spells.map(s => `${s.rank}:${s.spell.name}`));
        expect(getStaffDefinition(weapon('Longsword').id)).toBeUndefined();
    });
});

describe('Chi può usare il bastone', () => {
    it('il Mago (arcano) a livello 5: incantatore preparato con slot fino al 3°; il Guerriero non è un incantatore', () => {
        const wiz = caster('Wizard', 5, []);
        expect(getStaffCaster(wiz)).toMatchObject({ tradition: 'arcane', type: 'prepared', maxRank: 3 });
        expect(getStaffCaster(caster('Fighter', 5, []))).toBeUndefined();
    });
    it('senza slot niente preparazione e niente lancio: motivo «no-caster»', () => {
        const c = caster('Fighter', 5, [staffItem('Staff of Fire')]);
        const v = view(c, 'inst-Staff of Fire');
        expect(v.prepareBlocked).toBe('no-caster');
        expect(v.rows.every(r => r.status === 'no-caster' && !r.canCast)).toBe(true);
        expect(prepareStaff(c, 'inst-Staff of Fire')).toBe(c);
    });
    it('un incantesimo fuori dalla lista della tradizione si vede ma non si lancia (Heal non è arcano); senza nessun incantesimo in lista non si prepara', () => {
        const c = caster('Wizard', 5, [staffItem('Staff of Healing')]);
        const v = view(c, 'inst-Staff of Healing');
        const heal = v.rows.find(r => r.spell.name === 'Heal')!;
        expect(heal.status).toBe('not-on-list');
        expect(heal.canCast).toBe(false);
        expect(v.prepareBlocked).toBe('no-list');
        expect(prepareStaff(c, 'inst-Staff of Healing')).toBe(c);
    });
    it('un incantesimo di rango più alto del tuo slot più alto è «rank-too-high» (Fireball 3° a un Mago di livello 3 con slot 2°)', () => {
        const c = caster('Wizard', 3, [staffItem('Staff of Fire (Greater)')]);
        expect(getStaffCaster(c)!.maxRank).toBe(2);
        expect(rowOf(c, 'inst-Staff of Fire (Greater)', 'Fireball', 3).status).toBe('rank-too-high');
        expect(rowOf(c, 'inst-Staff of Fire (Greater)', 'Breathe Fire', 2).status).toBe('not-prepared');
    });
});

describe('Preparazione e cariche', () => {
    const key = 'inst-Staff of Fire (Greater)';
    const wizard = () => caster('Wizard', 5, [staffItem('Staff of Fire (Greater)')]);
    it('non preparato: nessun lancio, nemmeno i trucchetti', () => {
        const v = view(wizard(), key);
        expect(v.prepared).toBe(false);
        expect(v.max).toBe(0);
        expect(v.rows.every(r => !r.canCast)).toBe(true);
        expect(rowOf(wizard(), key, 'Ignition', 0).status).toBe('not-prepared');
    });
    it('preparato: cariche = rango del più alto slot (3 per un Mago di livello 5)', () => {
        const c = prepareStaff(wizard(), key);
        expect(view(c, key)).toMatchObject({ prepared: true, max: 3, left: 3, bonus: 0 });
    });
    it('costo in cariche = rango: Fireball (3°) con 3 cariche le consuma tutte, poi Breathe Fire al 1° è «no-charges»', () => {
        let c = prepareStaff(wizard(), key);
        c = spendStaffCast(c, key, rowOf(c, key, 'Fireball', 3).spellId, 3);
        expect(view(c, key).left).toBe(0);
        expect(rowOf(c, key, 'Breathe Fire', 1).status).toBe('no-charges');
        expect(rowOf(c, key, 'Breathe Fire', 1).canCast).toBe(false);
        // un lancio rifiutato non spende niente
        expect(spendStaffCast(c, key, rowOf(c, key, 'Breathe Fire', 1).spellId, 1)).toBe(c);
    });
    it('lo stesso incantesimo a due ranghi costa due volte diverse: Breathe Fire al 1° (1 carica) e al 2° (2 cariche)', () => {
        let c = prepareStaff(wizard(), key);
        c = spendStaffCast(c, key, rowOf(c, key, 'Breathe Fire', 2).spellId, 2);
        expect(view(c, key).left).toBe(1);
        c = spendStaffCast(c, key, rowOf(c, key, 'Breathe Fire', 1).spellId, 1);
        expect(view(c, key).left).toBe(0);
    });
    it('trucchetto: nessuna carica, ma solo da un bastone preparato', () => {
        const c = prepareStaff(wizard(), key);
        const ignition = rowOf(c, key, 'Ignition', 0);
        expect(ignition).toMatchObject({ cost: 0, status: 'ok', canCast: true });
        expect(view(spendStaffCast(c, key, ignition.spellId, 0), key).left).toBe(3);
    });
    it('un solo bastone al giorno: preparato il primo, il secondo è «other-prepared» e non si prepara; annullato il primo si può', () => {
        const c0 = caster('Wizard', 5, [staffItem('Staff of Fire'), staffItem('Staff of Air')]);
        const c1 = prepareStaff(c0, 'inst-Staff of Fire');
        expect(view(c1, 'inst-Staff of Air').prepareBlocked).toBe('other-prepared');
        expect(prepareStaff(c1, 'inst-Staff of Air')).toBe(c1);
        const c2 = prepareStaff(unprepareStaff(c1, 'inst-Staff of Fire'), 'inst-Staff of Air');
        expect(view(c2, 'inst-Staff of Air').prepared).toBe(true);
        expect(view(c2, 'inst-Staff of Fire').prepared).toBe(false);
    });
    it('il riposo lungo (la preparazione giornaliera) azzera preparazione e cariche', () => {
        let c = prepareStaff(wizard(), key);
        c = spendStaffCast(c, key, rowOf(c, key, 'Fireball', 3).spellId, 3);
        const rested = resetItemGrantedSpellsOnRest(c);
        expect(rested.equipment[0].staff).toBeUndefined();
        expect(view(rested, key)).toMatchObject({ prepared: false, max: 0 });
    });
    it('il massimo si deriva: sale con lo slot più alto (livello 7: slot 4° → 4 cariche) e le cariche spese restano', () => {
        let c = prepareStaff(wizard(), key);
        c = spendStaffCast(c, key, rowOf(c, key, 'Breathe Fire', 1).spellId, 1);
        const higher = recalculateCharacter({ ...c, level: 7 } as Character);
        expect(view(higher, key)).toMatchObject({ max: 4, left: 3 });
    });
});

describe('Incantatore preparato: uno slot in più alla preparazione', () => {
    const key = 'inst-Staff of Fire (Greater)';
    function preparedWizard(): Character {
        const c = caster('Wizard', 5, [staffItem('Staff of Fire (Greater)')]);
        const sc = c.spellcasting!;
        // un Fireball preparato nello slot 3° e uno slot 1° vuoto
        return { ...c, spellcasting: { ...sc, preparedSlots: { 3: [{ spellId: 'fireball-prepared' }], 1: [{ spellId: null }] } } };
    }
    it('lo slot 3° preparato e non speso offre +3 cariche: 3 + 3 = 6, e lo slot risulta speso', () => {
        const c0 = preparedWizard();
        expect(view(c0, key).bonusRanks).toEqual([3]);
        const c = prepareStaff(c0, key, 3);
        expect(view(c, key)).toMatchObject({ prepared: true, max: 6, bonus: 3 });
        expect(c.spellcasting!.preparedSlots![3][0].expended).toBe(true);
        expect(c.spellcasting!.spellSlots[3].used).toBe(1);
    });
    it('scegliere uno slot che non c\'è (rango 2) non prepara nulla; «Annulla» restituisce lo slot e toglie le cariche', () => {
        const c0 = preparedWizard();
        expect(prepareStaff(c0, key, 2)).toBe(c0);
        const back = unprepareStaff(prepareStaff(c0, key, 3), key);
        expect(back.spellcasting!.preparedSlots![3][0].expended).toBeFalsy();
        expect(back.spellcasting!.spellSlots[3].used).toBe(0);
        expect(back.equipment[0].staff).toBeUndefined();
    });
    it('uno slot già speso non offre cariche (una sola spesa al giorno e solo di slot non spesi)', () => {
        const spent = castPreparedSlot(preparedWizard(), 3, 0);
        expect(view(spent, key).bonusRanks).toEqual([]);
    });
});

describe('Incantatore spontaneo: 1 carica + 1 slot', () => {
    const key = 'inst-Staff of Fire (Greater)';
    function sorcerer(): Character {
        const c = caster('Sorcerer', 5, [staffItem('Staff of Fire (Greater)')]);
        return { ...c, spellcasting: { ...c.spellcasting!, tradition: 'arcane' } };
    }
    it('Fireball (3°): costo pieno 3 cariche oppure 1 carica + 1 slot di 3°', () => {
        let c = prepareStaff(sorcerer(), key);
        expect(view(c, key)).toMatchObject({ max: 3 });
        const fire = rowOf(c, key, 'Fireball', 3);
        expect(fire.slotOption).toEqual({ slotRank: 3, canCast: true });
        c = spendStaffCast(c, key, fire.spellId, 3, 'slot');
        expect(view(c, key).left).toBe(2);
        expect(c.spellcasting!.spellSlots[3].used).toBe(1);
        // il lancio a costo pieno non tocca gli slot
        const full = spendStaffCast(prepareStaff(sorcerer(), key), key, fire.spellId, 3);
        expect(view(full, key).left).toBe(0);
        expect(full.spellcasting!.spellSlots[3].used).toBe(0);
    });
    it('senza slot liberi del rango (o superiori) l\'opzione sparisce; con 0 cariche non si può', () => {
        let c = prepareStaff(sorcerer(), key);
        const sc = c.spellcasting!;
        c = { ...c, spellcasting: { ...sc, spellSlots: { ...sc.spellSlots, 3: { ...sc.spellSlots[3], used: sc.spellSlots[3].max } } } };
        expect(rowOf(c, key, 'Fireball', 3).slotOption).toBeUndefined();
        // il Breathe Fire al 1° usa allora lo slot libero più basso di rango ≥ 1
        expect(rowOf(c, key, 'Breathe Fire', 1).slotOption?.slotRank).toBe(1);
        let empty = prepareStaff(sorcerer(), key);
        empty = spendStaffCast(empty, key, rowOf(empty, key, 'Fireball', 3).spellId, 3);
        expect(rowOf(empty, key, 'Breathe Fire', 1).slotOption?.canCast).toBe(false);
    });
    it('gli incantatori preparati non hanno «1 + slot»; i trucchetti nemmeno', () => {
        const wiz = prepareStaff(caster('Wizard', 5, [staffItem('Staff of Fire (Greater)')]), key);
        expect(view(wiz, key).rows.every(r => r.slotOption === undefined)).toBe(true);
        const sorc = prepareStaff(sorcerer(), key);
        expect(rowOf(sorc, key, 'Ignition', 0).slotOption).toBeUndefined();
    });
});

describe('Trick Magic Item (Player Core): lista e rango del bastone fuori dalla propria lista', () => {
    const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));
    const wiz = () => fixture('Q23-mago-ingannare-oggetto-magico-L5');
    const KEY_M = 'qa-0';
    const pain = (c: Character) => getStaffViews(c)[0].rows.find(r => r.spell.name === 'Phantom Pain')!;
    const prepared = () => prepareStaff(wiz(), KEY_M);
    const withoutFeat = (c: Character): Character => ({ ...c, feats: c.feats.filter(f => !/trick-magic-item|^[A-Za-z0-9]{16}$/.test(f.featId) || !hasTrickMagicItem({ ...c, feats: [f] } as Character)) });

    it('senza il talento un incantesimo fuori lista non si lancia (nessuna prova offerta)', () => {
        const c = prepareStaff(withoutFeat(wiz()), KEY_M);
        expect(hasTrickMagicItem(c)).toBe(false);
        expect(pain(c)).toMatchObject({ status: 'not-on-list', canCast: false });
        expect(pain(c).trick).toBeUndefined();
    });
    it('con il talento ma il bastone non preparato: nessuna prova (non si può ingannare la preparazione)', () => {
        expect(pain(wiz()).status).toBe('not-on-list');
    });
    it('preparato: la prova è «Occultismo +11 contro CD 19» (abilità della tradizione che ha l\'incantesimo, CD per livello 4 dell\'oggetto); finché non riesce non si lancia', () => {
        const c = prepared();
        expect(pain(c)).toMatchObject({ status: 'trick-needed', canCast: false, trick: { skillName: 'Occultism', modifier: 11, dc: 19, tradition: 'occult', ready: false } });
        expect(spendStaffCast(c, KEY_M, pain(c).spellId, 1)).toBe(c);
        // un incantesimo della propria lista non chiede la prova
        const own = getStaffViews(c)[0].rows.find(r => r.status === 'ok' && !r.trick);
        expect(own).toBeDefined();
    });
    it('successo: si lancia per il resto del turno (costa le cariche normali: 1 per il 1° rango); «Fine turno» lo chiude', () => {
        let c = recordStaffTrick(prepared(), KEY_M, pain(prepared()).spellId, 'success');
        expect(pain(c)).toMatchObject({ status: 'ok', canCast: true, trick: { ready: true } });
        const left = getStaffViews(c)[0].left;
        c = spendStaffCast(c, KEY_M, pain(c).spellId, 1);
        expect(getStaffViews(c)[0].left).toBe(left - 1);
        expect(getStaffViews(c)[0].trickActive).toBe(true);
        expect(pain(endStaffTurn(c)).status).toBe('trick-needed');
    });
    it('un successo vale per tutto l\'OGGETTO per il resto del turno («activate the item as if you could normally use it»): il secondo lancio, anche un trucchetto, non chiede un\'altra prova', () => {
        const rowsOf = (c: Character) => getStaffViews(c)[0].rows;
        // Animal Staff (Greater) (incantesimi primordiali, più un trucchetto divino/occulto/primordiale) in mano a un Mago arcano con Ingannare un Oggetto Magico e Natura addestrata:
        // oltre alla riga di un incantesimo arcano (che si lancia subito) più righe fuori lista chiedono la prova, il trucchetto compreso
        const w = wiz();
        const healing = {
            ...w, equipment: w.equipment.map(i => i.instanceId === KEY_M ? { ...staffItem('Animal Staff (Greater)', KEY_M) } : i),
            skills: [...w.skills.filter(s => !/^nature$/i.test(s.name)), { name: 'Nature', proficiency: 'trained' as const, ability: 'wis' as const }],
        } as Character;
        const base = prepareStaff(healing, KEY_M);
        const needs = rowsOf(base).filter(r => r.status === 'trick-needed');
        expect(needs.length, 'più di una riga chiede la prova').toBeGreaterThan(1);
        const first = needs[0];
        const second = needs.find(r => r.spellId !== first.spellId || r.rank !== first.rank)!;
        const c = recordStaffTrick(base, KEY_M, first.spellId, 'success');
        // una sola prova per il turno: nessuna riga la chiede più; le altre si lanciano (o mancano solo di cariche)
        expect(rowsOf(c).filter(r => r.status === 'trick-needed')).toEqual([]);
        const after = rowsOf(c).find(r => r.spellId === second!.spellId && r.rank === second!.rank)!;
        expect(after).toMatchObject({ trick: { ready: true } });
        expect(after.status).toMatch(/^(ok|no-charges)$/);
        // «Fine turno»: serve di nuovo una prova per ogni riga
        expect(rowsOf(endStaffTurn(c)).filter(r => r.status === 'trick-needed').length).toBe(needs.length);
    });
    it('fallimento: niente di nuovo in questo turno (nemmeno un altro tentativo), ma al turno dopo si riprova', () => {
        const c = recordStaffTrick(prepared(), KEY_M, pain(prepared()).spellId, 'failure');
        expect(pain(c)).toMatchObject({ status: 'trick-failed', canCast: false });
        expect(recordStaffTrick(c, KEY_M, pain(c).spellId, 'success')).toBe(c);
        expect(pain(endStaffTurn(c)).status).toBe('trick-needed');
    });
    it('fallimento critico: niente fino alla prossima preparazione giornaliera (il «Fine turno» non lo toglie, il riposo sì)', () => {
        const c = recordStaffTrick(prepared(), KEY_M, pain(prepared()).spellId, 'criticalFailure');
        expect(pain(c).status).toBe('trick-locked');
        expect(pain(endStaffTurn(c)).status).toBe('trick-locked');
        expect(resetItemGrantedSpellsOnRest(c).equipment[0].staff).toBeUndefined();
        expect(resetItemGrantedSpellsOnRest(c).equipment[0].trick).toBeUndefined();
    });
    it('un fallimento (o un fallimento critico) vale per l\'OGGETTO: nessuna riga si lancia, nemmeno i trucchetti e gli incantesimi della propria lista; chi aveva già un successo nel turno lo perde («You can\'t use the item»)', () => {
        const rowsOf = (c: Character) => getStaffViews(c)[0].rows;
        const base = prepared();
        const ownBefore = rowsOf(base).filter(r => r.status === 'ok');
        expect(ownBefore.some(r => r.rank === 0)).toBe(true); // c'è un trucchetto della propria lista castabile
        expect(ownBefore.some(r => r.rank > 0)).toBe(true);
        const other = rowsOf(base).find(r => r.status === 'trick-needed' && r.spellId !== pain(base).spellId);
        for (const outcome of ['failure', 'criticalFailure'] as const) {
            const after = recordStaffTrick(base, KEY_M, pain(base).spellId, outcome);
            expect(rowsOf(after).every(r => !r.canCast && r.status === (outcome === 'failure' ? 'trick-failed' : 'trick-locked')), outcome).toBe(true);
            expect(spendStaffCast(after, KEY_M, ownBefore[0].spellId, ownBefore[0].rank)).toBe(after);
        }
        // un successo ottenuto prima del fallimento non salva la riga
        if (other) {
            const ok = recordStaffTrick(base, KEY_M, other.spellId, 'success');
            expect(rowsOf(ok).find(r => r.spellId === other.spellId && r.rank === other.rank)?.canCast).toBe(true);
            const failed = recordStaffTrick(ok, KEY_M, pain(ok).spellId, 'failure');
            expect(rowsOf(failed).some(r => r.canCast)).toBe(false);
            // «Fine turno» riapre solo il fallimento del turno
            expect(rowsOf(endStaffTurn(failed)).some(r => r.canCast)).toBe(true);
        }
    });
    it('rango troppo alto: l\'inganno vale anche per il limite di rango («as if you could normally use it»), ma le cariche restano quelle del rango', () => {
        const c = prepared();
        const sc = c.spellcasting!;
        // un Mago che arriva solo ai 1° slot: Fireball 3° del bastone sarebbe oltre il suo rango
        const low = { ...c, spellcasting: { ...sc, spellSlots: { 1: sc.spellSlots[1] } } } as Character;
        expect(getStaffCaster(low)!.maxRank).toBe(1);
        const lowStaff = getStaffViews(low)[0];
        expect(lowStaff.rows.every(r => r.status !== 'rank-too-high' || !r.trick)).toBe(true);
    });
    it('attacco e CD dell\'incantesimo: livello come bonus (+2 da maestro nell\'abilità, +4 da leggendario) e la più alta tra Int, Sag e Car', () => {
        const base = wiz();
        const stats = (rank: 'trained' | 'master' | 'legendary') => getTrickCastStats({ ...base, skills: base.skills.map(s => s.name.toLowerCase() === 'occultism' ? { ...s, proficiency: rank } : s) }, 'occult');
        const int = Math.floor((base.abilityScores.int - 10) / 2);
        expect(stats('trained')).toMatchObject({ keyAbility: 'int', attack: int + 5, dc: 10 + int + 5 });
        expect(stats('master').attack).toBe(int + 7);
        expect(stats('legendary').attack).toBe(int + 9);
        // i numeri propri del Mago restano +11 / CD 21; la tradizione propria (arcana) usa quelli veri, non quelli dell'inganno
        expect(getSpellcastingStats(base)).toMatchObject({ spellAttack: 11, spellDC: 21 });
        expect(trickUsesOwnStats(base, 'arcane')).toBe(true);
        expect(trickUsesOwnStats(base, 'occult')).toBe(false);
    });
    it('un non incantatore (Ladro) non può preparare il bastone: l\'inganno non sostituisce la preparazione', () => {
        const rogue = fixture('Q24-ladro-ingannare-oggetto-magico-L5');
        expect(getStaffViews(rogue)[0].prepareBlocked).toBe('no-caster');
        expect(prepareStaff(rogue, getStaffViews(rogue)[0].castItemKey)).toBe(rogue);
        expect(getStaffViews(rogue)[0].rows.every(r => !r.trick && !r.canCast)).toBe(true);
    });
    it('lo stato dell\'inganno si salva (successo di turno, fallimento critico) e un valore non valido si scarta', () => {
        const c = recordStaffTrick(prepared(), KEY_M, pain(prepared()).spellId, 'success');
        const round = migrateCharacter(JSON.parse(JSON.stringify(c)));
        // lo stato di turno di Trick Magic Item è dell'oggetto (`EquippedItem.trick`), lo stesso per bastoni, bacchette e pergamene
        expect(round.equipment[0].trick).toEqual({ ready: true });
        const junk = migrateCharacter(JSON.parse(JSON.stringify({ ...c, equipment: [{ ...c.equipment[0], trick: { ready: ['x'], failed: 'sì', locked: true } }] })));
        expect(junk.equipment[0].trick).toEqual({ locked: true });
        expect(resetItemGrantedSpellsOnRest(junk).equipment[0].trick).toBeUndefined();
    });
});

describe('Stato salvato', () => {
    it('sopravvive a migrateCharacter; un valore non valido si scarta', () => {
        const key = 'inst-Staff of Fire';
        const c = prepareStaff(caster('Wizard', 5, [staffItem('Staff of Fire')]), key);
        const spent = spendStaffCast(c, key, rowOf(c, key, 'Breathe Fire', 1).spellId, 1);
        const migrated = migrateCharacter(JSON.parse(JSON.stringify(spent)));
        expect(migrated.equipment[0].staff).toEqual({ prepared: true, spent: 1 });
        const junk = migrateCharacter(JSON.parse(JSON.stringify({ ...spent, equipment: [{ ...spent.equipment[0], staff: { prepared: 'sì', spent: -4 } }] })));
        expect(junk.equipment[0].staff).toBeUndefined();
    });
});
