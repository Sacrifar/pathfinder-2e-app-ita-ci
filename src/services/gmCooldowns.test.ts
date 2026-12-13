import { describe, expect, it } from 'vitest';
import {
    applyStatsOp, markReady, resetCooldown, sanitizeCooldowns, startCooldown, tickCooldowns, useCooldown, MAX_COOLDOWN_KEYS, MAX_COOLDOWN_ROUNDS,
    type CombatantStats, type Cooldowns,
} from './gmCombatantStats';
import { mergeMonsterStats, splitMonsterStats } from './gmRollSecrets';
import { cooldownTickTarget, type InitiativeEntry } from './gmSessionLogic';

const entry = (id: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id, total: 10, isMonster: true, dex: 0, order: 0, ...extra });
const BREATH = 'Breath Weapon';
const blank = (): CombatantStats => ({});
const startCooldownOf = (): CombatantStats => startCooldown(blank(), BREATH, 3, 2);

describe('F6 L17-5: archiviazione solo GM dei contatori', () => {
    const cooldowns: Cooldowns = { [BREATH]: { left: 2, tickedRound: 3, used: 1 }, Rage: { left: 0, ready: true } };

    it('split: il documento pubblico non contiene cooldowns, il documento GM sì', () => {
        const { monsters, stats } = splitMonsterStats([entry('a', { hp: { value: 5, max: 9 }, cooldowns })]);
        expect(monsters[0]).not.toHaveProperty('cooldowns');
        expect(JSON.stringify(monsters)).not.toMatch(/Breath Weapon|cooldowns/);
        expect(stats.a.cooldowns).toEqual(cooldowns);
        expect(stats.a.hp).toEqual({ value: 5, max: 9 });
    });

    it('un mostro con soli contatori finisce comunque nel documento GM', () => {
        const { monsters, stats } = splitMonsterStats([entry('a', { cooldowns })]);
        expect(monsters[0]).not.toHaveProperty('cooldowns');
        expect(stats.a).toEqual({ cooldowns });
    });

    it('round trip split -> merge restituisce la tabella del GM', () => {
        const gmView = [entry('a', { hp: { value: 5, max: 9 }, ac: 15, note: 'x', cooldowns }), entry('b')];
        const { monsters, stats } = splitMonsterStats(gmView);
        const merged = mergeMonsterStats(monsters, stats);
        expect(merged[0].cooldowns).toEqual(cooldowns);
        expect(merged[0].hp).toEqual({ value: 5, max: 9 });
        expect(merged[1]).toEqual(entry('b'));
    });

    it('un campo inatteso viene scartato in uscita e in lettura', () => {
        const dirty = { [BREATH]: { left: 2, evil: 'x', tickedRound: 1, nested: { a: 1 } } } as unknown as Cooldowns;
        const out = splitMonsterStats([entry('a', { cooldowns: dirty })]).stats.a.cooldowns;
        expect(out).toEqual({ [BREATH]: { left: 2, tickedRound: 1 } });
        const read = mergeMonsterStats([entry('a')], { a: { cooldowns: dirty } as CombatantStats });
        expect(read[0].cooldowns).toEqual({ [BREATH]: { left: 2, tickedRound: 1 } });
    });

    it('un documento corrotto non rompe la lettura', () => {
        const stats = { a: { hp: { value: 1, max: 2 }, cooldowns: 'boom' } } as unknown as Record<string, CombatantStats>;
        const merged = mergeMonsterStats([entry('a')], stats);
        expect(merged[0].hp).toEqual({ value: 1, max: 2 });
        expect(merged[0]).not.toHaveProperty('cooldowns');
    });

    it('i contatori stanno solo nel documento GM: quelli della voce pubblica vengono ignorati, gli altri campi della voce vincono come prima', () => {
        const merged = mergeMonsterStats([entry('a', { name: 'Drago', cooldowns: { X: { left: 1 } } })], { a: { cooldowns, ac: 20 } });
        expect(merged[0].cooldowns).toEqual(cooldowns);
        expect(merged[0]).toMatchObject({ name: 'Drago', ac: 20 });
        const withoutOwn = mergeMonsterStats([entry('b', { cooldowns: { X: { left: 1 } } })], { a: { cooldowns } });
        expect(withoutOwn[0]).not.toHaveProperty('cooldowns');
        const noCooldownsInDoc = mergeMonsterStats([entry('a', { cooldowns: { X: { left: 1 } } })], { a: { ac: 20 } });
        expect(noCooldownsInDoc[0]).not.toHaveProperty('cooldowns');
    });

    it('un id come «toString» non pesca dal prototipo della mappa', () => {
        const merged = mergeMonsterStats([entry('toString')], {});
        expect(merged[0]).toEqual(entry('toString'));
    });
});

describe('sanitizeCooldowns', () => {
    it('accetta solo interi da 0, scarta il resto', () => {
        const out = sanitizeCooldowns({
            ok: { left: 2, ready: true, tickedRound: 4, used: 3 },
            neg: { left: -1 }, frac: { left: 1.5 }, text: { left: '2' }, nan: { left: Number.NaN }, huge: { left: 1e9 },
            noLeft: { ready: true }, arr: [1], nul: null,
            weird: { left: 1, ready: 'yes', tickedRound: -3, used: 2.5 },
        });
        expect(out).toEqual({ ok: { left: 2, ready: true, tickedRound: 4, used: 3 }, weird: { left: 1 } });
    });

    it('ignora ciò che non è una mappa e restituisce undefined se non resta nulla', () => {
        for (const raw of [undefined, null, 5, 'x', [], {}, { a: { left: -2 } }]) expect(sanitizeCooldowns(raw)).toBeUndefined();
    });

    it(`tiene al massimo ${MAX_COOLDOWN_KEYS} contatori`, () => {
        const many = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`Action ${i}`, { left: 1 }]));
        expect(Object.keys(sanitizeCooldowns(many)!)).toHaveLength(MAX_COOLDOWN_KEYS);
    });

    it('scarta nomi vuoti, troppo lunghi o riservati', () => {
        const out = sanitizeCooldowns(JSON.parse(`{"": {"left":1}, "${'x'.repeat(81)}": {"left":1}, "__proto__": {"left":1}, "__reserved__": {"left":1}, "Fine": {"left":1}}`));
        expect(out).toEqual({ Fine: { left: 1 } });
        expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    });
});

describe('tickCooldowns: a inizio turno del mostro', () => {
    it('il ciclo completo di un respiro con attesa 3 usato al round 2', () => {
        let m: CombatantStats = useCooldown(blank(),BREATH, 3, 2);
        expect(m.cooldowns![BREATH]).toEqual({ left: 3, tickedRound: 2, used: 1 });
        m = tickCooldowns(m, 3);
        expect(m.cooldowns![BREATH].left).toBe(2);
        m = tickCooldowns(m, 4);
        expect(m.cooldowns![BREATH].left).toBe(1);
        expect(m.cooldowns![BREATH].ready).toBeUndefined();
        m = tickCooldowns(m, 5);
        expect(m.cooldowns![BREATH]).toEqual({ left: 0, tickedRound: 5, used: 1, ready: true });
    });

    it('un contatore messo al round 2 non scala nello stesso round 2', () => {
        const m = useCooldown(blank(),BREATH, 3, 2);
        expect(tickCooldowns(m, 2)).toBe(m);
    });

    it('è idempotente: tornare indietro al turno del round 4 e avanzare di nuovo non decrementa due volte', () => {
        const atFour = tickCooldowns(tickCooldowns(useCooldown(blank(),BREATH, 3, 2), 3), 4);
        expect(atFour.cooldowns![BREATH].left).toBe(1);
        expect(tickCooldowns(atFour, 4)).toBe(atFour);
        expect(tickCooldowns(atFour, 3)).toBe(atFour); // un passo indietro al round 3: niente
        expect(tickCooldowns(tickCooldowns(atFour, 3), 4)).toBe(atFour);
    });

    it('un contatore pronto non scende sotto 0 e un contatore a 0 senza ready non diventa negativo', () => {
        const ready = markReady(blank(),BREATH);
        expect(tickCooldowns(ready, 9)).toBe(ready);
        const zero: CombatantStats = { cooldowns: { [BREATH]: { left: 0 } } };
        expect(tickCooldowns(zero, 9)).toBe(zero);
    });

    it('scala tutti i contatori in attesa e lascia stare quelli pronti', () => {
        const m: CombatantStats = { cooldowns: { A: { left: 2, tickedRound: 1 }, B: { left: 1, tickedRound: 1 }, C: { left: 0, ready: true } } };
        const next = tickCooldowns(m, 2);
        expect(next.cooldowns).toEqual({ A: { left: 1, tickedRound: 2 }, B: { left: 0, tickedRound: 2, ready: true }, C: { left: 0, ready: true } });
        expect(m.cooldowns!.A.left).toBe(2); // input intatto
    });

    it('senza contatori, o con un round non valido, restituisce lo stesso oggetto', () => {
        const none = { hp: { value: 1, max: 2 } };
        expect(tickCooldowns(none, 3)).toBe(none);
        const m = useCooldown(blank(),BREATH, 3, 2);
        expect(tickCooldowns(m, -1)).toBe(m);
        expect(tickCooldowns(m, Number.NaN)).toBe(m);
    });

    it('un contatore senza round annotato scala una volta e poi si ricorda il round', () => {
        const m: CombatantStats = { cooldowns: { A: { left: 2 } } };
        const next = tickCooldowns(m, 5);
        expect(next.cooldowns!.A).toEqual({ left: 1, tickedRound: 5 });
        expect(tickCooldowns(next, 5)).toBe(next);
    });
});

describe('useCooldown, markReady, resetCooldown (pure)', () => {
    it("useCooldown non altera le altre azioni né l'originale", () => {
        const before: CombatantStats = { hp: { value: 4, max: 9 }, cooldowns: { Rage: { left: 1, tickedRound: 1, used: 2 } } };
        const snapshot = JSON.stringify(before);
        const after = useCooldown(before, BREATH, 3, 2);
        expect(after.cooldowns!.Rage).toBe(before.cooldowns!.Rage);
        expect(after.cooldowns![BREATH]).toEqual({ left: 3, tickedRound: 2, used: 1 });
        expect(after.hp).toBe(before.hp);
        expect(JSON.stringify(before)).toBe(snapshot);
    });

    it('un secondo uso azzera l\'attesa e conta gli usi', () => {
        const once = useCooldown(blank(),BREATH, 3, 2);
        const twice = useCooldown(tickCooldowns(tickCooldowns(tickCooldowns(once, 3), 4), 5), BREATH, 2, 5);
        expect(twice.cooldowns![BREATH]).toEqual({ left: 2, tickedRound: 5, used: 2 });
    });

    it('attesa 0 = subito disponibile (una frequenza conta solo gli usi)', () => {
        expect(useCooldown(blank(),'Per day', 0, 1).cooldowns!['Per day']).toEqual({ left: 0, tickedRound: 1, used: 1, ready: true });
    });

    it('nomi del prototipo: rifiutati o trattati come inesistenti, mai ereditati', () => {
        const m = startCooldownOf();
        for (const name of ['__proto__', 'constructor', 'prototype']) {
            expect(startCooldown(m, name, 2, 1)).toBe(m);
            expect(markReady(m, name)).toBe(m);
        }
        // «toString» è un nome ammesso ma non esiste come contatore: reset non fa nulla, ready lo crea da zero
        expect(resetCooldown(m, 'toString')).toBe(m);
        expect(markReady(m, 'toString').cooldowns!.toString).toEqual({ left: 0, ready: true });
        expect(useCooldown(m, 'hasOwnProperty', 2, 1).cooldowns!.hasOwnProperty).toEqual({ left: 2, tickedRound: 1, used: 1 });
        expect(sanitizeCooldowns(JSON.parse('{"constructor":{"left":1},"prototype":{"left":1},"ok":{"left":1}}'))).toEqual({ ok: { left: 1 } });
    });

    it('il numero di usi non supera il tetto', () => {
        const worn: CombatantStats = { cooldowns: { [BREATH]: { left: 0, ready: true, used: MAX_COOLDOWN_ROUNDS } } };
        expect(useCooldown(worn, BREATH, 1, 1).cooldowns![BREATH].used).toBe(MAX_COOLDOWN_ROUNDS);
        expect(sanitizeCooldowns(useCooldown(worn, BREATH, 1, 1).cooldowns)).toBeDefined();
    });

    it('rifiuta nomi o numeri non validi e non supera il limite di contatori', () => {
        const m = useCooldown(blank(),BREATH, 3, 2);
        expect(useCooldown(m, '', 3, 2)).toBe(m);
        expect(useCooldown(m, 'X', -1, 2)).toBe(m);
        expect(useCooldown(m, 'X', 1.5, 2)).toBe(m);
        expect(useCooldown(m, 'X', 1, Number.NaN)).toBe(m);
        const full: CombatantStats = { cooldowns: Object.fromEntries(Array.from({ length: MAX_COOLDOWN_KEYS }, (_, i) => [`A${i}`, { left: 1 }])) };
        expect(useCooldown(full, 'Nuova', 1, 1)).toBe(full);
        expect(useCooldown(full, 'A3', 4, 1).cooldowns!.A3.left).toBe(4);
    });

    it('markReady: disponibile subito, conserva gli usi, è idempotente', () => {
        const used = useCooldown(blank(),BREATH, 3, 2);
        const ready = markReady(used, BREATH);
        expect(ready.cooldowns![BREATH]).toEqual({ left: 0, ready: true, tickedRound: 2, used: 1 });
        expect(markReady(ready, BREATH)).toBe(ready);
        expect(markReady(blank(),'Nuova').cooldowns!.Nuova).toEqual({ left: 0, ready: true });
    });

    it('resetCooldown: toglie il contatore (e il campo se resta vuoto); nome ignoto = stesso oggetto', () => {
        const m = useCooldown(useCooldown(blank(),BREATH, 3, 2), 'Rage', 1, 2);
        const one = resetCooldown(m, BREATH);
        expect(Object.keys(one.cooldowns!)).toEqual(['Rage']);
        expect(resetCooldown(one, 'Rage')).not.toHaveProperty('cooldowns');
        expect(resetCooldown(one, 'Nope')).toBe(one);
        expect(resetCooldown(blank(),BREATH)).toEqual({});
    });
});

describe('operazioni sul documento GM (applyStatsOp)', () => {
    it('cooldown-use poi cooldown-tick: stessa strada dei PF, nessun altro campo cambia', () => {
        const base: CombatantStats = { hp: { value: 9, max: 9 }, ac: 15 };
        const used = applyStatsOp(base, { kind: 'cooldown-use', action: BREATH, rounds: 2, round: 1 })!;
        expect(used).toMatchObject({ hp: { value: 9, max: 9 }, ac: 15, cooldowns: { [BREATH]: { left: 2, tickedRound: 1, used: 1 } } });
        const ticked = applyStatsOp(used, { kind: 'cooldown-tick', round: 2 })!;
        expect(ticked.cooldowns![BREATH].left).toBe(1);
        expect(applyStatsOp(ticked, { kind: 'cooldown-tick', round: 2 })).toBeNull(); // idempotente: nessuna scrittura
    });

    it('operazioni senza effetto = null (nessuna scrittura)', () => {
        expect(applyStatsOp({}, { kind: 'cooldown-tick', round: 3 })).toBeNull();
        expect(applyStatsOp({}, { kind: 'cooldown-reset', action: BREATH })).toBeNull();
        expect(applyStatsOp({ cooldowns: { A: { left: 0, ready: true } } }, { kind: 'cooldown-ready', action: 'A' })).toBeNull();
    });

    it('cooldown-ready e cooldown-reset', () => {
        const used = applyStatsOp({}, { kind: 'cooldown-use', action: BREATH, rounds: 3, round: 1 })!;
        expect(applyStatsOp(used, { kind: 'cooldown-ready', action: BREATH })!.cooldowns![BREATH].ready).toBe(true);
        expect(applyStatsOp(used, { kind: 'cooldown-reset', action: BREATH })).toEqual({});
    });

    it('dati letti sporchi vengono ripuliti prima di applicare l\'operazione', () => {
        const dirty = { cooldowns: { [BREATH]: { left: 2, tickedRound: 1, evil: true }, Bad: { left: -4 } } } as unknown as CombatantStats;
        const next = applyStatsOp(dirty, { kind: 'cooldown-tick', round: 2 })!;
        expect(next.cooldowns).toEqual({ [BREATH]: { left: 1, tickedRound: 2 } });
    });

    it('i campi esistenti (PF) non toccano i contatori e viceversa', () => {
        const withCooldown = applyStatsOp({}, { kind: 'cooldown-use', action: BREATH, rounds: 3, round: 1 })!;
        const hit = applyStatsOp({ ...withCooldown, hp: { value: 9, max: 9 } }, { kind: 'hp', expression: { kind: 'damage', amount: 4 } })!;
        expect(hit.hp!.value).toBe(5);
        expect(hit.cooldowns).toEqual(withCooldown.cooldowns);
    });
});

describe('F6 L17-6b: cooldown-count e cooldown-wait', () => {
    it('3/giorno: tre usi relativi si sommano, il quarto oltre il tetto lo decide la UI; il documento pubblico non ha cooldowns', () => {
        let stats: CombatantStats = {};
        for (let i = 0; i < 3; i++) stats = applyStatsOp(stats, { kind: 'cooldown-count', action: 'Spit', delta: 1 })!;
        expect(stats.cooldowns).toEqual({ Spit: { left: 0, used: 3 } });
        const { monsters, stats: gm } = splitMonsterStats([entry('a', { cooldowns: stats.cooldowns })]);
        expect(JSON.stringify(monsters)).not.toMatch(/cooldowns|Spit/);
        expect(mergeMonsterStats(monsters, gm)[0].cooldowns).toEqual(stats.cooldowns);
    });

    it('un uso toglie «pronta»; togliere usi fino a 0 dimentica il contatore vuoto; delta 0 o cattivo = nessuna scrittura', () => {
        const ready = { cooldowns: { Roar: { left: 0, ready: true, used: 1 } } } as CombatantStats;
        expect(applyStatsOp(ready, { kind: 'cooldown-count', action: 'Roar', delta: 1 })!.cooldowns).toEqual({ Roar: { left: 0, used: 2 } });
        expect(applyStatsOp(ready, { kind: 'cooldown-count', action: 'Roar', delta: -5 })!.cooldowns).toEqual({ Roar: { left: 0, ready: true } });
        expect(applyStatsOp({ cooldowns: { Spit: { left: 0, used: 2 } } }, { kind: 'cooldown-count', action: 'Spit', delta: -MAX_COOLDOWN_ROUNDS })).toEqual({});
        expect(applyStatsOp({}, { kind: 'cooldown-count', action: 'Spit', delta: 0 })).toBeNull();
        expect(applyStatsOp({}, { kind: 'cooldown-count', action: 'Spit', delta: -1 })).toBeNull();
        expect(applyStatsOp({}, { kind: 'cooldown-count', action: '__proto__', delta: 1 })).toBeNull();
        expect(applyStatsOp({}, { kind: 'cooldown-count', action: 'Spit', delta: 1.5 })).toBeNull();
    });

    it('il conteggio non tocca l\'attesa di un\'azione in ricarica', () => {
        const used = applyStatsOp({}, { kind: 'cooldown-use', action: BREATH, rounds: 3, round: 1 })!;
        const counted = applyStatsOp(used, { kind: 'cooldown-count', action: BREATH, delta: -1 })!;
        expect(counted.cooldowns![BREATH]).toEqual({ left: 3, tickedRound: 1 });
    });

    it('cooldown-wait: scende fino a pronta, risale togliendo pronta, mantiene gli usi; senza contatore = null', () => {
        const used = applyStatsOp({}, { kind: 'cooldown-use', action: BREATH, rounds: 2, round: 1 })!;
        const down = applyStatsOp(used, { kind: 'cooldown-wait', action: BREATH, delta: -1 })!;
        expect(down.cooldowns![BREATH]).toEqual({ left: 1, tickedRound: 1, used: 1 });
        const ready = applyStatsOp(down, { kind: 'cooldown-wait', action: BREATH, delta: -1 })!;
        expect(ready.cooldowns![BREATH]).toEqual({ left: 0, ready: true, tickedRound: 1, used: 1 });
        expect(applyStatsOp(ready, { kind: 'cooldown-wait', action: BREATH, delta: -1 })).toBeNull();
        expect(applyStatsOp(ready, { kind: 'cooldown-wait', action: BREATH, delta: 1 })!.cooldowns![BREATH]).toEqual({ left: 1, tickedRound: 1, used: 1 });
        expect(applyStatsOp({}, { kind: 'cooldown-wait', action: BREATH, delta: 1 })).toBeNull();
    });
});

describe('cooldownTickTarget: dove agganciare il tick al cambio di turno', () => {
    const waiting = { [BREATH]: { left: 2, tickedRound: 1 } };
    const table = [entry('goblin', { cooldowns: waiting }), entry('ogre'), entry('pc', { isMonster: false, cooldowns: waiting }), entry('wyrm', { cooldowns: { Rage: { left: 0, ready: true } } })];

    it('restituisce l\'id del mostro di turno che ha un contatore in attesa non ancora contato', () => {
        expect(cooldownTickTarget(table, 'goblin', 2)).toBe('goblin');
    });
    it('null se già contato in quel round, se è un giocatore, se non ha contatori in attesa o se l\'id è ignoto', () => {
        expect(cooldownTickTarget(table, 'goblin', 1)).toBeNull();
        expect(cooldownTickTarget(table, 'pc', 2)).toBeNull();
        expect(cooldownTickTarget(table, 'ogre', 2)).toBeNull();
        expect(cooldownTickTarget(table, 'wyrm', 2)).toBeNull();
        expect(cooldownTickTarget(table, 'nobody', 2)).toBeNull();
    });
});
