/**
 * Artefatti che lanciano incantesimi (lotto 6): righe «Concessi da oggetti» solo nello stato chiesto dall'oggetto (impugnato,
 * indossato, investito, runa incisa), con ranghi, usi e CD della description.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getAncestries, getArmor, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classSpecializations';
import { ARTIFACTS } from '../data/itemSpells/artifacts';
import { recalculateCharacter } from './characterRecalculator';
import { buildArmorOptionsItem } from './armorOptionsItem';
import { calculateClassDC } from './classProficiency';
import { getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getItemRowStats } from './spellPanelStats';
import { getSpellcastingStats } from './spellStats';
import { getStaffDefinition, getStaffViews, setStaffExternalCharges } from './staves';
import { showSpellsTab } from './spellsTabVisibility';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
function item(name: string, extra: Partial<EquippedItem> = {}): EquippedItem {
    const found = catalog().find(i => i.name === name);
    if (!found) throw new Error(`oggetto non trovato: ${name}`);
    return { id: found.id, name: found.name, instanceId: `i-${name}`, quantity: 1, ...extra } as EquippedItem;
}
const held = (name: string, extra: Partial<EquippedItem> = {}) => item(name, { wielded: { hands: 1 }, ...extra });
const invested = (name: string, extra: Partial<EquippedItem> = {}) => item(name, { invested: true, ...extra });
const build = (equipment: EquippedItem[], over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-artefatti', level: 20, classId: getClassIdByName('Fighter')!, equipment, ...over,
});
const wizard = (equipment: EquippedItem[], over: Partial<Character> = {}) => build(equipment, { classId: getClassIdByName('Wizard')!, ...over });
const worn = (name: string, extra: Partial<EquippedItem> = {}) => {
    const armor = item(name, extra);
    return build([armor], { equippedArmor: armor.id });
};
const entries = (c: Character) => getItemGrantedSpellEntries(c);
const nameOf = (spellId: string) => getSpellById(spellId)!.name;
const rows = (c: Character) => entries(c).map(e => [nameOf(e.spellId), e.rank ?? 0, e.frequency, e.castsLeft]);
const cast = (c: Character, spell: string, rank?: number) => {
    const row = entries(c).find(e => nameOf(e.spellId) === spell && (rank === undefined || e.rank === rank))!;
    return spendItemGrantedSpell(c, row.castItemKey!, row.spellId, row.useKey ?? row.spellId);
};
const left = (c: Character) => entries(c).map(e => e.castsLeft);
const dcOf = (c: Character, spell: string) => {
    const row = entries(c).find(e => nameOf(e.spellId) === spell)!;
    return getItemRowStats(c, row.itemId, row.spellId)?.dc;
};

describe('lo stato che l\'artefatto chiede', () => {
    it('Serithtial lancia solo impugnata: Guarigione o Anello della Verità di rango 9, un uso all\'ora in comune, CD 45', () => {
        expect(rows(build([item('Serithtial')]))).toEqual([]);
        const c = build([held('Serithtial')]);
        expect(rows(c)).toEqual([['Heal', 9, 'hour', 1], ['Ring of Truth', 9, 'hour', 1]]);
        expect(dcOf(c, 'Heal')).toBe(45);
        expect(left(cast(c, 'Heal'))).toEqual([0, 0]);
    });

    it('Ascia Nera: Restaurazione e Corpo Sano entrambi di rango 6 (Monster Core: «a 6th-rank sound body spell»)', () => {
        expect(rows(build([held('Blackaxe')]))).toEqual([['Restoration', 6, 'minute', 1], ['Sound Body', 6, 'minute', 1]]);
    });

    it('la Veste Scintillante di Sorshen lancia solo indossata', () => {
        expect(rows(build([item('Sorshen\'s Scintillating Garment')]))).toEqual([]);
        expect(rows(worn('Sorshen\'s Scintillating Garment'))).toEqual([['Dizzying Colors', 10, 'hour', 1]]);
    });

    it('Tagliaanime (Eroica) è un\'arma investita: serve impugnata e investita', () => {
        expect(rows(build([held('Soulcutter (Heroic)')]))).toEqual([]);
        expect(rows(build([invested('Soulcutter (Heroic)')]))).toEqual([]);
        expect(rows(build([held('Soulcutter (Heroic)', { invested: true })]))).toEqual([['Weapon Storm', 9, 'hour', 1]]);
    });
});

describe('carte dell\'Harrow', () => {
    it('serve investita; il rango è metà del livello, minimo 6', () => {
        expect(rows(build([item('The Beating')]))).toEqual([]);
        expect(rows(build([invested('The Beating')], { level: 10 }))).toEqual([['Pernicious Poltergeist', 6, 'daily', 1]]);
        expect(rows(build([invested('The Beating')], { level: 18 }))).toEqual([['Pernicious Poltergeist', 9, 'daily', 1]]);
    });

    it('«CD di classe o degli incantesimi»: la più alta delle due', () => {
        const fighter = build([invested('The Beating')]);
        expect(dcOf(fighter, 'Pernicious Poltergeist')).toBe(calculateClassDC(fighter, [])!.value);
        const mage = wizard([invested('The Beating')]);
        expect(dcOf(mage, 'Pernicious Poltergeist')).toBe(Math.max(getSpellcastingStats(mage).spellDC, calculateClassDC(mage, [])!.value));
        expect(dcOf(mage, 'Pernicious Poltergeist')).toBe(getSpellcastingStats(mage).spellDC);
    });

    it('«CD di classe»: quella di classe anche per chi ha la CD degli incantesimi più alta', () => {
        const mage = wizard([invested('The Betrayal')]);
        expect(dcOf(mage, 'Dominate')).toBe(calculateClassDC(mage, [])!.value);
        expect(dcOf(mage, 'Dominate')).toBeLessThan(getSpellcastingStats(mage).spellDC);
    });

    it('La Malattia: Epidemia Spirituale solo dal 15°, con l\'uso in comune', () => {
        expect(rows(build([invested('The Sickness')], { level: 14 }))).toEqual([['Abyssal Plague', 7, 'daily', 1]]);
        const c = build([invested('The Sickness')], { level: 15 });
        expect(rows(c)).toEqual([['Abyssal Plague', 7, 'daily', 1], ['Spiritual Epidemic', 7, 'daily', 1]]);
        expect(left(cast(c, 'Spiritual Epidemic'))).toEqual([0, 0]);
    });

    it('L\'Uomo della Montagna: Ingrandire di 2° o di 4°, un uso solo', () => {
        const c = build([invested('The Mountain Man')]);
        expect(rows(c)).toEqual([['Enlarge', 2, 'daily', 1], ['Enlarge', 4, 'daily', 1]]);
        expect(left(cast(c, 'Enlarge', 4))).toEqual([0, 0]);
    });
});

describe('ranghi e usi particolari', () => {
    it('Rovo (Briar): i quattro stadi di Resilienza della Quercia condividono i tre usi al giorno', () => {
        const c = build([held('Briar')]);
        const stages = (x: Character) => rows(x).filter(row => row[0] === 'Oaken Resilience');
        expect(stages(c)).toEqual([2, 4, 6, 8].map(rank => ['Oaken Resilience', rank, 'daily', 3]));
        expect(stages(cast(c, 'Oaken Resilience', 8)).map(row => row[3])).toEqual([2, 2, 2, 2]);
    });

    it('Soffio di Vita di Rovo («una volta al mese») non torna con una notte', () => {
        const spent = cast(build([held('Briar')]), 'Breath of Life');
        const after = entries(resetItemGrantedSpellsOnRest(spent)).find(e => nameOf(e.spellId) === 'Breath of Life')!;
        expect([after.rank, after.frequency, after.castsLeft]).toEqual([5, 'week', 0]);
    });

    it('il Ventaglio della Fenice: Rianimare i Morti una volta sola, di rango 8', () => {
        expect(rows(build([held('Phoenix Fighting Fan')]))).toEqual([['Quandary', 8, 'daily', 1], ['Raise Dead', 8, 'daily', 1]]);
    });

    it('la Fiamma Primordiale sale a metà livello solo per chi lancia più in alto del rango scritto', () => {
        const ranks = (c: Character) => entries(c).map(e => [nameOf(e.spellId), e.rank]);
        expect(ranks(build([item('Primordial Flame')]))).toEqual([['Sunburst', 7], ['Ignition', 5]]);
        // mago di 13°: slot fino al 7°, non oltre il 7° dello Scoppio Solare ma oltre il 5° di Accensione
        expect(ranks(wizard([item('Primordial Flame')], { level: 13 }))).toEqual([['Sunburst', 7], ['Ignition', 7]]);
        expect(ranks(wizard([item('Primordial Flame')]))).toEqual([['Sunburst', 10], ['Ignition', 10]]);
    });

    it('la Scaglia Ombreggiata evoca fino a metà del livello, per eccesso (il limite vero è la creatura uccisa)', () => {
        expect(rows(build([invested('Shadowed Scale, the Jungle Secret')], { level: 17 }))).toEqual([['Summon Plant or Fungus', 9, 'hour', 1]]);
    });

    it('la Corona Verdeggiante: un lancio di rango 10 al minuto e tre del giardino al giorno', () => {
        const c = wizard([invested('Viridian Crown')]);
        expect(rows(c)).toEqual([
            ...['Cleanse Affliction', 'Detect Poison', 'Heal', 'Light'].map(spell => [spell, 10, 'minute', 1]),
            ['Scrying', 6, 'unlimited', 999],
            ...['Field of Life', 'Moment of Renewal', 'Tree of Seasons'].map(spell => [spell, 9, 'daily', 3]),
        ]);
        expect(left(cast(c, 'Field of Life')).slice(-3)).toEqual([2, 2, 2]);
    });
});

describe('Sigillo del Padre della Forgia e Corno di Ruggine', () => {
    const sealed = () => {
        const base = item('Full Plate');
        const armor = buildArmorOptionsItem(base, getArmor().find(a => a.name === 'Full Plate')!, { potencyRune: 3, resilientRune: 1, propertyRunes: ['forgefathersSeal'] });
        return build([armor], { equippedArmor: armor.id, equippedArmorInstanceId: armor.instanceId });
    };

    it('il sigillo lancia solo inciso sull\'armatura indossata', () => {
        expect(rows(build([item('Forgefather\'s Seal')]))).toEqual([]);
        const c = sealed();
        expect(rows(c)).toEqual([['Earthquake', 8, 'hour', 1], ['Remake', 10, 'daily', 1]]);
        expect(dcOf(c, 'Earthquake')).toBe(40);
    });

    it('inciso e indossato dà resistenza 40 al fuoco', () => {
        expect(sealed().resistances.filter(r => r.type === 'fire').map(r => r.value)).toEqual([40]);
    });

    it('il Corno di Ruggine si usa come un bastone, e Purificare Afflizione resta un\'attivazione a parte', () => {
        const horn = getStaffDefinition(item('Horn of Rust').id)!;
        expect(horn.spells.map(s => [s.spell.name, s.rank])).toEqual([['Divine Lance', 0], ['Noxious Vapors', 1], ['Shatter', 2], ['Stinking Cloud', 3]]);
        expect(rows(build([invested('Horn of Rust')]))).toEqual([['Cleanse Affliction', 2, 'daily', 1]]);
    });
});

describe('Corno della Ruggine: ha il tratto «investito», quindi è un bastone solo da investito', () => {
    it('non investito non è tra i Bastoni, non apre la scheda Incantesimi e non accetta cariche', () => {
        const c = build([item('Horn of Rust')]);
        expect(getStaffViews(c)).toEqual([]);
        expect([showSpellsTab(c, 'desktop'), showSpellsTab(c, 'mobile')]).toEqual([false, false]);
        expect(setStaffExternalCharges(c, 'i-Horn of Rust', 3)).toBe(c);
    });

    it('investito ha i suoi quattro incantesimi e accetta le cariche', () => {
        const c = build([invested('Horn of Rust')]);
        expect(getStaffViews(c).map(v => v.rows.length)).toEqual([4]);
        expect([showSpellsTab(c, 'desktop'), showSpellsTab(c, 'mobile')]).toEqual([true, true]);
        expect(getStaffViews(setStaffExternalCharges(c, 'i-Horn of Rust', 3))[0].max).toBe(3);
    });

    it('un bastone senza il tratto non chiede l\'investitura', () => {
        expect(getStaffViews(build([item('Staff of Fire')]))).toHaveLength(1);
    });
});

describe('Occhio di Abaddon: «Once placed, an oculus grants you constant Darkvision»', () => {
    const human = () => ({ ancestryId: getAncestries().find(a => a.name === 'Human')!.id });
    const darkvision = (c: Character) => (c.senseDetails ?? []).filter(s => s.type === 'darkvision').map(s => s.source);

    it('indossato dà la scurovisione, con l\'Occhio come fonte; portato nello zaino no', () => {
        expect(darkvision(build([item('Oculus of Abaddon')], human()))).toEqual([]);
        expect(darkvision(build([item('Oculus of Abaddon', { worn: true })], human()))).toEqual(['Oculus of Abaddon']);
    });
});

describe('tutti gli artefatti registrati', () => {
    const weapons = () => new Set(getWeapons().map(w => w.id));
    const armors = () => new Set(getArmor().map(a => a.id));
    /** L'oggetto nello stato chiesto: impugnato, indossato e investito */
    const ready = (def: (typeof ARTIFACTS.items)[number]): Character => {
        const state = { ...(weapons().has(def.id) ? { wielded: { hands: 1 as const } } : {}), ...(def.invested ? { invested: true } : {}) };
        const entry = item(def.name, state);
        return wizard([entry], armors().has(def.id) ? { equippedArmor: entry.id } : {});
    };

    it('54 oggetti registrati e 7 esclusi', () => {
        expect(ARTIFACTS.items).toHaveLength(54);
        expect(Object.keys(ARTIFACTS.excluded)).toHaveLength(7);
    });

    it('ognuno dà tutti i suoi incantesimi quando è pronto', () => {
        const missing = ARTIFACTS.items.filter(def => !def.rune).flatMap(def => {
            const given = new Set(entries(ready(def)).map(e => e.spellId));
            return def.casts.filter(c => !given.has(c.spellId)).map(c => `${def.name}: ${nameOf(c.spellId)}`);
        });
        expect(missing).toEqual([]);
    });

    it('un\'esclusione non dà righe', () => {
        for (const name of Object.keys(ARTIFACTS.excluded)) {
            expect(rows(build([held(name, { invested: true })])), name).toEqual([]);
        }
    });

    it('ogni nota è in tutte e due le lingue e in italiano non ha piedi', () => {
        for (const def of ARTIFACTS.items) {
            expect(def.note, def.name).toBeTruthy();
            expect(def.noteIt, def.name).toBeTruthy();
            expect(def.noteIt, def.name).not.toMatch(/\bfeet\b|\bfoot\b|\bpiedi\b|\bft\b/);
        }
    });
});
