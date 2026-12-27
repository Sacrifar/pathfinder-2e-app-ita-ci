import { describe, expect, it } from 'vitest';
import { getSpells } from '../data';
import type { MonsterSpellcasting } from '../data/gmMonsters';
import { REMASTER_ALIASES } from '../data/remasterAliases.generated';
import { creatureUsesSpellAttack, findCreatureSpell, remasterSpellNamesInEnglishText, remasterSpellcastingForDisplay, remasterSpellKey } from './creatureSpellLookup';
import { LEGACY_SPELL_ALIASES, MERGED_LEGACY_SPELLS, REPLACED_LEGACY_SPELLS } from './monsterSpellNames';

const WITH_DC = { hasDc: true };
const NO_DC = { hasDc: false };
const spellNamed = (key: string) => getSpells().find(spell => spell.name.toLowerCase() === key);

describe('tabella legacy → Remaster degli incantesimi delle creature', () => {
    it('ogni destinazione esiste nei dati e ha il nome italiano', () => {
        const targets = [
            ...Object.values(LEGACY_SPELL_ALIASES),
            ...Object.values(MERGED_LEGACY_SPELLS).map(entry => entry.remaster),
            ...Object.values(REPLACED_LEGACY_SPELLS).map(entry => entry.remaster),
            ...REMASTER_ALIASES.spells.map(([, newName]) => newName.toLowerCase()),
        ];
        const missing = targets.filter(target => !spellNamed(target));
        expect(missing).toEqual([]);
        const noItalian = targets.filter(target => !spellNamed(target)?.nameIt);
        expect(noItalian).toEqual([]);
    });

    it('le sostituzioni: vecchio ancora nei dati (o solo nelle creature), stesso tipo, rango del nuovo non più alto', () => {
        for (const [legacy, { remaster }] of Object.entries({ ...MERGED_LEGACY_SPELLS, ...REPLACED_LEGACY_SPELLS })) {
            const target = spellNamed(remaster)!;
            const old = spellNamed(legacy);
            // Produce Flame, Remove Curse e Remove Disease non sono più nei dati: ci sono solo nelle creature
            if (!old) { expect(['produce flame', 'remove curse', 'remove disease']).toContain(legacy); continue; }
            expect(target.traits.includes('cantrip'), legacy).toBe(old.traits.includes('cantrip'));
            expect(target.rank, legacy).toBeLessThanOrEqual(old.rank);
        }
    });

    it('una sostituzione «needsDc» ha davvero un TS nel nuovo e non nel vecchio', () => {
        for (const [legacy, { remaster, needsDc }] of Object.entries({ ...MERGED_LEGACY_SPELLS, ...REPLACED_LEGACY_SPELLS })) {
            if (!needsDc) continue;
            expect(spellNamed(remaster)!.save, legacy).toBeTruthy();
            expect(spellNamed(legacy)?.save, legacy).toBeFalsy();
        }
    });
});

describe('findCreatureSpell', () => {
    it('rinomini del journal: il nome vecchio porta all\'incantesimo Remaster', () => {
        expect(findCreatureSpell('Magic Missile', WITH_DC)?.name).toBe('Force Barrage');
        expect(findCreatureSpell('Dimension Door', NO_DC)?.name).toBe('Translocate');
        expect(findCreatureSpell('Dancing Lights', NO_DC)?.name).toBe('Light');
    });

    it('Legacy ancora nei dati: il gemello Remaster vince sul nome diretto', () => {
        expect(findCreatureSpell('Ray of Frost', WITH_DC)?.name).toBe('Frostbite');
        expect(findCreatureSpell('Faerie Fire', WITH_DC)?.name).toBe('Revealing Light');
        expect(findCreatureSpell('Cone of Cold', NO_DC)?.name).toBe('Howling Blizzard');
        expect(findCreatureSpell('Produce Flame', NO_DC)?.name).toBe('Ignition');
        expect(findCreatureSpell('Remove Curse', NO_DC)?.name).toBe('Cleanse Affliction');
    });

    it('voce senza CD: un gemello con tiro salvezza non sostituisce il vecchio', () => {
        expect(findCreatureSpell('Ray of Frost', NO_DC)?.name).toBe('Ray of Frost');
        expect(findCreatureSpell('Acid Arrow', NO_DC)?.name).toBe('Acid Arrow');
        expect(remasterSpellKey('Faerie Fire', NO_DC)).toBeUndefined();
    });

    it('Planar Binding è Binding Circle (stesso testo), non Planar Servitor come dice il journal', () => {
        expect(findCreatureSpell('Planar Binding', NO_DC)?.name).toBe('Binding Circle');
        expect(findCreatureSpell('Planar Ally', NO_DC)?.name).toBe('Planar Servitor');
    });

    it('nomi già Remaster o Legacy senza sostituto restano com\'erano', () => {
        expect(findCreatureSpell('Fireball', WITH_DC)?.name).toBe('Fireball');
        expect(remasterSpellKey('Fireball', WITH_DC)).toBeUndefined();
        expect(findCreatureSpell('Ghost Sound', WITH_DC)?.name).toBe('Ghost Sound');
        expect(findCreatureSpell('Zzz Not A Real Spell', WITH_DC)).toBeUndefined();
    });
});

describe('creature che usano il tiro per colpire dell\'incantesimo (Spellstrike e simili)', () => {
    const action = (name: string, text: string) => ({ name, text });

    it('creatureUsesSpellAttack: Spellstrike, Spell-Imbued Blade, «couples it with»; non un bonus al tiro né Spell Punch', () => {
        expect(creatureUsesSpellAttack([action('Spellstrike', 'Onyiji casts a spell and couples it with a staff Strike.')])).toBe(true);
        expect(creatureUsesSpellAttack([action('Spell-Imbued Blade', "The spell's attack roll is the same result as the Strike.")])).toBe(true);
        expect(creatureUsesSpellAttack([action('Arcane Strike', 'The spell is coupled with the attack, using her attack roll.')])).toBe(true);
        expect(creatureUsesSpellAttack([action('Feed on Quintessence', 'it gains a +1 status bonus to its spell DC and spell attack roll')])).toBe(false);
        expect(creatureUsesSpellAttack([action('Spell Punch', 'If the spell required an attack roll, the target is hit automatically upon a successful Strike. If the spell required a saving throw, the target takes a -2 status penalty.')])).toBe(false);
        expect(creatureUsesSpellAttack([])).toBe(false);
    });

    it('niente attacco → TS (Ray of Frost, Acid Splash, Acid Arrow); i rinomini puri e le altre sostituzioni restano', () => {
        const spellstrike = { hasDc: true, usesSpellAttack: true };
        expect(findCreatureSpell('Ray of Frost', spellstrike)?.name).toBe('Ray of Frost');
        expect(findCreatureSpell('Acid Splash', spellstrike)?.name).toBe('Acid Splash');
        expect(findCreatureSpell('Acid Arrow', spellstrike)?.name).toBe('Acid Arrow');
        expect(findCreatureSpell('Faerie Fire', spellstrike)?.name).toBe('Revealing Light');
        expect(findCreatureSpell('Produce Flame', spellstrike)?.name).toBe('Ignition');
        expect(findCreatureSpell('Cone of Cold', spellstrike)?.name).toBe('Howling Blizzard');
        expect(findCreatureSpell('Magic Missile', spellstrike)?.name).toBe('Force Barrage');
        expect(remasterSpellNamesInEnglishText('casts Acid Splash, Ray of Frost, Produce Flame, or Faerie Fire', { usesSpellAttack: true }))
            .toBe('casts Acid Splash, Ray of Frost, Ignition, or Revealing Light');
    });

    it('ogni sostituzione attackToSave è anche needsDc (il nuovo chiede un TS)', () => {
        for (const [legacy, { attackToSave, needsDc }] of Object.entries(REPLACED_LEGACY_SPELLS)) {
            if (attackToSave) expect(needsDc, legacy).toBe(true);
        }
        expect(Object.entries(REPLACED_LEGACY_SPELLS).filter(([, entry]) => entry.attackToSave).map(([legacy]) => legacy).sort())
            .toEqual(['acid arrow', 'acid splash', 'ray of frost']);
    });
});

describe('remasterSpellNamesInEnglishText', () => {
    it('nomi con l\'iniziale maiuscola (etichette dei rimandi) diventano Remaster; la prosa minuscola resta', () => {
        expect(remasterSpellNamesInEnglishText('She casts Ignition or Ray of Frost.')).toBe('She casts Ignition or Frostbite.');
        expect(remasterSpellNamesInEnglishText('Pokmit unleashes a 30-foot cone of cold.')).toBe('Pokmit unleashes a 30-foot cone of cold.');
        expect(remasterSpellNamesInEnglishText('adds Cone of Cold, Solid Fog')).toBe('adds Howling Blizzard, Solid Fog');
    });

    it('un elenco col vecchio e il nuovo non ripete il nome', () => {
        expect(remasterSpellNamesInEnglishText('immune to all spells except Faerie Fire, Revealing Light, Force Barrage, and Quandary.'))
            .toBe('immune to all spells except Revealing Light, Force Barrage, and Quandary.');
    });

    it('stessa condizione needsDc dell\'elenco: incantesimo in una voce senza CD → anche il testo tiene il vecchio', () => {
        const noDc: MonsterSpellcasting[] = [{ tradition: 'arcane', kind: 'innate', groups: [{ kind: 'cantrip', rank: 1, spells: [{ name: 'Ray of Frost' }] }] }];
        const withDc: MonsterSpellcasting[] = [{ ...noDc[0], dc: 18 }];
        const text = 'Bob casts Ray of Frost or Cone of Cold.';
        // l'elenco tiene Ray of Frost senza CD: il testo pure; Cone of Cold (non needsDc) cambia comunque
        expect(findCreatureSpell('Ray of Frost', NO_DC)?.name).toBe('Ray of Frost');
        expect(remasterSpellNamesInEnglishText(text, { spellcasting: noDc })).toBe('Bob casts Ray of Frost or Howling Blizzard.');
        expect(remasterSpellNamesInEnglishText(text, { spellcasting: withDc })).toBe('Bob casts Frostbite or Howling Blizzard.');
        // incantesimo citato solo nel testo (nessuna voce che lo contenga): si sostituisce
        expect(remasterSpellNamesInEnglishText('immune except Faerie Fire.', { spellcasting: noDc })).toBe('immune except Revealing Light.');
    });

    it('testo senza nomi vecchi: invariato', () => {
        expect(remasterSpellNamesInEnglishText('The wolf bites.')).toBe('The wolf bites.');
        expect(remasterSpellNamesInEnglishText('')).toBe('');
    });
});

describe('remasterSpellcastingForDisplay', () => {
    const casting = (): MonsterSpellcasting => ({
        tradition: 'divine', kind: 'innate', dc: 29, attack: 19,
        groups: [
            { kind: 'rank', rank: 5, spells: [{ name: 'Remove Curse' }, { name: 'Remove Disease', times: 2 }, { name: 'Remove Fear' }] },
            { kind: 'atWill', rank: 2, spells: [{ name: 'Faerie Fire' }, { name: 'Glitterdust' }] },
            { kind: 'cantrip', rank: 3, spells: [{ name: 'Ray of Frost' }, { name: 'Detect Magic' }] },
        ],
    });

    it('nomi Remaster, voci uguali fuse (copie sommate solo nei ranghi), ingresso intatto', () => {
        const input = casting();
        const before = JSON.stringify(input);
        const shown = remasterSpellcastingForDisplay(input, WITH_DC);
        expect(JSON.stringify(input)).toBe(before);
        expect(shown.groups[0].spells).toEqual([{ name: 'Cleanse Affliction', times: 3 }, { name: 'Clear Mind' }]);
        expect(shown.groups[1].spells).toEqual([{ name: 'Revealing Light' }]);
        expect(shown.groups[2].spells).toEqual([{ name: 'Frostbite' }, { name: 'Detect Magic' }]);
        expect(shown.dc).toBe(29);
        expect(shown.groups.map(group => group.rank)).toEqual([5, 2, 3]);
    });

    it('voce spontanea: le voci fuse non diventano copie', () => {
        const spontaneous: MonsterSpellcasting = { tradition: 'divine', kind: 'spontaneous', dc: 26, groups: [{ kind: 'rank', rank: 3, slots: 4, spells: [{ name: 'Neutralize Poison' }, { name: 'Remove Disease' }] }] };
        expect(remasterSpellcastingForDisplay(spontaneous, WITH_DC).groups[0].spells).toEqual([{ name: 'Cleanse Affliction' }]);
    });

    it('niente da cambiare: stessa voce', () => {
        const plain: MonsterSpellcasting = { tradition: 'arcane', kind: 'prepared', groups: [{ kind: 'rank', rank: 3, spells: [{ name: 'Fireball' }] }] };
        expect(remasterSpellcastingForDisplay(plain, WITH_DC)).toBe(plain);
    });
});
