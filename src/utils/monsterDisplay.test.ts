import { describe, expect, it } from 'vitest';
import type { MonsterSpellcasting } from '../data/gmMonsters';
import { en } from '../i18n/en';
import { it as itDictionary } from '../i18n/it';
import { attackDamageRolls, describeSpellcasting, monsterTraitLabel, spellRankLabel, tidyStatNote } from './monsterDisplay';

const t = (key: string) => key;

describe('tidyStatNote', () => {
    it('la nota PF di Angelic Chorus (PF max 210): niente «Thresholds» ripetuto e niente soglia uguale ai PF massimi', () => {
        expect(tidyStatNote('(4 segments); Thresholds 210 (4 segments); Thresholds 140 (3 segments), 70 (2 segments)', 210))
            .toBe('(4 segments); Thresholds 140 (3 segments), 70 (2 segments)');
    });
    it('senza PF massimi le voci si fondono ma nessuna soglia viene scartata', () => {
        expect(tidyStatNote('(4 segments); Thresholds 210 (4 segments); Thresholds 140 (3 segments), 70 (2 segments)'))
            .toBe('(4 segments); Thresholds 210 (4 segments), 140 (3 segments), 70 (2 segments)');
    });
    it('Omox Slime Pool (PF max 315): nessuna soglia uguale ai PF, la nota resta com\'e\'', () => {
        expect(tidyStatNote('4 segments); Thresholds 210 (3 segments), 105 (2 segments)', 315))
            .toBe('4 segments); Thresholds 210 (3 segments), 105 (2 segments)');
    });
    it('se tutte le soglie valgono i PF massimi, la voce sparisce', () => {
        expect(tidyStatNote('Thresholds 50 (2 segments); other', 50)).toBe('other');
        expect(tidyStatNote('Thresholds 50 (2 segments)', 50)).toBe('');
    });
    it('note senza ripetizioni restano com\'erano', () => {
        expect(tidyStatNote('22 with shed scales')).toBe('22 with shed scales');
        expect(tidyStatNote('Thresholds 20 (2 segments); other note')).toBe('Thresholds 20 (2 segments); other note');
        expect(tidyStatNote('')).toBe('');
    });
});

describe('attackDamageRolls', () => {
    it.each([
        ['1d6 (fire, persistent)', '1d6 (fuoco, persistente)', '', '1d6', ''],
        ['1d6 fire (persistent, DC 15 save)', '1d6 fuoco (persistente, TS CD 15)', '', '1d6', ''],
        ['1d6 (persistent fire damage)', '1d6 (danni persistenti da fuoco)', '', '1d6', ''],
        ['1d6 (persistent spirit damage)', '1d6 (danni spirituali persistenti)', '', '1d6', ''],
        ['1d6 (bleed damage)', '1d6 (da sanguinamento)', '', '1d6', ''],
        ['1d6 acid (splash damage)', '1d6 acido (danni a spargimento)', '', '', '1d6'],
        ['(1d6 persistent fire)', '(1d6 fuoco persistente)', '', '1d6', ''],
        ['(2d6+3 slashing)', '(2d6+3 tagliente)', '2d6+3', '', ''],
        ['grab plus 2d6 + 3 slashing (magical, bleed)', 'afferrare più 2d6 + 3 tagliente (magico, sanguinamento)', '2d6+3', '', ''],
        ['2d6 + 3 slashing plus 1d6 (magical; bleed)', '2d6 + 3 tagliente e 1d6 (magico; sanguinamento)', '2d6+3', '1d6', ''],
        ['1d6 fire (splash; not persistent)', '1d6 fuoco (a spargimento; non persistente)', '', '', '1d6'],
        ['1d6 acid (no splash)', '1d6 acido (senza spargimento)', '1d6', '', ''],
    ])('categorie fra parentesi in EN e IT, %s / %s', (english, italian, initial, persistent, splash) => {
        for (const text of [english, italian]) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial, persistent, splash });
        }
    });
    it('legge il tipo in tutta la parentesi e tiene le note fuori dai dadi', () => {
        for (const text of [
            '1d6 fire (persistent damage)', '1d6 (bleed damage)', '1d6 (fire, persistent)',
            '1d6 (danni persistenti da fuoco)', '1d6 (da sanguinamento)', '1d6 fuoco (persistente, TS CD 15)',
            '(1d6 fuoco persistente)', '(1d6 persistent fire damage)', '1d6 (danni da sanguinamento, CD 15)',
            '1d6 fire (persistent damage, ends on a DC 15 flat check)',
        ]) expect.soft(attackDamageRolls(text), text).toEqual({ initial: '', persistent: '1d6', splash: '' });
        for (const text of ['1d6 acid (splash damage)', '1d6 (danni da acido a spargimento)']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '', persistent: '', splash: '1d6' });
        }
        for (const text of ['(2d6+3 tagliente)', '(2d6 + 3 slashing damage)', '2d6+3 slashing (or persistent bleed)',
            '2d6+3 slashing (1d6 persistent fire on a failure)', '2d6+3 tagliente (se fallisce, sanguinamento)',
            '2d6+3 slashing (persistent bleed on a critical hit)', '2d6+3 tagliente (sanguinamento solo sul critico)',
            '2d6+3 tagliente (3 m, 1d6 fuoco persistente)', '2d6+3 tagliente (CD 18, 1d6 sanguinamento)']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '2d6+3', persistent: '', splash: '' });
        }
    });
    it.each([
        ['1d8+4 tagliente con 1d4 round', '1d8+4', ''],
        ['1d8+4 slashing with 1d6 bleed', '1d8+4', '1d6'],
        ['1d8+4 tagliente più 1d4 sanguinamento ed altri 1d6', '1d8+4+1d6', '1d4'],
        ['2d6+3 slashing (bleed)', '2d6+3', ''],
        ['2d6+3 slashing plus 1d6 slashing (bleed)', '2d6+3', '1d6'],
        ['2d6+3 slashing plus 1d6 fire (bleed)', '2d6+3', '1d6'],
        ['2d6+3 tagliente più 1d6 tagliente (sanguinamento)', '2d6+3', '1d6'],
        ['1d8+4 tagliente più 1d6 fuoco (persistente CD 15)', '1d8+4', '1d6'],
        ['1d8+4 slashing plus 1d6 fire (persistent DC 15)', '1d8+4', '1d6'],
    ])('seguiti 2: %s', (text, initial, persistent) => {
        expect(attackDamageRolls(text)).toEqual({ initial, persistent, splash: '' });
    });
    it.each(['turn', 'turns', 'minute', 'minutes', 'hour', 'hours'])('esclude la durata in %s dal danno', unit => {
        expect(attackDamageRolls('1d6 fire for 1d4 ' + unit)).toEqual({ initial: '1d6', persistent: '', splash: '' });
    });
    it.each(['turno', 'turni', 'minuto', 'minuti', 'ora', 'ore'])('esclude la durata in %s dal danno', unit => {
        expect(attackDamageRolls('1d6 fuoco per 1d4 ' + unit)).toEqual({ initial: '1d6', persistent: '', splash: '' });
    });
    it('separa le altre congiunzioni davanti ai dadi del persistente', () => {
        for (const text of ['2d6 tagliente ed 1d6 sanguinamento', '2d6 tagliente con 1d6 fuoco persistente',
            '2d6 tagliente e altri 1d6 danni persistenti da fuoco', '2d6 slashing and an additional 1d6 bleed damage']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '2d6', persistent: '1d6', splash: '' });
        }
    });
    it('legge tipi e formule fra parentesi, senza aggiungere le alternative al tiro', () => {
        for (const text of ['1d6 (persistent fire)', '1d6 fuoco (persistente)', '1d6 (bleed)', '1d6 (sanguinamento)']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '', persistent: '1d6', splash: '' });
        }
        for (const text of ['1d6 acido (a spargimento)', '1d6 acid (splash)']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '', persistent: '', splash: '1d6' });
        }
        for (const text of ['(2d6 + 3) tagliente', '2d6+3 tagliente (1d6)', '2d6+3 slashing (or 1d6 bleed)',
            '2d6+3 slashing (DC 16 (persistent fire))', '2d6+3 tagliente (1d6 fuoco se fallisce)']) {
            expect.soft(attackDamageRolls(text), text).toEqual({ initial: '2d6+3', persistent: '', splash: '' });
        }
    });
    it('separa congiunzioni e virgole solo prima di un altro danno', () => {
        for (const text of [
            '2d6+3 tagliente e 1d6 sanguinamento, 1d4 acido a spargimento',
            '2d6 + 3 slashing,1d6 persistent fire and 1d4 splash acid',
            '1d4 spargimento da acido e 1d6 danni persistenti da fuoco e 2d6+3 tagliente',
            '1d6 bleed and 2d6+3 slashing, 1d4 acid splash',
        ]) expect.soft(attackDamageRolls(text), text).toEqual({ initial: '2d6+3', persistent: '1d6', splash: '1d4' });
        expect(attackDamageRolls('1d8 fuoco e freddo, 3 m e Afferrare (CD 18, 3 m)').initial).toBe('1d8');
        expect(attackDamageRolls('1d8 piercing and 1 spirit, 2 rounds of slowed').initial).toBe('1d8+1');
        expect(attackDamageRolls('1d8 fuoco e 2 danni persistenti da acido').initial).toBe('1d8');
        expect(attackDamageRolls('1d8 fuoco (CD 18, 1d4 sanguinamento se fallisce)').initial).toBe('1d8');
    });
    it('sanguinamento implicito, persistente e spargimento non entrano nel Colpo', () => {
        for (const text of ['1d8+4 tagliente più 1d6 Sanguinamento', '1d8+4 slashing plus 1d6 bleed', '1d8 + 4 tagliente più 1d6 fuoco persistente']) {
            expect.soft(attackDamageRolls(text)).toEqual({ initial: '1d8+4', persistent: '1d6', splash: '' });
        }
        expect(attackDamageRolls('1d6 - 2 fuoco più 1d4 acido a spargimento')).toEqual({ initial: '1d6-2', persistent: '', splash: '1d4' });
        expect(attackDamageRolls('1d6 bleed')).toEqual({ initial: '', persistent: '1d6', splash: '' });
    });
    it('il colpo iniziale non somma persistente e splash', () => {
        expect(attackDamageRolls('3d12+14 piercing plus 3d6 persistent bleed')).toEqual({ initial: '3d12+14', persistent: '3d6', splash: '' });
        expect(attackDamageRolls('1d6+2 fire plus 1d4 splash fire plus 2d6 persistent fire')).toEqual({ initial: '1d6+2', persistent: '2d6', splash: '1d4' });
    });
    it('il danno fisso di un altro tipo accanto ai dadi si tira con loro, anche se scritto per primo', () => {
        expect(attackDamageRolls('1d8 piercing plus 1 spirit').initial).toBe('1d8+1');
        expect(attackDamageRolls('1d8 perforante più 1 spirituale').initial).toBe('1d8+1');
        expect(attackDamageRolls('2d10+4 piercing plus 1 bleed plus grab').initial).toBe('2d10+4');
        expect(attackDamageRolls('1 spirit plus 1d8 slashing').initial).toBe('1d8+1');
        // una distanza o un effetto senza dadi non e' danno; il fisso persistente resta fuori dal colpo
        expect(attackDamageRolls('1d6 bludgeoning plus 1 persistent bleed plus push 10 feet').initial).toBe('1d6');
        expect(attackDamageRolls('1d6 bludgeoning plus 2 rounds of slowed').initial).toBe('1d6');
    });
    it('danni multipli normali si sommano; senza dadi la formula e vuota', () => {
        expect(attackDamageRolls('1d8+4 slashing plus 1d6 fire plus grab')).toEqual({ initial: '1d8+4+1d6', persistent: '', splash: '' });
        expect(attackDamageRolls('5 bludgeoning')).toEqual({ initial: '', persistent: '', splash: '' });
        expect(attackDamageRolls('')).toEqual({ initial: '', persistent: '', splash: '' });
    });
});

describe('monsterTraitLabel', () => {
    it('portata e gittata con unita: ft in inglese, metri in italiano', () => {
        expect(monsterTraitLabel('reach-10', 'en', t)).toBe('Reach 10 ft');
        expect(monsterTraitLabel('reach-10', 'it', t)).toBe('Portata 3 m');
        expect(monsterTraitLabel('range-increment-30', 'en', t)).toBe('gm.rangeIncrement 30 ft');
        expect(monsterTraitLabel('range-increment-30', 'it', t)).toBe('gm.rangeIncrement 9 m');
        expect(monsterTraitLabel('thrown-20', 'it', t)).toBe('Lancio 6 m');
    });
    it('letale/fatale con piu dadi (deadly-2d8): tradotto come «Micidiale d10»', () => {
        expect(monsterTraitLabel('deadly-d10', 'it', t)).toBe('Micidiale d10');
        expect(monsterTraitLabel('deadly-2d8', 'it', t)).toBe('Micidiale 2d8');
        expect(monsterTraitLabel('deadly-3d10', 'it', t)).toBe('Micidiale 3d10');
        expect(monsterTraitLabel('fatal-d12', 'it', t)).toBe('Fatale d12');
        expect(monsterTraitLabel('deadly-2d8', 'en', t)).toBe('Deadly 2d8');
    });
    it('gittata semplice (range-30): etichetta tradotta e metri in italiano, piedi in inglese', () => {
        expect(monsterTraitLabel('range-30', 'it', t)).toBe('gm.rangeTrait 9 m');
        expect(monsterTraitLabel('range-30', 'en', t)).toBe('gm.rangeTrait 30 ft');
        expect(itDictionary['gm.rangeTrait']).toBe('Gittata');
        expect(en['gm.rangeTrait']).toBe('Range');
    });
    it('slug normali si traducono; il testo libero del GM resta (con i piedi in metri in italiano)', () => {
        expect(monsterTraitLabel('agile', 'it', t)).toBe('Agile');
        expect(monsterTraitLabel('serpentfolk', 'en', t)).toBe('Serpentfolk');
        expect(monsterTraitLabel('Goblin', 'it', t)).toBe('Goblin');
        expect(monsterTraitLabel('range 30 ft', 'it', t)).toBe('range 9 m');
        expect(monsterTraitLabel('range 30 ft', 'en', t)).toBe('range 30 ft');
    });
});

describe('spellRankLabel', () => {
    it('ordinali inglesi e italiani', () => {
        expect([1, 2, 3, 4, 10].map(rank => spellRankLabel(rank, 'en'))).toEqual(['1st', '2nd', '3rd', '4th', '10th']);
        expect(spellRankLabel(11, 'en')).toBe('11th');
        expect([1, 4, 10].map(rank => spellRankLabel(rank, 'it'))).toEqual(['1°', '4°', '10°']);
    });
});

describe('describeSpellcasting', () => {
    it('gli incantesimi della congrega hanno un titolo diverso', () => {
        const own: MonsterSpellcasting = { tradition: 'occult', kind: 'innate', groups: [] };
        const read = (key: string) => (itDictionary as Record<string, string>)[key] ?? key;
        expect(describeSpellcasting(own, 'it', read).title).toBe('Incantesimi occulti innati');
        expect(describeSpellcasting({ ...own, coven: true }, 'it', read).title).toBe('Incantesimi occulti innati (congrega)');
    });

    const casting: MonsterSpellcasting = {
        tradition: 'arcane', kind: 'spontaneous', dc: 26, attack: 18, focusPoints: 1,
        groups: [
            { kind: 'rank', rank: 4, slots: 3, spells: [{ name: 'Blink' }, { name: 'Wall of Fire' }] },
            { kind: 'cantrip', rank: 4, spells: [{ name: 'Daze' }] },
            { kind: 'atWill', rank: 1, spells: [{ name: 'Fly', note: 'Self Only', times: 2 }] },
            { kind: 'constant', rank: 3, spells: [{ name: 'Mind Reading' }] },
        ],
    };
    const dictionary = (table: Record<string, string>) => (key: string) => table[key] ?? key;

    it('inglese: titolo, CD, attacco, punti focus e gruppi per grado', () => {
        const view = describeSpellcasting(casting, 'en', dictionary(en));
        expect(view.title).toBe('Arcane Spontaneous Spells');
        expect(view.stats).toBe('DC 26, attack +18, Focus Points: 1');
        expect(view.groups.map(g => g.label)).toEqual(['4th (slots: 3)', 'Cantrips (4th)', 'At will (1st)', 'Constant (3rd)']);
        expect(view.groups[2].spells).toEqual([{ name: 'Fly', suffix: ' ×2 (Self Only)' }]);
        expect(view.groups[0].spells.map(s => s.name)).toEqual(['Blink', 'Wall of Fire']);
    });

    it('italiano: etichette di struttura in italiano, nomi degli incantesimi in inglese', () => {
        const view = describeSpellcasting(casting, 'it', dictionary(itDictionary));
        expect(view.title).toBe('Incantesimi arcani spontanei');
        expect(view.stats).toBe('CD 26, attacco +18, Punti Focalizzazione: 1');
        expect(view.groups.map(g => g.label)).toEqual(['4° (slot: 3)', 'Trucchetti (4°)', 'A volontà (1°)', 'Costante (3°)']);
        expect(view.groups[3].spells[0].name).toBe('Mind Reading');
    });

    it('«Empty Slot» di un mostro già salvato non si mostra, e il dato resta com\'era', () => {
        const saved: MonsterSpellcasting = {
            tradition: 'arcane', kind: 'prepared', groups: [
                { kind: 'rank', rank: 2, spells: [{ name: 'Charm' }, { name: 'Empty Slot', note: 'drag spell here', times: 2 }] },
                { kind: 'rank', rank: 1, spells: [{ name: 'Empty Slot', note: 'drag spell here' }] },
            ],
        };
        const view = describeSpellcasting(saved, 'it', dictionary(itDictionary));
        expect(view.groups.map(g => g.spells.map(s => s.name))).toEqual([['Charm']]);
        expect(saved.groups[0].spells).toHaveLength(2);
    });

    it('senza CD ne attacco la riga delle statistiche e vuota; un attacco negativo mantiene il segno', () => {
        const bare: MonsterSpellcasting = { tradition: 'occult', kind: 'innate', groups: [{ kind: 'rank', rank: 2, spells: [{ name: 'Charm' }] }] };
        expect(describeSpellcasting(bare, 'it', dictionary(itDictionary)).stats).toBe('');
        expect(describeSpellcasting({ ...bare, attack: -1 }, 'en', dictionary(en)).stats).toBe('attack -1');
        expect(describeSpellcasting({ ...bare, tradition: '' }, 'en', dictionary(en)).title).toBe('Innate Spells');
    });
});
