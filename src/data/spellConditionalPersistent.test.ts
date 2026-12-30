import { describe, it, expect } from 'vitest';
import { getSpells } from './pf2e-loader';
import { SPELL_CONDITIONAL_PERSISTENT, SPELLS_PERSISTENT_ONLY, SPELL_PERSISTENT_MARK, type PersistentTrigger } from './spellPersistentFromText';
import { DAMAGE_TYPE_SLUGS } from './damageTypes';
import { getSpellPersistentRolls, persistentRollText, persistentTriggerLabelKey } from '../utils/spellFailurePersistent';
import { getHeightenedSpellData } from '../utils/spellHeightening';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { createEmptyCharacter } from '../types';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const spell = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};
/** Danni persistenti di un incantesimo a un rango, come «on:danno» */
const rolls = (name: string, rank: number) => getSpellPersistentRolls(spell(name), rank).map(r => `${r.on}:${r.damage}`);

// [incantesimo, trigger, [rango, danno atteso] ...]: i valori sono ricalcolati a mano dalla formula del testo (rango base, +1 intervallo, +2 intervalli)
type Row = [string, PersistentTrigger, ...Array<[number, string]>];
const TABLE: Row[] = [
    // Gruppo 1: solo su esito (testo completo letto per ognuno)
    ['Acid Splash', 'criticalHit', [1, '1 persistent acid'], [3, '2 persistent acid'], [5, '3 persistent acid']],
    ['Caustic Blast', 'criticalFailure', [1, '1 persistent acid'], [3, '2 persistent acid'], [5, '3 persistent acid']],
    ['Scorching Blast', 'criticalHit', [1, '1d6 persistent fire'], [2, '1d6+2 persistent fire'], [3, '1d6+4 persistent fire']],
    ['Shocking Grasp', 'hit', [1, '1d4 persistent electricity'], [2, '1d4+1 persistent electricity'], [3, '1d4+2 persistent electricity']],
    ['Spray of Salt', 'failure', [2, '2d4 persistent spirit'], [3, '3d4 persistent spirit'], [4, '4d4 persistent spirit']],
    ['Camel Spit', 'criticalHit', [1, '1 persistent acid'], [2, '2 persistent acid'], [3, '3 persistent acid']],
    ['Coral Eruption', 'criticalFailure', [4, '1d6 persistent bleed'], [6, '1d6 persistent bleed']],
    ['Rust Cloud', 'always', [4, '1d4 persistent slashing'], [6, '2d4 persistent slashing'], [8, '3d4 persistent slashing']],
    ['Ignition', 'criticalHit', [1, '1d4 persistent fire'], [2, '2d4 persistent fire'], [3, '3d4 persistent fire']],
    ['Live Wire', 'criticalHit', [1, '1d4 persistent electricity'], [3, '2d4 persistent electricity'], [5, '3d4 persistent electricity']],
    ['Slashing Gust', 'criticalHit', [1, '1d4 persistent bleed'], [2, '2d4 persistent bleed'], [3, '3d4 persistent bleed']],
    ['Flense', 'criticalHit', [1, '1d4 persistent bleed'], [2, '2d4 persistent bleed'], [3, '3d4 persistent bleed']],
    ['Ignite Fireworks', 'criticalFailure', [2, '1d4 persistent fire'], [4, '2d4 persistent fire'], [6, '3d4 persistent fire']],
    ['Warshard Shot', 'criticalHit', [5, '5 persistent spirit'], [6, '6 persistent spirit'], [7, '7 persistent spirit']],
    ['Soothing Mist', 'failure', [2, '2 persistent vitality'], [3, '3 persistent vitality'], [4, '4 persistent vitality']],
    ['Unravel Existence', 'failure', [5, '1d10 persistent force'], [7, '2d10 persistent force'], [9, '3d10 persistent force']],
    ['Pyroclastic Truth', 'always', [1, '1d12 persistent fire'], [2, '2d12 persistent fire'], [3, '3d12 persistent fire']],
    ['Brimstone Rain', 'failure', [5, '2d6 persistent poison'], [6, '3d6 persistent poison'], [7, '4d6 persistent poison']],
    // Gruppo 2: solo danno persistente (una sola voce per esito: qui il primo)
    ['Comet Charge', 'hit', [7, '4d6 persistent acid']],
    ['Incendiary Aura', 'always', [1, '2d4 persistent fire'], [3, '3d4 persistent fire'], [5, '4d4 persistent fire']],
    ['Cinder Swarm', 'always', [4, '2d6 persistent fire']],
    ['Weaponize Secret', 'criticalFailure', [4, '1d6 persistent mental']],
    ['Incarnate Wild Rose', 'always', [6, '2d6 persistent poison'], [8, '3d6 persistent poison'], [10, '4d6 persistent poison']],
    // Gruppo 3
    ['Wildfire', 'failure', [1, '1 persistent fire'], [3, '2 persistent fire'], [5, '3 persistent fire']],
    ['Blood Chestnuts', 'always', [4, '1d8 persistent bleed']],
];

describe('B250: persistente condizionato, tabella SPELL_CONDITIONAL_PERSISTENT', () => {
    it.each(TABLE)('%s (%s): rango base, +1 intervallo, +2 intervalli', (name, on, ...expected) => {
        for (const [rank, damage] of expected) {
            expect(rolls(name, rank), `${name} rango ${rank}`).toContain(`${on}:${damage}`);
        }
    });

    it('ogni voce ha un tipo di danno noto, un esito valido e l\'incantesimo esiste', () => {
        for (const [name, entries] of Object.entries(SPELL_CONDITIONAL_PERSISTENT)) {
            const s = spell(name);
            expect(s.conditionalPersistent, name).toBeTruthy();
            for (const e of entries) {
                expect(DAMAGE_TYPE_SLUGS, name).toContain(e.type);
                expect(['failure', 'criticalFailure', 'criticalHit', 'hit', 'success', 'always'], name).toContain(e.on);
            }
        }
    });

    it('il danno base di un incantesimo della tabella non contiene mai il persistente (tranne Weight of the World, che lo marca)', () => {
        for (const name of Object.keys(SPELL_CONDITIONAL_PERSISTENT)) {
            const s = spell(name);
            if (name === 'Weight of the World') continue;
            expect(s.damage ?? '', name).not.toMatch(/persistent/);
        }
    });

    it('le etichette dell\'esito esistono in italiano e in inglese, e sono diverse tra loro', () => {
        const triggers: PersistentTrigger[] = ['failure', 'criticalFailure', 'criticalHit', 'hit', 'success'];
        const labelsIt = triggers.map(tr => (itDict as Record<string, string>)[persistentTriggerLabelKey(tr)!]);
        const labelsEn = triggers.map(tr => (en as Record<string, string>)[persistentTriggerLabelKey(tr)!]);
        for (const l of [...labelsIt, ...labelsEn]) expect(l).toBeTruthy();
        expect(new Set(labelsIt).size).toBe(triggers.length);
        expect(labelsIt).toContain('solo su colpo critico');
        expect(labelsIt).toContain('solo su fallimento critico');
        expect(persistentTriggerLabelKey('always')).toBeNull();
    });
});

describe('B250 gruppo 1: solo su critico, esiti e note', () => {
    it('Ray of Corruption: 2d12 sul fallimento e 4d12 sul fallimento critico, due voci', () => {
        expect(rolls('Ray of Corruption', 7)).toEqual(['failure:2d12 persistent acid', 'criticalFailure:4d12 persistent acid']);
        expect(rolls('Ray of Corruption', 9)).toEqual(['failure:2d12 persistent acid', 'criticalFailure:4d12 persistent acid']);
    });
    it('le condizioni sul bersaglio sono una nota (it e en), il tiro non si blocca', () => {
        const note = (name: string) => getSpellPersistentRolls(spell(name), spell(name).rank || 1)[0].note;
        expect(note('Soothing Mist')).toEqual({ en: 'only against an undead target', it: 'solo contro un bersaglio non morto' });
        expect(note('Unravel Existence')?.it).toContain('non nativa');
        expect(note('Pyroclastic Truth')?.en).toContain('Fuel');
        expect(note('Brimstone Rain')?.it).toContain('Tempra');
        expect(note('Flense')?.it).toBe('solo creature viventi');
        expect(note('Acid Splash')).toBeUndefined();
    });
    it('il testo del dettaglio: danno, esito e nota, in italiano e in inglese', () => {
        const t = (lang: 'it' | 'en') => (k: string) => (lang === 'it' ? itDict : en as Record<string, string>)[k] ?? k;
        const flense = spell('Flense');
        const r = getSpellPersistentRolls(flense, 1)[0];
        expect(persistentRollText(flense, r, 'it', t('it'))).toBe('1d4 sanguinamento persistente (solo su colpo critico) — solo creature viventi');
        expect(persistentRollText(flense, r, 'en', t('en'))).toBe('1d4 persistent bleed (only on a critical hit) — only living creatures');
        const grasp = spell('Pyroclastic Truth');
        expect(persistentRollText(grasp, getSpellPersistentRolls(grasp, 1)[0], 'en', t('en'))).toMatch(/^1d12 persistent fire — only when you Fuel/);
    });
    it('il danno base dei critici non cambia (Acid Splash, Shocking Grasp)', () => {
        expect(spell('Acid Splash').damage).toBe('1d6 acid + 1 splash acid');
        expect(spell('Shocking Grasp').damage).toBe('2d12 electricity');
    });
});

describe('B250 gruppo 2: solo danno persistente, senza danno iniziale', () => {
    it('gli incantesimi senza danno iniziale sono segnati e non hanno una formula di danno', () => {
        for (const name of SPELLS_PERSISTENT_ONLY) {
            const s = spell(name);
            expect(s.damage, name).toBeNull();
            expect(s.persistentOnly, name).toBe(true);
            expect(s.conditionalPersistent?.length, name).toBeGreaterThan(0);
        }
        expect(spell('Fireball').persistentOnly).toBeUndefined();
    });
    it('Enervation e Whispers of the Void: successo, fallimento e fallimento critico, intensificazione ogni +2', () => {
        for (const name of ['Enervation', 'Whispers of the Void']) {
            expect(rolls(name, 4), name).toEqual(['success:2d8 persistent void', 'failure:4d8 persistent void', 'criticalFailure:4d8 persistent void']);
            expect(rolls(name, 5), name).toEqual(rolls(name, 4));
            expect(rolls(name, 6), name).toEqual(['success:3d8 persistent void', 'failure:6d8 persistent void', 'criticalFailure:6d8 persistent void']);
        }
    });
    it('Reblooded (nessuna intensificazione), Over the Coals, Spellwrack, Implement of Destruction, Blood Infusion, Elemental Confluence', () => {
        expect(rolls('Reblooded', 3)).toEqual(['success:1d6 persistent acid', 'failure:2d6 persistent acid', 'criticalFailure:3d6 persistent acid']);
        expect(rolls('Reblooded', 5)).toEqual(rolls('Reblooded', 3));
        expect(rolls('Over the Coals', 5)).toEqual(['success:3d8 persistent void', 'failure:6d8 persistent void', 'criticalFailure:6d8 persistent void']);
        expect(rolls('Spellwrack', 6)).toEqual(['success:2d12 persistent force', 'failure:2d12 persistent force', 'criticalFailure:4d12 persistent force']);
        expect(rolls('Implement of Destruction', 4)).toEqual(['failure:2d6 persistent mental', 'criticalFailure:4d6 persistent mental']);
        expect(rolls('Implement of Destruction', 6)).toEqual(['failure:3d6 persistent mental', 'criticalFailure:6d6 persistent mental']);
        expect(rolls('Blood Infusion', 1)).toEqual(['success:1 persistent bleed', 'failure:1d6 persistent bleed', 'criticalFailure:2d6 persistent bleed']);
        expect(rolls('Blood Infusion', 3)).toEqual(['success:3 persistent bleed', 'failure:3d6 persistent bleed', 'criticalFailure:6d6 persistent bleed']);
        expect(rolls('Elemental Confluence', 6)).toEqual(['always:1d6 persistent fire', 'criticalFailure:1d6 persistent bleed']);
    });
    it('Over the Coals: la condizione (non obbedisce) è una nota', () => {
        expect(getSpellPersistentRolls(spell('Over the Coals'), 5).every(r => !!r.note)).toBe(true);
    });
    it('la finestra dei dadi: nessun danno base, un pulsante di persistente per esito, nessuna somma dei @Damage della descrizione', () => {
        const s = spell('Reblooded');
        const character = createEmptyCharacter();
        const { spellData } = buildSpellRollData({
            character, spell: s, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(), language: 'it',
            mainStats: { keyAbility: 'cha', keyMod: 3, spellAttack: 8, spellDC: 18 }, t: k => k, getName: sp => sp.name,
            spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
        });
        expect(spellData.damage).toBeUndefined();
        expect(spellData.conditionalPersistent?.map(p => `${p.on}:${p.damage}`)).toEqual(['success:1d6 persistent acid', 'failure:2d6 persistent acid', 'criticalFailure:3d6 persistent acid']);
    });
    const rollData = (name: string, level = 1, heightenedLevel?: number) => {
        const character = { ...createEmptyCharacter(), level };
        return buildSpellRollData({
            character, spell: spell(name), heightenedLevel, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(), language: 'en',
            mainStats: { keyAbility: 'cha', keyMod: 3, spellAttack: 8, spellDC: 18 }, t: k => k, getName: sp => sp.name,
            spellRequiresAttackRoll: () => true, bloodragerCastDrained: () => undefined,
        }).spellData;
    };
    it('Weaponize Secret: il persistente cresce di 1 al rango (5°: 1d6+1)', () => {
        expect(rolls('Weaponize Secret', 4)).toEqual(['criticalFailure:1d6 persistent mental']);
        expect(rolls('Weaponize Secret', 5)).toEqual(['criticalFailure:1d6+1 persistent mental']);
        expect(rolls('Weaponize Secret', 6)).toEqual(['criticalFailure:1d6+2 persistent mental']);
    });
    it('Spray of Salt: fallimento e fallimento critico (4d4, +2d4 per rango), nota senza «raddoppia»', () => {
        expect(rolls('Spray of Salt', 2)).toEqual(['failure:2d4 persistent spirit', 'criticalFailure:4d4 persistent spirit']);
        expect(rolls('Spray of Salt', 3)).toEqual(['failure:3d4 persistent spirit', 'criticalFailure:6d4 persistent spirit']);
        expect(getSpellPersistentRolls(spell('Spray of Salt'), 2)[0].note?.it).toBe('solo se il bersaglio è melma, sacrilego o acqua');
    });
    it('tag misti con persistentOnly: il danno normale della descrizione resta il tiro base, il persistente è a parte', () => {
        for (const name of ['Incarnate Wild Rose', 'Implement of Destruction', 'Weaponize Secret']) {
            const d = rollData(name, 11).damage;
            expect(d, name).toBeTruthy();
            expect(d, name).not.toMatch(/persistent/);
        }
        const rose = rollData('Incarnate Wild Rose', 11);
        expect(rose.damage).toMatch(/d12/);
        expect(rose.damage).toMatch(/piercing/);
        expect(rose.conditionalPersistent?.map(p => p.damage)).toEqual(['2d6 persistent poison']);
        expect(rollData('Implement of Destruction', 11).damage).toMatch(/2d6 mental/);
    });
    it('il danno normale della description si intensifica: Weaponize Secret +2d6 per rango (focus: rango dal livello), Implement of Destruction +1d6 ogni +2', () => {
        expect(rollData('Weaponize Secret', 7).damage).toBe('7d6 mental'); // livello 7: rango 4
        expect(rollData('Weaponize Secret', 9).damage).toBe('9d6 mental');
        expect(rollData('Weaponize Secret', 11).damage).toBe('11d6 mental');
        expect(rollData('Implement of Destruction', 11).damage).toBe('2d6 mental');
        expect(rollData('Implement of Destruction', 11, 5).damage).toBe('2d6 mental');
        expect(rollData('Implement of Destruction', 11, 6).damage).toBe('3d6 mental');
    });
    it('Elemental Confluence: le note elencano Aria, Metallo e Acqua in italiano e in inglese', () => {
        for (const r of getSpellPersistentRolls(spell('Elemental Confluence'), 6)) {
            expect(r.note?.it).toMatch(/Aria 4d4 elettricità.*Metallo 2d6 taglienti.*Acqua 4d6 contundenti/);
            expect(r.note?.en).toMatch(/Air 4d4 electricity.*Metal 2d6 slashing.*Water 4d6 bludgeoning/);
        }
    });
    it('Elemental Confluence: danni diversi per elementale, nessun tiro base sommato', () => {
        expect(rollData('Elemental Confluence', 11).damage).toBeUndefined();
    });
    it('trucchetto e incantesimo intensificato con un personaggio di livello 5: rango di lancio e rango base', () => {
        // Ignition è un trucchetto: al livello 5 si lancia al 3° (1d4 + 2 passi di 1d4)
        expect(rollData('Ignition', 5).conditionalPersistent).toEqual([expect.objectContaining({ on: 'criticalHit', damage: '3d4 persistent fire' })]);
        // Acid Splash al livello 5 (3° rango): 2 persistent acid (+1 ogni +2)
        expect(rollData('Acid Splash', 5).conditionalPersistent).toEqual([expect.objectContaining({ damage: '2 persistent acid' })]);
        // Phantom Pain (1°, non è un trucchetto né un incantesimo di focalizzazione) lanciato al 3°: 3d4
        expect(rollData('Phantom Pain', 9, 3).conditionalPersistent).toEqual([expect.objectContaining({ on: 'failure', damage: '3d4 persistent mental' })]);
    });
    it('la finestra dei dadi di un incantesimo con danno: il tiro base non include il persistente, il pulsante a parte sì', () => {
        const s = spell('Flense');
        const { spellData } = buildSpellRollData({
            character: createEmptyCharacter(), spell: s, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(), language: 'en',
            mainStats: { keyAbility: 'int', keyMod: 4, spellAttack: 9, spellDC: 19 }, t: k => k, getName: sp => sp.name,
            spellRequiresAttackRoll: () => true, bloodragerCastDrained: () => undefined,
        });
        expect(spellData.damage).not.toMatch(/persistent/);
        expect(spellData.conditionalPersistent).toEqual([expect.objectContaining({ on: 'criticalHit', damage: '1d4 persistent bleed' })]);
    });
});

describe('B250 gruppo 3: marcatura come persistente e voci solo nel testo', () => {
    it('Weight of the World: il sanguinamento è persistente e si intensifica con l\'indice giusto', () => {
        expect(SPELL_PERSISTENT_MARK['Weight of the World']).toEqual(['bleed']);
        const s = spell('Weight of the World');
        expect(s.damage).toBe('2d12 bludgeoning + 1d12 persistent bleed');
        expect(getHeightenedSpellData(s, 7).damage).toBe('3d12 bludgeoning + 2d12 persistent bleed');
    });
    it('Wildfire e Blood Chestnuts: il danno base non cambia, il persistente è a parte', () => {
        expect(spell('Wildfire').damage).toBe('1 fire');
        expect(spell('Blood Chestnuts').damage).toBe('3d8 piercing');
    });
});

describe('B250 gruppo 4: intensificazione a ranghi fissi', () => {
    it('Blazing Blade: nessun persistente ai ranghi 2-3, 1d6 dal 4°, 2d6 dal 6°, 3d6 dall\'8°', () => {
        expect(rolls('Blazing Blade', 2)).toEqual([]);
        expect(rolls('Blazing Blade', 3)).toEqual([]);
        expect(rolls('Blazing Blade', 4)).toEqual(['criticalHit:1d6 persistent spirit']);
        expect(rolls('Blazing Blade', 5)).toEqual(['criticalHit:1d6 persistent spirit']);
        expect(rolls('Blazing Blade', 6)).toEqual(['criticalHit:2d6 persistent spirit']);
        expect(rolls('Blazing Blade', 7)).toEqual(['criticalHit:2d6 persistent spirit']);
        expect(rolls('Blazing Blade', 8)).toEqual(['criticalHit:3d6 persistent spirit']);
    });
    it('Scouring Pulse: 1d8 ai ranghi 5-7, 2d8 dall\'8° (il testo, non la formula inline)', () => {
        expect(rolls('Scouring Pulse', 5)).toEqual(['failure:1d8 persistent vitality']);
        expect(rolls('Scouring Pulse', 7)).toEqual(['failure:1d8 persistent vitality']);
        expect(rolls('Scouring Pulse', 8)).toEqual(['failure:2d8 persistent vitality']);
    });
    it("Rose's Thorns: 1d8 ai ranghi 6-8, 2d8 dal 9°", () => {
        expect(rolls("Rose's Thorns", 6)).toEqual(['criticalFailure:1d8 persistent bleed']);
        expect(rolls("Rose's Thorns", 8)).toEqual(['criticalFailure:1d8 persistent bleed']);
        expect(rolls("Rose's Thorns", 9)).toEqual(['criticalFailure:2d8 persistent bleed']);
    });
});
