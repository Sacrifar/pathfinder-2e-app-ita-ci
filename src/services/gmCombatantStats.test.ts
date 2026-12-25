import { describe, expect, it } from 'vitest';
import {
    appendToNote, acFieldOperation, hpFieldOperation, maxFieldOperation, noteFieldOperation, tempFieldOperation,
    applyDamage, applyHeal, applyHpExpression, applyStatsOp, cleanNote, isDowned, parseAc, parseHpExpression, reconcileStats, setHpMax, setHpTemp, setHpValue,
    statblockStats, withStatblockDefaults, healthBand, HEALTH_BANDS, isHealthBand, publishedHealthBand, withHealthBands, type CombatantStats, type StatsOp,
} from './gmCombatantStats';
import { mergeMonsterStats, splitMonsterStats } from './gmRollSecrets';
import type { InitiativeEntry } from './gmSessionLogic';

const entry = (id: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id, total: 10, isMonster: true, dex: 2, order: 1, ...extra });

describe('danno e cura', () => {
    it('il danno toglie PF', () => {
        expect(applyDamage({ value: 12, max: 12, temp: 0 }, 7)).toMatchObject({ value: 5, max: 12 });
    });
    it('il danno consuma prima i PF temporanei', () => {
        expect(applyDamage({ value: 12, max: 12, temp: 3 }, 7)).toEqual({ value: 8, max: 12, temp: 0 });
        expect(applyDamage({ value: 12, max: 12, temp: 9 }, 7)).toEqual({ value: 12, max: 12, temp: 2 });
    });
    it('i PF non scendono sotto 0', () => {
        expect(applyDamage({ value: 3, max: 12 }, 50).value).toBe(0);
    });
    it('la cura non supera il massimo', () => {
        expect(applyHeal({ value: 5, max: 12 }, 20)).toMatchObject({ value: 12 });
        expect(applyHeal({ value: 5, max: 12 }, 3).value).toBe(8);
    });
    it('importi nulli, negativi o non numerici non cambiano nulla', () => {
        const hp = { value: 5, max: 12, temp: 1 };
        expect(applyDamage(hp, 0)).toBe(hp);
        expect(applyDamage(hp, -3)).toBe(hp);
        expect(applyDamage(hp, NaN)).toBe(hp);
        expect(applyHeal(hp, -3)).toBe(hp);
    });
    it('imposta, massimo e temporanei', () => {
        expect(setHpValue({ value: 5, max: 12 }, 30).value).toBe(12);
        expect(setHpValue({ value: 5, max: 12 }, -2).value).toBe(0);
        expect(setHpMax({ value: 12, max: 12 }, 8)).toMatchObject({ max: 8, value: 8 });
        expect(setHpMax({ value: 5, max: 12 }, 20)).toMatchObject({ max: 20, value: 5 });
        expect(setHpTemp({ value: 5, max: 12, temp: 4 }, 2).temp).toBe(2);
        expect(setHpTemp({ value: 5, max: 12 }, -2).temp).toBe(0);
    });
});

describe('isDowned', () => {
    it('a 0 PF è a terra', () => {
        expect(isDowned({ value: 0, max: 12 })).toBe(true);
        expect(isDowned({ value: 1, max: 12 })).toBe(false);
        expect(isDowned(undefined)).toBe(false);
    });
});

describe('campo PF unico', () => {
    it('interpreta il segno', () => {
        expect(parseHpExpression('-4')).toEqual({ kind: 'damage', amount: 4 });
        expect(parseHpExpression('+4')).toEqual({ kind: 'heal', amount: 4 });
        expect(parseHpExpression('=12')).toEqual({ kind: 'set', amount: 12 });
        expect(parseHpExpression('12')).toEqual({ kind: 'set', amount: 12 });
        expect(parseHpExpression(' − 7 ')).toEqual({ kind: 'damage', amount: 7 });
    });
    it('un\'espressione imposta il risultato', () => {
        expect(parseHpExpression('30-4')).toEqual({ kind: 'set', amount: 26 });
        expect(parseHpExpression('=10+5')).toEqual({ kind: 'set', amount: 15 });
    });
    it('testo non valido = null, mai NaN', () => {
        for (const bad of ['abc', '', '  ', '-', '+', '=', '-4+1', '4-', '1.5', '--4', '10-30', '0x10', '1e3', '999999', '-0']) {
            expect(parseHpExpression(bad), bad).toBeNull();
        }
    });
    it('applica al combattente: scrivere «-7» su 12/12 dà 5/12', () => {
        expect(applyHpExpression({ value: 12, max: 12, temp: 0 }, '-7')).toMatchObject({ value: 5, max: 12 });
        expect(applyHpExpression({ value: 5, max: 12 }, '+20')).toMatchObject({ value: 12 });
        expect(applyHpExpression({ value: 5, max: 12 }, '=9')).toMatchObject({ value: 9 });
        expect(applyHpExpression({ value: 5, max: 12 }, '30-4')).toMatchObject({ value: 12 });
        expect(applyHpExpression({ value: 5, max: 12 }, 'abc')).toBeNull();
    });
    it('senza PF: solo «imposta» li crea, danno e cura non fanno nulla', () => {
        expect(applyHpExpression(undefined, '20')).toEqual({ value: 20, max: 20, temp: 0 });
        expect(applyHpExpression(undefined, '-3')).toBeNull();
        expect(applyHpExpression(undefined, '+3')).toBeNull();
        expect(applyHpExpression(undefined, '0')).toBeNull();
    });
});

describe('valori iniziali dallo statblock', () => {
    it('PF e CA del mostro', () => {
        expect(statblockStats({ hp: 12, ac: 16 })).toEqual({ hp: { value: 12, max: 12, temp: 0 }, ac: 16 });
        expect(statblockStats(undefined)).toEqual({});
        expect(statblockStats({ hp: 0, ac: 0 })).toEqual({});
    });
    it('i valori della riga vincono, il resto viene dallo statblock', () => {
        const own = entry('a', { hp: { value: 3, max: 12, temp: 0 } });
        expect(withStatblockDefaults(own, { hp: 12, ac: 16 })).toEqual({ ...own, ac: 16 });
        const full = entry('b', { hp: { value: 3, max: 12 }, ac: 14 });
        expect(withStatblockDefaults(full, { hp: 12, ac: 16 })).toBe(full);
    });
});

describe('campi accessori', () => {
    it('commento e CA', () => {
        expect(cleanNote('  a   terra\nvelenoso  ')).toBe('a terra velenoso');
        expect(cleanNote('x'.repeat(500))).toHaveLength(200);
        expect(parseAc('16')).toBe(16);
        for (const bad of ['', 'abc', '-1', '100', '1.5']) expect(parseAc(bad), bad).toBeNull();
    });
});

describe('note-append: riga di commento aggiunta al valore letto (L-E5b-2)', () => {
    it('aggiunge dopo il commento esistente con « · » e parte da zero senza commento', () => {
        expect(applyStatsOp({ note: 'ferito' }, { kind: 'note-append', value: 'Effetto: Maledizione' })!.note).toBe('ferito · Effetto: Maledizione');
        expect(applyStatsOp({}, { kind: 'note-append', value: 'Effetto: Maledizione' })!.note).toBe('Effetto: Maledizione');
    });
    it('due aggiunte di fila si sommano e la stessa riga non si duplica', () => {
        const first = applyStatsOp({ note: 'a' }, { kind: 'note-append', value: 'Effetto: X' })!;
        const second = applyStatsOp(first, { kind: 'note-append', value: 'Effetto: Y' })!;
        expect(second.note).toBe('a · Effetto: X · Effetto: Y');
        expect(applyStatsOp(second, { kind: 'note-append', value: 'effetto: x' })).toBeNull();
    });
    it('doppione = riga intera uguale, non sottostringa: «X» si aggiunge anche se c\'e\' gia\' «X Curse»', () => {
        expect(appendToNote('Effetto: X Curse', 'Effetto: X')).toBe('Effetto: X Curse · Effetto: X');
        expect(appendToNote('a · Effetto: X Curse · b', 'Effetto: X')).toBe('a · Effetto: X Curse · b · Effetto: X');
        // una sottostringa dentro un commento libero non conta
        expect(appendToNote('vedi Effetto: X ieri', 'Effetto: X')).toBe('vedi Effetto: X ieri · Effetto: X');
        // la riga intera, anche in mezzo, e' un doppione
        expect(appendToNote('a · Effetto: X · b', 'Effetto: X')).toBe('a · Effetto: X · b');
    });
    it('lo stesso effetto inviato prima in inglese e poi in italiano resta una sola riga', () => {
        const english = applyStatsOp({}, { kind: 'note-append', value: 'Effect: Stumbling Curse', alternatives: ['Effetto: Maledizione dell\'inciampo'] })!;
        expect(english.note).toBe('Effect: Stumbling Curse');
        expect(applyStatsOp(english, { kind: 'note-append', value: 'Effetto: Maledizione dell\'inciampo', alternatives: ['Effect: Stumbling Curse'] })).toBeNull();
        // e al contrario
        const italian = applyStatsOp({}, { kind: 'note-append', value: 'Effetto: Maledizione dell\'inciampo', alternatives: ['Effect: Stumbling Curse'] })!;
        expect(applyStatsOp(italian, { kind: 'note-append', value: 'Effect: Stumbling Curse', alternatives: ['Effetto: Maledizione dell\'inciampo'] })).toBeNull();
    });
    it('tronca in modo sicuro: mai oltre 200 caratteri, il commento del GM resta intero, niente mezza coppia surrogata', () => {
        const long = 'x'.repeat(150);
        const cut = appendToNote(long, `Effetto: ${'y'.repeat(100)}`);
        expect(cut.length).toBeLessThanOrEqual(200);
        expect(cut.startsWith(long + ' · Effetto: y')).toBe(true);
        expect(cut.endsWith('…')).toBe(true);
        // il taglio cade a meta' di un'emoji (due unita'): la mezza coppia viene tolta
        const emoji = appendToNote('a'.repeat(187), '\u{1F480}'.repeat(6));
        expect(emoji).toBe(`${'a'.repeat(187)} · ${'\u{1F480}'.repeat(4)}…`);
        expect(emoji.length).toBeLessThanOrEqual(200);
        expect(/[\ud800-\udbff]…$/.test(emoji)).toBe(false);
        // commento che non lascia posto: resta com'e'
        const full = 'z'.repeat(198);
        expect(appendToNote(full, 'Effetto: X')).toBe(full);
        expect(applyStatsOp({ note: full }, { kind: 'note-append', value: 'Effetto: X' })).toBeNull();
    });
    it('un commento fuori misura gia\' memorizzato viene riportato a 200 e la riga vuota non cambia nulla', () => {
        expect(appendToNote('q'.repeat(300), 'Effetto: X')).toHaveLength(200);
        expect(appendToNote('ok', '   ')).toBe('ok');
    });
});

describe('operazioni applicate ai dati letti alla scrittura', () => {
    const goblin: CombatantStats = { hp: { value: 12, max: 12, temp: 0 }, ac: 16, note: 'ferito' };
    const damage = (amount: number): StatsOp => ({ kind: 'hp', expression: { kind: 'damage', amount } });
    it('due danni di fila si sommano: 12 -4 -3 = 5, non 9', () => {
        const once = applyStatsOp(goblin, damage(4))!;
        expect(applyStatsOp(once, damage(3))!.hp).toMatchObject({ value: 5, max: 12 });
    });
    it('cura, imposta, temporanei e massimi', () => {
        expect(applyStatsOp({ ...goblin, hp: { value: 5, max: 12 } }, { kind: 'hp', expression: { kind: 'heal', amount: 20 } })!.hp).toMatchObject({ value: 12 });
        expect(applyStatsOp(goblin, { kind: 'hp', expression: { kind: 'set', amount: 3 } })!.hp).toMatchObject({ value: 3 });
        expect(applyStatsOp(goblin, { kind: 'temp', value: 4 })!.hp).toMatchObject({ temp: 4 });
        expect(applyStatsOp(goblin, { kind: 'max', value: 8 })!.hp).toMatchObject({ max: 8, value: 8 });
        expect(applyStatsOp({}, { kind: 'max', value: 8 })!.hp).toEqual({ value: 8, max: 8, temp: 0 });
    });
    it('senza PF memorizzati si parte dallo statblock', () => {
        const defaults = statblockStats({ hp: 12, ac: 16 });
        const next = applyStatsOp({}, damage(7), defaults)!;
        expect(next).toEqual({ hp: { value: 5, max: 12, temp: 0 }, ac: 16 });
        // i valori già memorizzati vincono sullo statblock
        expect(applyStatsOp({ hp: { value: 3, max: 12 } }, damage(1), defaults)!.hp).toMatchObject({ value: 2 });
        expect(applyStatsOp({}, damage(7))).toBeNull();
    });
    it('CA e commento; commento vuoto lo toglie; valori fuori range = nessuna modifica', () => {
        expect(applyStatsOp(goblin, { kind: 'ac', value: 18 })).toMatchObject({ ac: 18, note: 'ferito' });
        expect(applyStatsOp(goblin, { kind: 'note', value: '  ' })).not.toHaveProperty('note');
        expect(applyStatsOp(goblin, { kind: 'note', value: ' a  terra ' })).toMatchObject({ note: 'a terra' });
        expect(applyStatsOp(goblin, { kind: 'ac', value: 100 })).toBeNull();
        expect(applyStatsOp(goblin, { kind: 'temp', value: -1 })).toBeNull();
        expect(applyStatsOp(goblin, { kind: 'max', value: 0 })).toBeNull();
        expect(applyStatsOp({}, { kind: 'temp', value: 2 })).toBeNull();
    });
    it('riconciliazione: toglie i combattenti usciti, non sovrascrive quelli memorizzati, prende i nuovi', () => {
        const stored = { a: { ac: 10 }, gone: { ac: 11 } };
        const { stats, changed } = reconcileStats(stored, { a: { ac: 99 }, b: { ac: 12 }, other: { ac: 13 } }, ['a', 'b']);
        expect(stats).toEqual({ a: { ac: 10 }, b: { ac: 12 } });
        expect(changed).toBe(true);
        expect(reconcileStats({ a: { ac: 10 } }, { a: { ac: 99 } }, ['a'])).toEqual({ stats: { a: { ac: 10 } }, changed: false });
    });
});

describe('cosa invia ogni campo dell\'editor', () => {
    const goblin: CombatantStats = { hp: { value: 12, max: 12, temp: 2 }, ac: 16, note: 'ferito' };
    it('«-7» nel campo danno/cura = operazione di danno 7; «+4» cura, «=12» imposta', () => {
        expect(hpFieldOperation(goblin, '-7')).toEqual({ kind: 'hp', expression: { kind: 'damage', amount: 7 } });
        expect(hpFieldOperation(goblin, '+4')).toEqual({ kind: 'hp', expression: { kind: 'heal', amount: 4 } });
        expect(hpFieldOperation(goblin, '=12')).toEqual({ kind: 'hp', expression: { kind: 'set', amount: 12 } });
    });
    it('testo non valido, o danno senza PF sullo schermo = nessuna operazione (l\'editor mostra l\'errore)', () => {
        expect(hpFieldOperation(goblin, 'abc')).toBeNull();
        expect(hpFieldOperation(goblin, '-4+1')).toBeNull();
        expect(hpFieldOperation({}, '-7')).toBeNull();
        expect(hpFieldOperation({}, '=20')).toEqual({ kind: 'hp', expression: { kind: 'set', amount: 20 } });
    });
    it('CA vuota o non valida = nessuna operazione: il campo torna alla CA mostrata', () => {
        expect(acFieldOperation(goblin, '')).toBeNull();
        expect(acFieldOperation(goblin, '  ')).toBeNull();
        expect(acFieldOperation(goblin, 'abc')).toBeNull();
        expect(acFieldOperation(goblin, '16')).toBeNull();
        expect(acFieldOperation(goblin, '18')).toEqual({ kind: 'ac', value: 18 });
    });
    it('PF temporanei, massimi e commento: solo se cambiano e hanno senso', () => {
        expect(tempFieldOperation(goblin, '5')).toEqual({ kind: 'temp', value: 5 });
        expect(tempFieldOperation(goblin, '2')).toBeNull();
        expect(tempFieldOperation(goblin, '')).toBeNull();
        expect(tempFieldOperation({}, '3')).toBeNull();
        expect(maxFieldOperation(goblin, '20')).toEqual({ kind: 'max', value: 20 });
        expect(maxFieldOperation(goblin, '0')).toBeNull();
        expect(maxFieldOperation(goblin, '12')).toBeNull();
        expect(maxFieldOperation({}, '9')).toEqual({ kind: 'max', value: 9 });
        expect(noteFieldOperation(goblin, '  ferito ')).toBeNull();
        expect(noteFieldOperation(goblin, '')).toEqual({ kind: 'note', value: '' });
        expect(noteFieldOperation(goblin, 'avvelenato')).toEqual({ kind: 'note', value: 'avvelenato' });
    });
});

describe('archiviazione solo GM', () => {
    const gmView = [
        entry('g1', { name: 'Goblin 1', hp: { value: 12, max: 12, temp: 0 }, ac: 16, note: 'ha la chiave', initiativeSkill: 'stealth' }),
        entry('g2', { name: 'Goblin 2', hp: { value: 5, max: 12, temp: 3 } }),
        entry('o1', { name: 'Orco' }),
    ];
    it('le voci pubbliche non contengono hp, ac, note', () => {
        const { monsters, stats } = splitMonsterStats(gmView);
        for (const m of monsters) {
            expect(m).not.toHaveProperty('hp');
            expect(m).not.toHaveProperty('ac');
            expect(m).not.toHaveProperty('note');
        }
        expect(JSON.stringify(monsters)).not.toContain('ha la chiave');
        expect(Object.keys(stats)).toEqual(['g1', 'g2']);
        expect(stats.g1).toEqual({ hp: { value: 12, max: 12, temp: 0 }, ac: 16, note: 'ha la chiave' });
    });
    it('split + merge ridà la vista del GM', () => {
        const { monsters, stats } = splitMonsterStats(gmView);
        expect(mergeMonsterStats(monsters, stats)).toEqual(gmView);
    });
    it('senza documento (sessione vecchia) la tabella resta com\'è', () => {
        const table = [entry('a')];
        expect(mergeMonsterStats(table, undefined)).toEqual(table);
    });
    it('un valore già sulla voce non viene sovrascritto', () => {
        const merged = mergeMonsterStats([entry('a', { ac: 20 })], { a: { ac: 10, note: 'x' } });
        expect(merged[0]).toMatchObject({ ac: 20, note: 'x' });
    });
    it('una voce senza statistiche non finisce nella mappa', () => {
        expect(splitMonsterStats([entry('a')]).stats).toEqual({});
    });
});

describe('F6 L3: banda di salute (mai il numero di PF)', () => {
    const band = (value: number, max: number) => healthBand({ value, max });
    it('PF pieni → illeso; metà → ferito; 1/12 → quasi a terra; 0 → a terra', () => {
        expect(band(12, 12)).toBe('unhurt');
        expect(band(6, 12)).toBe('wounded');
        expect(band(1, 12)).toBe('critical');
        expect(band(0, 12)).toBe('downed');
    });
    it('soglie: 11/12 ferito, 50% ferito, appena sotto il 50% grave, 25% quasi a terra, appena sopra il 25% grave', () => {
        expect(band(11, 12)).toBe('wounded');
        expect(band(50, 100)).toBe('wounded');
        expect(band(49, 100)).toBe('badly');
        expect(band(26, 100)).toBe('badly');
        expect(band(25, 100)).toBe('critical');
        expect(band(3, 12)).toBe('critical');
        expect(band(4, 12)).toBe('badly');
    });
    it('massimo 0, dati mancanti o non numerici → nessuna banda (niente «a terra» fantasma)', () => {
        expect(band(0, 0)).toBeUndefined();
        expect(band(5, 0)).toBeUndefined();
        expect(healthBand(undefined)).toBeUndefined();
        expect(healthBand(null)).toBeUndefined();
        expect(healthBand({ value: Number.NaN, max: 12 })).toBeUndefined();
        expect(healthBand({ value: 5, max: Number.NaN })).toBeUndefined();
        expect(healthBand({ value: '5' as unknown as number, max: '12' as unknown as number })).toBeUndefined();
    });
    it('PF sopra il massimo → illeso; PF temporanei non cambiano la banda', () => {
        expect(band(15, 12)).toBe('unhurt');
        expect(healthBand({ value: 6, max: 12, temp: 50 })).toBe('wounded');
    });
    it('isHealthBand accetta solo le cinque bande', () => {
        expect(HEALTH_BANDS.every(isHealthBand)).toBe(true);
        expect(isHealthBand('hurt')).toBe(false);
        expect(isHealthBand(undefined)).toBe(false);
    });
    it('publishedHealthBand: spento o combattente nascosto → niente', () => {
        expect(publishedHealthBand({ hp: { value: 6, max: 12 } }, true)).toBe('wounded');
        expect(publishedHealthBand({ hp: { value: 6, max: 12 } }, false)).toBeUndefined();
        expect(publishedHealthBand({ hp: { value: 6, max: 12 }, healthHidden: true }, true)).toBeUndefined();
        expect(publishedHealthBand({}, true)).toBeUndefined();
    });
    it('withHealthBands: aggiunge, aggiorna e toglie la banda; stessa lista se non cambia nulla; sconosciuto = lascia com\'è', () => {
        const table = [entry('a', { hp: { value: 6, max: 12 } }), entry('b', { hp: { value: 12, max: 12 }, healthHidden: true }), entry('c')];
        const on = withHealthBands(table, true);
        expect(on.map(e => e.healthBand)).toEqual(['wounded', undefined, undefined]);
        expect('healthBand' in on[1]).toBe(false);
        expect(withHealthBands(on, true)).toBe(on);
        const off = withHealthBands(on, false);
        expect(off.some(e => 'healthBand' in e)).toBe(false);
        expect(withHealthBands(on, undefined)).toBe(on);
    });
    it('la banda sopravvive a splitMonsterStats e i PF no: il documento pubblico ha healthBand e non hp', () => {
        const published = splitMonsterStats(withHealthBands([entry('a', { hp: { value: 6, max: 12 }, ac: 15, note: 'x' })], true)).monsters[0];
        expect(published.healthBand).toBe('wounded');
        expect(JSON.stringify(published)).not.toMatch(/"hp"|"ac"|"note"/);
    });
});
