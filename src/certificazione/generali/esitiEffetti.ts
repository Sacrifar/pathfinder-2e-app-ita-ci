import { expect } from 'vitest';
import { getAncestries, getSpells, getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { createEmptyCharacter, type Character } from '../../types/character';
import { createActiveEffect } from '../../utils/effectInstances';
import { processEffectBonuses } from '../../utils/recalcEffects';
import { getEquippedStrikeItems, getStrikeLine } from '../../utils/strikeData';
import { resolveSpellDamage } from '../../utils/spellRollModifiers';
import { getCharacterSize } from '../../utils/characterSize';
import { effectChoiceOptions } from '../../utils/effectChoiceLabels';
import { withFollowExpertLores } from '../../utils/sheetSkillDefinitions';
import { calculateSkills } from '../../utils/sheetStats';
import { getArmorPenalties } from '../../utils/armorPenalties';
import { calculateConditionPenalties } from '../../utils/conditionModifiers';

function attiva(c: Character, nome: string, choices?: Record<string, string>) {
    const effetto = createActiveEffect(getEffectByName(nome)!, nome, { choices });
    return processEffectBonuses({ ...c, activeEffects: [...c.activeEffects ?? [], effetto] });
}

const t = (k: string) => k;
function colpo(c: Character, pugno = false) {
    const arma = getEquippedStrikeItems(c, getWeapons()).find(i => pugno ? i.isFist : i.weaponData.name === 'Dagger')!;
    return getStrikeLine(c, arma, { language: 'en', t }).damageText;
}

// Il confronto con la regola caricata non basta a dire quanto arriva al tiro.
// Le firme di questi esiti restano distinte da quelle delle trasformazioni.
export function esitiEffetti() {
    const errori: string[] = [];
    function misura(caso: string, atteso: string, letto: string) {
        if (letto !== atteso) errori.push(caso + ' atteso ' + atteso + ' → ' + letto);
    }
    const base = createEmptyCharacter();
    const guerriero = { ...base, level: 10, classId: getClassIdByName('Fighter')! };
    const benedetto = attiva(guerriero, 'Bless');
    expect(benedetto.buffs.map(b => [b.selector, b.type, b.bonus])).toEqual([['attack', 'status', 1]]);

    // Player Core p. 437. Sul fondo resta la componente fisica del Colpo.
    const arma = getWeapons().find(w => w.name === 'Dagger')!;
    const pugnale = attiva({ ...guerriero, abilityScores: { ...base.abilityScores, str: 16 },
        equipment: [{ id: arma.id, instanceId: 'p', name: arma.name, bulk: 1, wielded: { hands: 1 } }] },
    'Emblazon Energy', { weapon: 'p', damageType: 'fire', matchingDomain: 'no' });
    expect(colpo(pugnale)).toBe('1d4+3 piercing +1d4 fire');
    misura('Aquatic Combat', '1d4+3 piercing', colpo(attiva(pugnale, 'Aquatic Combat')));

    // Player Core 2 e descrizioni degli oggetti: −1 per dado anche agli incantesimi.
    const mago = { ...base, level: 10, classId: getClassIdByName('Wizard')! };
    const fuoco = getSpells().find(s => s.name === 'Fireball')!;
    const danni = (c: Character) => resolveSpellDamage(c, fuoco, fuoco.damage, 3).damage ?? '';
    expect(danni(mago)).toBe('6d6 fire');
    for (const grado of ['Lesser', 'Moderate', 'Greater', 'Major']) {
        const nome = 'Serene Mutagen (' + grado + ')';
        misura(nome, '6d6-6 fire', danni(attiva(mago, nome)).replace(/\s*[-−]\s*/, '-'));
    }

    // Enlarge, rango 2: nessun effetto su chi è già Grande. Enorme resta lecito.
    const minotauro = { ...guerriero, ancestryId: getAncestries().find(a => a.name === 'Minotaur')!.id,
        abilityScores: { ...base.abilityScores, str: 18 } };
    expect(getCharacterSize(minotauro)).toBe('large');
    expect(colpo(minotauro, true)).toBe('1d4+4 bludgeoning');
    expect(colpo(attiva(minotauro, 'Enlarge', { enlarge: 'huge' }), true)).toBe('1d4+8 bludgeoning');
    misura('Enlarge large', '1d4+4 bludgeoning', colpo(attiva(minotauro, 'Enlarge', { enlarge: 'large' }), true));

    // Follow the Expert, ChoiceSet del JSON e azione di esplorazione.
    const nome = 'Follow The Expert';
    const lore: Character = { ...guerriero, skills: [
        { name: 'Sailing Lore', ability: 'int', proficiency: 'trained' },
        { name: 'Fishing Lore', ability: 'int', proficiency: 'trained' },
    ] };
    function totali(c: Character) {
        const gradi = calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null));
        return lore.skills.map(s => gradi.find(g => g.name === s.name)!.modifier);
    }
    const segui = (skill: string) => attiva(lore, nome, { followTheExpertSkill: skill, followTheExpertProficiency: 'fte-expert' });
    expect(totali(lore)).toEqual([12, 12]);
    expect(totali(segui('acrobatics'))).toEqual([12, 12]);
    expect(totali(segui('sailing-lore'))).toEqual([14, 12]);
    expect(totali(segui('fishing-lore'))).toEqual([12, 14]);
    // R9. Scegliere la voce per nome come nel menu e usare il valore effettivo.
    const carta = withFollowExpertLores(getEffectByName(nome)!, lore, 'en');
    const scelta = carta.choices.find(c => c.flag === 'followTheExpertSkill')!;
    const menu = effectChoiceOptions(scelta, t, 'en');
    const navigazione = menu.find(o => o.label === 'Sailing Lore');
    const pesca = menu.find(o => o.label === 'Fishing Lore');
    expect(navigazione).toBeDefined();
    expect(pesca).toBeDefined();
    expect(totali(segui(navigazione!.value))).toEqual([14, 12]);
    expect(totali(segui(pesca!.value))).toEqual([12, 14]);
    // Le due alternative concrete sostituiscono la categoria Lore del ChoiceSet.
    const valori = menu.map(o => o.value).filter(v => v !== navigazione!.value && v !== pesca!.value);
    misura(nome, 'acrobatics arcana athletics crafting deception diplomacy intimidation medicine nature occultism performance religion society stealth survival thievery', valori.sort().join(' '));
    return errori;
}
