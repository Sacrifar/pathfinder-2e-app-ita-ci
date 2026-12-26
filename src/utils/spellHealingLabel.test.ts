import { describe, expect, it } from 'vitest';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { extractImpulseDamageParts, isHealingOnlyRoll } from './impulseRollModifiers';
import { isHealingOnlySpell, isHealingSpell, spellDamageCellLabel, stripHealingUntyped } from './spellHealingLabel';
import { localizeSpellDamage, localizeSpellDuration } from './spellText';

const spell = (name: string) => {
    const found = getSpells().find(s => s.name === name);
    if (!found) throw new Error(`incantesimo mancante: ${name}`);
    return found;
};

describe('isHealingSpell (etichetta «Cura» nel dettaglio)', () => {
    it('Heal, Soothing Mist, Cornucopia e Soothe sono cure', () => {
        for (const name of ['Heal', 'Soothing Mist', 'Cornucopia', 'Soothe']) expect(isHealingSpell(spell(name)), name).toBe(true);
    });
    it('incantesimi di danno restano «Danni»: Fireball, Harm, Rejuvenating Flames, Trade Death for Life', () => {
        for (const name of ['Fireball', 'Harm', 'Rejuvenating Flames', 'Trade Death for Life']) expect(isHealingSpell(spell(name)), name).toBe(false);
    });
});

/**
 * Scansione di tutto il dato (QA n264): ogni incantesimo e impulso che tira soltanto una cura è riconosciuto, quindi dice
 * «Guarigione» in finestra dadi, registro e suggerimento. Il riferimento è contato a parte, dal testo grezzo.
 */
describe('scansione: chi cura soltanto dice «Guarigione»', () => {
    const tags = (raw: string) => raw.match(/@Damage\[(?:[^[\]]|\[(?:[^[\]]|\[[^\]]*\])*\])+\]/g) ?? [];

    it('incantesimi: i soli senza danno nel dato e con tutti i tag di cura sono quattro, tutti `healingOnly` (niente bonus ai danni)', () => {
        const fromText = getSpells().filter(s => {
            const found = tags(s.rawDescription ?? '');
            return !s.damage && found.length > 0 && found.every(tag => /healing/i.test(tag));
        });
        expect(fromText.map(s => s.name).sort()).toEqual(['Divinity Leech', "Scrounger's Glee", 'Unblinking Flame Aura', 'Vital Beacon']);
        for (const s of fromText) expect(s.healingOnly, s.name).toBe(true);
        for (const s of getSpells().filter(isHealingOnlySpell)) expect(isHealingSpell(s), s.name).toBe(true);
    });

    it('chi ha anche un ramo di danno resta «Danno»', () => {
        for (const name of ['Heal', 'Harm', 'Soothing Mist', 'Cloak of Light', 'Lay on Hands', 'Holy Host', 'Tree of Life and Death', 'Life-Giving Form', 'Fireball']) {
            expect(isHealingOnlySpell(spell(name)), name).toBe(false);
        }
    });

    it('impulsi: i sette di sola cura', () => {
        const healing = getFeats().filter(f => f.traits.includes('impulse')
            && isHealingOnlyRoll(extractImpulseDamageParts(f.rawDescription || f.description)));
        expect(healing.map(f => f.name).sort()).toEqual([
            'Ambush Bladderwort', 'Dash of Herbs', 'Fresh Produce', "Ocean's Balm", 'Sea Glass Guardians', 'Torrent in the Blood', 'Tree of Duality',
        ]);
    });

    // QA n268: sulla carta del telefono l'intestazione dice quello che dice il suggerimento (lì invisibile), non solo per chi cura soltanto
    it('la parola davanti alla cella sul telefono', () => {
        const labels = { damage: 'Danni', healing: 'Guarigione' };
        expect(spellDamageCellLabel(spell('Soothe'), '1d10+4', labels)).toBe('Guarigione');
        expect(spellDamageCellLabel(spell('Heal'), '8d8 vitalità', labels)).toBe('Guarigione');
        // Con un bonus ai danni la cura sta davanti senza parola: «8d8 · Danni: 8d8+7»
        expect(spellDamageCellLabel(spell('Heal'), '8d8 vitalità · Danni: 8d8+7 vitalità', labels)).toBe('Guarigione');
        // La cella porta già le sue etichette: la parola non si ripete
        expect(spellDamageCellLabel(spell('Lay on Hands'), 'Guarigione: 42 vitalità · Danni: 7d6 vitalità', labels)).toBe('Danni');
        expect(spellDamageCellLabel(spell('Harm'), '8d8 vuoto', labels)).toBe('Danni');
        expect(spellDamageCellLabel(spell('Fireball'), '6d6 fuoco', labels)).toBe('Danni');
    });

    it('incantesimi con un ramo di danno la cui carta dice «Guarigione»: elenco esatto', () => {
        const both = getSpells().filter(s => isHealingSpell(s) && !isHealingOnlySpell(s));
        expect(both.map(s => s.name).sort()).toEqual(['Cloak of Light', 'Field of Life', 'Heal', 'Heartbolt', 'Lay on Hands', 'Soothing Mist', 'Summon Healing Servitor']);
    });
});

describe('stripHealingUntyped (cure senza «senza tipo»)', () => {
    it('«Cura: 9d10+36 senza tipo» e «9d10+36 untyped» perdono il tipo; un danno untyped di un incantesimo di danno no', () => {
        const healing = { healingOnly: true, traits: ['healing'], damage: '9d10+36 untyped' };
        expect(stripHealingUntyped(healing, '9d10+36 senza tipo')).toBe('9d10+36');
        expect(stripHealingUntyped(healing, '9d10+36 untyped')).toBe('9d10+36');
        expect(stripHealingUntyped(healing, '9d10+36 senza tipo (+8 cura)')).toBe('9d10+36 (+8 cura)');
        const damage = { traits: [], damage: '2d6 untyped' };
        expect(stripHealingUntyped(damage, '2d6 senza tipo')).toBe('2d6 senza tipo');
        expect(stripHealingUntyped(healing, '1d8 vitalità')).toBe('1d8 vitalità');
    });
    it('un incantesimo di cura reale del dato con danno «untyped»: il testo mostrato non lo contiene', () => {
        const real = getSpells().find(s => s.healingOnly && /untyped/i.test(s.damage || ''));
        expect(real, 'nessun incantesimo di cura con danno untyped nel dato').toBeDefined();
        if (!real) return;
        expect(stripHealingUntyped(real, localizeSpellDamage(real.damage, 'it'))).not.toMatch(/senza tipo/);
        expect(stripHealingUntyped(real, localizeSpellDamage(real.damage, 'en'))).not.toMatch(/untyped/i);
    });
});

/**
 * Basse L-a, punto 2: dove altro compare il danno di un incantesimo? Grep di `localizeSpellDamage` (2026-11-18): il browser contenuti lo usa
 * solo per le ARMI (`browse.damage`, righe delle armi), la stampa (pagina 4) non ha una colonna «Danni». Quindi nessuna cura vi mostra
 * «senza tipo»: questi test lo bloccano, così un'eventuale colonna aggiunta domani senza filtro diventa rossa.
 */
describe('browser contenuti e stampa: nessuna cura con «senza tipo»', () => {
    it('/browse incantesimi: nessuna riga ha la voce «Danni» né un testo con «untyped» / «senza tipo»', async () => {
        const { getDataset } = await import('../components/browse/browseData');
        const { localizeMeta } = await import('../components/browse/browseData');
        const items = getDataset('spells').items;
        expect(items.length).toBeGreaterThan(100);
        const damageRows = items.filter(i => i.meta.some(([k]) => k === 'browse.damage'));
        expect(damageRows.map(i => i.name), 'il browser incantesimi mostra una colonna danno: va filtrata con stripHealingUntyped').toEqual([]);
        for (const lang of ['it', 'en']) {
            const leaked = items.flatMap(i => i.meta.map(([k, v]) => localizeMeta(k, v, lang))).filter(v => /\buntyped\b|senza tipo/i.test(v));
            expect(leaked, lang).toEqual([]);
        }
    });

    it('stampa pagina 4: una cura reale con danno «untyped» non porta «senza tipo» / «untyped» in nessuna riga', async () => {
        const real = getSpells().find(s => s.healingOnly && /untyped/i.test(s.damage || '') && s.rank >= 1);
        expect(real, 'nessuna cura con danno untyped nel dato').toBeDefined();
        const { buildPrintPage4 } = await import('./printSpellPage');
        const { createEmptyCharacter } = await import('../types');
        const { getClassIdByName } = await import('../data/classMetadata');
        const base = createEmptyCharacter();
        const character = {
            ...base, classId: getClassIdByName('Cleric') ?? '', level: 5,
            abilityScores: { ...base.abilityScores, wis: 16 },
            spellcasting: {
                ...base.spellcasting!, tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
                spellSlots: { [real!.rank]: { max: 2, used: 0 } }, knownSpells: [real!.id],
                preparedSlots: { [real!.rank]: [{ spellId: real!.id }] },
            },
        } as Parameters<typeof buildPrintPage4>[0];
        for (const lang of ['it', 'en'] as const) {
            const page = buildPrintPage4(character, lang);
            expect(page, lang).not.toBeNull();
            const text = JSON.stringify(page);
            expect(text, `la stampa deve contenere l'incantesimo ${real!.name}`).toContain(lang === 'it' ? (real!.nameIt ?? real!.name) : real!.name);
            expect(text, lang).not.toMatch(/\buntyped\b|senza tipo/i);
        }
    });
});

describe('durata nel dettaglio dell\'incantesimo (S06)', () => {
    it('«1 MINUTE» diventa «1 minuto» in italiano e resta invariata in inglese', () => {
        expect(localizeSpellDuration('1 MINUTE', 'it').toLowerCase()).toBe('1 minuto');
        expect(localizeSpellDuration('1 MINUTE', 'en')).toBe('1 MINUTE');
    });
    it('anche in minuscolo: «1 minute» → «1 minuto» (it), invariata in inglese', () => {
        expect(localizeSpellDuration('1 minute', 'it')).toBe('1 minuto');
        expect(localizeSpellDuration('10 minutes', 'it')).toBe('10 minuti');
        expect(localizeSpellDuration('1 minute', 'en')).toBe('1 minute');
    });
});
