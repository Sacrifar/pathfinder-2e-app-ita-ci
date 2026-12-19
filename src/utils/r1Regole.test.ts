import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear, getSpells } from '../data/pf2e-loader';
import { namedWandSpell } from './namedWands';
import featsIt from '../data/i18n/feats.it.json';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';

/**
 * Lotto R1 (scritto, NON ancora eseguito: i controlli girano sul PC del coordinatore). Claws of the Dragon (Dragon Disciple, APG, livello 4): «Your claws are agile, finesse unarmed attacks
 * that deal 1d6 slashing damage and are in the brawling weapon group» (description del JSON). Foundry scrive il Colpo con `nand` e il lettore dei predicati della scheda non lo conosceva:
 * il Colpo restava «condizionale» e non arrivava mai fra i Colpi (rimedio in errataSystem, FEAT_RULE_SHAPE_FIXES).
 */
const wizard = classes.find(c => c.name === 'Wizard')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class' } as CharacterFeat;
};
const build = (feats: CharacterFeat[], level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: wizard.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);

const gear = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear not found: ${name}`);
    return g;
};
const spellName = (gearName: string) => {
    const r = namedWandSpell(gear(gearName).id);
    return r ? { name: getSpells().find(s => s.id === r.spellId)?.name, rank: r.rank } : undefined;
};

describe('bacchette senza system.spell: incantesimo dal testo (@UUID dell\'Effect)', () => {
    it('Spiritual Warfare, Thundering Echoes: incantesimo dal testo, rango dal nome', () => {
        expect(spellName('Wand of Spiritual Warfare (4th-Rank Spell)')).toEqual({ name: 'Spiritual Weapon', rank: 4 });
        expect(spellName('Wand of Spiritual Warfare (2nd-Rank Spell)')).toEqual({ name: 'Spiritual Weapon', rank: 2 });
        expect(spellName('Wand of Thundering Echoes (5th-Rank Spell)')).toEqual({ name: 'Noise Blast', rank: 5 });
    });
    it('Shattering Images e Caustic Effluence: nessun rango scritto, vale il rango base dell\'incantesimo', () => {
        expect(spellName('Wand of Shattering Images')).toEqual({ name: 'Mirror Image', rank: 2 });
        expect(spellName('Wand of Caustic Effluence')).toEqual({ name: 'Grease', rank: 1 });
    });
    it('le bacchette a scelta o senza incantesimo nel testo restano senza incantesimo fisso (lista chiusa)', () => {
        for (const n of ['Wand of Purification (3rd-Rank Spell)', 'Cyrusian Wand (3rd-Rank Spell)', 'Wand of Reaching (2nd-Rank)', 'Wand of Continuation (2nd-Rank Spell)',
            'Wand of Mercy (2nd-rank)', 'Wand of Hybrid Form (3rd-rank)', 'Wand of Legerdemain (2nd-rank)', 'Wand of Widening (3rd-Rank Spell)', 'Magic Wand (3rd-Rank Spell)']) {
            expect(namedWandSpell(gear(n).id), n).toBeUndefined();
        }
    });
});

describe('Claws of the Dragon: il Colpo degli artigli', () => {
    it('con il talento c\'è un Colpo artiglio 1d6 tagliente, agile e accurato, gruppo rissa', () => {
        const ch = build([feat('Dragon Disciple Dedication', 2), feat('Claws of the Dragon', 4)]);
        const claw = getRuleGrantedStrikes(ch).find(s => /claw/i.test(s.name));
        expect(claw).toBeDefined();
        expect(claw!.damage).toBe('1d6');
        expect(claw!.damageType).toBe('slashing');
        expect(claw!.group).toBe('brawling');
        expect(claw!.traits).toEqual(expect.arrayContaining(['agile', 'finesse', 'unarmed']));
    });
    it('lo Strike non ha più predicato: l\'artiglio vale sempre, anche con il vecchio interruttore dragon-claws salvato acceso (Dragon Claws non esiste nel Remaster)', () => {
        const f = getFeats().find(x => x.name === 'Claws of the Dragon')!;
        const strike = (f.rules as Array<Record<string, unknown>>).find(r => r.key === 'Strike')!;
        expect(strike.predicate).toBeUndefined();
        const ch = { ...build([feat('Dragon Disciple Dedication', 2), feat('Claws of the Dragon', 4)]), activeToggles: ['self:effect:dragon-claws'] } as Character;
        expect(getRuleGrantedStrikes(ch).some(s => /claw/i.test(s.name))).toBe(true);
    });
    it('la description (EN e IT) rimanda a Flurry of Claws / Raffica di Artigli e non ha più d4→d6 né la resistenza 10/15/20 (decisione dell\'utente 2026-11-24)', () => {
        const f = getFeats().find(x => x.name === 'Claws of the Dragon')!;
        expect(f.description).toContain('Flurry of Claws');
        expect(f.description).toContain('replaces Dragon Claws');
        expect(f.description).not.toMatch(/d4 to d6|resistance to 10/);
        expect(f.description).toContain('Your claws are agile, finesse unarmed attacks that deal 1d6 slashing');
        const it = featsIt.descriptions[(f.rawId ?? '') as keyof typeof featsIt.descriptions] as string;
        expect(it).toContain('Raffica di Artigli');
        // decisione dell'utente 2026-12-08: il vecchio incantesimo è «Artigli di Drago», il talento «Artigli del Drago»
        expect(it).toContain('sostituisce il vecchio Artigli di Drago (Dragon Claws)');
        expect(it).not.toMatch(/da d4 a d6|resistenza a 10/);
        expect(it).toContain('1d6 danni taglienti');
    });
    it('senza il talento nessun artiglio del Discepolo del Drago', () => {
        const ch = build([feat('Dragon Disciple Dedication', 2)]);
        expect(getRuleGrantedStrikes(ch).some(s => /claw/i.test(s.name))).toBe(false);
    });
});
