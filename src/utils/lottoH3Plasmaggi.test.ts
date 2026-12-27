/**
 * Lotto H3 · L13: i plasmaggi che mancavano nella tabella SPELLSHAPE_EFFECTS e nella barra.
 *  - Melodious Spell (Bardo): l'incantesimo ha il tratto Inavvertibile (come Conceal Spell).
 *  - Knowledge of Shapes (Oracolo): tratto cursebound, se il personaggio ha Widen Spell o Reach Spell (la condizione dei dati).
 *  - Mystery Conduit (Oracolo, 20°): tratto cursebound per un incantesimo di rango ≤ 5, senza durata, non un trucchetto.
 *  - Purifying Spell (Druido, barra del Druido): Heal a 1 o 2 azioni ottiene il tratto acqua.
 * Si prova ciò che vede il giocatore: il titolo della finestra dei dadi dell'incantesimo (nome del plasmaggio e tratti, in italiano e in inglese) e la barra.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { recalculateCharacter } from './characterRecalculator';
import { armBarSpellshape, getAvailableBarSpellshapes } from './spellshapeBar';
import { armDruidSpellshape } from './druidGaps';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const spell = (name: string): LoadedSpell => getSpells().find(s => s.name === name)!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    expect(f, name).toBeDefined();
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const build = (cls: string, level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats } as Character);

const title = (character: Character, name: string, opts: { actions?: number; language?: 'it' | 'en'; rank?: number } = {}): string => {
    const s = spell(name);
    const language = opts.language ?? 'en';
    const dict = (language === 'it' ? itDict : enDict) as Record<string, string>;
    return buildSpellRollData({
        character, spell: s, heightenedLevel: opts.rank, castSource: 'slot', variantActions: opts.actions ? { [s.id]: opts.actions } : {}, focusSpellIdSet: new Set(), language,
        mainStats: { keyAbility: 'cha', keyMod: 3, spellAttack: 8, spellDC: 18 }, t: k => dict[k] ?? k, getName: sp => (language === 'it' ? sp.nameIt || sp.name : sp.name),
        spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    }).spellData.spellName;
};

describe('lotto H3 · L13: Melodious Spell (Inavvertibile)', () => {
    const bard = () => build('Bard', 8, [feat('Melodious Spell', 4)]);
    it('è nella barra dei plasmaggi del Bardo e, armato, il titolo dell\'incantesimo ha il tratto Inavvertibile', () => {
        expect(getAvailableBarSpellshapes(bard()).map(s => s.id)).toContain('melodious-spell');
        const armed = armBarSpellshape(bard(), 'melodious-spell');
        expect(title(armed, 'Fireball', { language: 'it' })).toMatch(/Inavvertibile/);
        expect(title(armed, 'Fireball', { language: 'en' })).toMatch(/subtle/i);
    });
    it('non armato: nessun tratto; un incantesimo che ha già il tratto non lo ripete', () => {
        expect(title(bard(), 'Fireball')).not.toMatch(/subtle/i);
    });
    it('senza il talento non c\'è nella barra e armare non fa nulla', () => {
        const none = build('Bard', 8, []);
        expect(getAvailableBarSpellshapes(none).map(s => s.id)).not.toContain('melodious-spell');
        expect(title(armBarSpellshape(none, 'melodious-spell'), 'Fireball')).not.toMatch(/subtle/i);
    });
    it('sotto il livello del talento (preso al 4°, personaggio di 3°) non è nella barra', () => {
        expect(getAvailableBarSpellshapes(build('Bard', 3, [feat('Melodious Spell', 4)])).map(s => s.id)).not.toContain('melodious-spell');
    });
});

describe('lotto H3 · L13: Knowledge of Shapes (cursebound, con Widen o Reach)', () => {
    it('con Widen Spell: il titolo ha il tratto «Vincolato alla maledizione»', () => {
        const c = armBarSpellshape(build('Oracle', 8, [feat('Knowledge of Shapes', 4), feat('Widen Spell', 4)]), 'knowledge-of-shapes');
        expect(title(c, 'Fireball', { language: 'it' })).toMatch(/Vincolato alla maledizione/);
        expect(title(c, 'Fireball', { language: 'en' })).toMatch(/cursebound/i);
    });
    it('con Reach Spell vale lo stesso; senza né Widen né Reach il tratto non viene dato', () => {
        const reach = armBarSpellshape(build('Oracle', 8, [feat('Knowledge of Shapes', 4), feat('Reach Spell', 4)]), 'knowledge-of-shapes');
        expect(title(reach, 'Fireball')).toMatch(/cursebound/i);
        const neither = armBarSpellshape(build('Oracle', 8, [feat('Knowledge of Shapes', 4)]), 'knowledge-of-shapes');
        expect(title(neither, 'Fireball')).not.toMatch(/cursebound/i);
    });
});

describe('lotto H3 · L13: Mystery Conduit (cursebound, rango ≤ 5, senza durata, non un trucchetto)', () => {
    const oracle = (level = 20) => armBarSpellshape(build('Oracle', level, [feat('Mystery Conduit', 20)]), 'mystery-conduit');
    it('Fireball (rango 3, senza durata): tratto cursebound', () => {
        expect(title(oracle(), 'Fireball')).toMatch(/cursebound/i);
        expect(title(oracle(), 'Fireball', { language: 'it' })).toMatch(/Vincolato alla maledizione/);
    });
    it('un incantesimo con durata (Fly), un rango sopra il 5° (Fireball al 6°) e un trucchetto (Daze) non lo ricevono', () => {
        expect(title(oracle(), 'Fly')).not.toMatch(/cursebound/i);
        expect(title(oracle(), 'Fireball', { rank: 6 })).not.toMatch(/cursebound/i);
        expect(title(oracle(), 'Daze')).not.toMatch(/cursebound/i);
    });
    it('sotto il 20° livello il plasmaggio non c\'è', () => {
        expect(getAvailableBarSpellshapes(build('Oracle', 19, [feat('Mystery Conduit', 20)])).map(s => s.id)).not.toContain('mystery-conduit');
    });
});

describe('lotto H3 · L13: Purifying Spell (Druido: Heal ottiene il tratto acqua)', () => {
    const druid = () => armDruidSpellshape(build('Druid', 14, [feat('Purifying Spell', 12)]), 'purifying-spell');
    it('Heal a 1 e a 2 azioni: tratto acqua nel titolo; a 3 azioni no', () => {
        expect(title(druid(), 'Heal', { actions: 1, language: 'it' })).toMatch(/acqua/i);
        expect(title(druid(), 'Heal', { actions: 2, language: 'en' })).toMatch(/water/i);
        expect(title(druid(), 'Heal', { actions: 3 })).not.toMatch(/water/i);
    });
    it('un altro incantesimo non lo riceve; non armato nessun tratto', () => {
        expect(title(druid(), 'Fireball')).not.toMatch(/water/i);
        expect(title(build('Druid', 14, [feat('Purifying Spell', 12)]), 'Heal', { actions: 1 })).not.toMatch(/water/i);
    });
});
