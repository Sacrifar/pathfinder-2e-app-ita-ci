/**
 * Aumenti di abilità e concessioni dei talenti in ordine di livello: ogni talento legge i gradi che ci sono al suo livello, e l'aumento speso
 * prima non si somma sopra al grado che il talento dà dopo. Nello stesso livello viene prima il talento, poi l'aumento.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getSkillProficienciesBeforeIncrease } from './recalcAbilitiesSkills';
import { getCuratedGrantChoices } from './dedicationAnalyzer';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { growsWithLevel } from './featSkillEffects';
import { buildWalkContext, walkSkillGrant } from './featSkillGrantWalk';

const entry = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra };
};

function sheet(level: number, feats: CharacterFeat[], extra: Partial<Character> = {}, className = 'Fighter'): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, id: 'order', level, classId: getClassIdByName(className)!, feats, ...extra });
}

const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

describe('talento «diventi esperto» preso dopo un aumento già speso', () => {
    // Provocator Dedication (10°), regola Foundry: «You become an expert in Performance»
    const provocator = () => entry('Provocator Dedication', 10);

    it('Dedizione del Provocatore: esperto, non maestro', () => {
        // senza aumenti né talento le due abilità partono non addestrate
        expect([rank(sheet(10, []), 'Performance'), rank(sheet(10, []), 'Athletics')]).toEqual(['untrained', 'untrained']);
        const c = sheet(10, [provocator()], { skillIncreases: { 3: 'Performance', 7: 'Performance' } });
        expect(rank(c, 'Performance')).toBe('expert');
    });

    // Golden League Xun Dedication (8°), concessione scritta a mano: «You gain expert proficiency in two of … Athletics, …»
    it('Xun della Lega Aurea: esperto, non maestro', () => {
        const xun = entry('Golden League Xun Dedication', 8, { choices: ['Athletics', 'Stealth'] });
        const c = sheet(8, [xun], { skillIncreases: { 3: 'Athletics', 7: 'Athletics' } });
        expect(rank(c, 'Athletics')).toBe('expert');
        expect(rank(c, 'Stealth')).toBe('expert');
    });

    it('un aumento speso dopo il talento sale sopra il suo grado', () => {
        const c = sheet(11, [provocator()], { skillIncreases: { 3: 'Performance', 11: 'Performance' } });
        expect(rank(c, 'Performance')).toBe('master');
    });
});

describe('ogni talento legge i gradi del suo livello', () => {
    // Hellknight Preferment (6°): «expert in Intimidation (or in another skill in which you're trained, if you were already an expert)»
    it('già esperto per aumenti precedenti: l\'altra abilità scelta diventa esperta', () => {
        const c = sheet(6, [entry('Hellknight Preferment', 6, { customSlot: true, choices: ['Stealth'] })],
            { manualSkillTraining: ['Stealth'], skillIncreases: { 3: 'Intimidation', 5: 'Intimidation' } });
        expect([rank(c, 'Intimidation'), rank(c, 'Stealth')]).toEqual(['expert', 'expert']);
    });

    // Butterfly Blade Dedication (4°): «trained in Deception and Stealth; if already trained, expert». L'addestramento dell'Intelligenza arriva al 5°
    it('un\'abilità addestrata a un livello successivo per il talento non c\'è ancora', () => {
        const c = sheet(5, [entry('Butterfly Blade Dedication', 4)], {
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } },
            intBonusSkills: { 5: ['Deception'] },
        });
        expect(rank(c, 'Deception')).toBe('trained');
        expect(rank(c, 'Stealth')).toBe('trained');
    });

    // Officer's Mastery: con la Sapienza (Guerra) già maestra, un grado in più (fino a maestro) a un'altra Sapienza
    // L'aumento del 5° non può portare a maestro: se si applica dopo il grado del talento va perso
    it('Maestria dell\'Ufficiale conta l\'aumento speso prima sull\'altra Sapienza', () => {
        const c = sheet(18, [
            entry('Commander Dedication', 2),
            entry('Officer\'s Expertise', 12, { choices: ['Sailing Lore'] }),
            entry('Officer\'s Mastery', 18, { choices: ['Sailing Lore'] }),
        ], { manualSkillTraining: ['Sailing Lore'], skillIncreases: { 3: 'Warfare Lore', 5: 'Sailing Lore', 7: 'Warfare Lore' } });
        expect([rank(c, 'Warfare Lore'), rank(c, 'Sailing Lore')]).toEqual(['master', 'master']);
    });

    // Un aumento può addestrare una Sapienza nuova: la crea al suo livello, e il talento dopo la trova già addestrata
    it('un aumento crea la Sapienza al suo livello: il talento «addestrato» non la alza ancora', () => {
        // Commander Dedication (6°): «trained in Warfare Lore» (se già addestrato, un'altra Sapienza: non diventa esperta)
        const c = sheet(6, [entry('Commander Dedication', 6)], { skillIncreases: { 3: 'Warfare Lore' } });
        expect(rank(c, 'Warfare Lore')).toBe('trained');
    });

    // Demolitionist Dedication: «trained in Engineering Lore or become an expert in it if you were already trained»
    it('la Sapienza creata dall\'aumento c\'è prima del talento, e il Demolitore («se già») la porta a esperto', () => {
        const at = (level: number) => rank(sheet(level, [entry('Demolitionist Dedication', 6)], { skillIncreases: { 3: 'Engineering Lore' } }), 'Engineering Lore');
        expect([at(5), at(6)]).toEqual(['trained', 'expert']);
    });

    // Bardic Lore: «If you have legendary proficiency in Occultism, you gain expert proficiency in Bardic Lore»
    it('Sapienza (Bardica) esperta per chi diventa leggendario in Occultismo con gli aumenti', () => {
        const at = (level: number) => rank(sheet(level, [entry('Bardic Lore', 1)], { skillIncreases: { 3: 'Occultism', 7: 'Occultism', 15: 'Occultism' }, manualSkillTraining: ['Occultism'] }, 'Bard'), 'Bardic Lore');
        expect([at(14), at(15)]).toEqual(['trained', 'expert']);
    });
});

describe('un addestramento di un livello successivo non c\'è prima del suo livello', () => {
    const intAt5 = { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } } as Character['abilityBoosts'];

    it('Intelligenza del 5° e aumento del 3° sulla stessa abilità: addestrato, non esperto', () => {
        const c = sheet(5, [], { abilityBoosts: intAt5, intBonusSkills: { 5: ['Deception'] }, skillIncreases: { 3: 'Deception' } });
        expect(rank(c, 'Deception')).toBe('trained');
    });

    it('abilità aggiuntiva di una dedizione del 4° e aumento del 3°: addestrato, non esperto', () => {
        // la prima scelta è quella propria del talento (armatura), la seconda è l'abilità in più
        const sentinel = entry('Sentinel Dedication', 4, { choices: ['heavy', 'Deception'] });
        expect(rank(sheet(4, [sentinel]), 'Deception')).toBe('trained');
        expect(rank(sheet(4, [sentinel], { skillIncreases: { 3: 'Deception' } }), 'Deception')).toBe('trained');
    });

    // Skilled Human: «trained in one skill of your choice. At 5th level, you become an expert»
    it('l\'esperto del 5° dell\'Umano Esperto non c\'è per un talento del 4°', () => {
        const c = sheet(6, [entry('Hellknight Preferment', 4, { customSlot: true, choices: ['Society'] })], {
            heritageId: getHeritages().find(h => h.name === 'Skilled Human')!.id, heritageSkillChoice: 'intimidation', manualSkillTraining: ['Society'],
        });
        expect([rank(c, 'Intimidation'), rank(c, 'Society')]).toEqual(['expert', 'trained']);
    });
});

describe('le regole di grado si leggono al livello che si sta calcolando', () => {
    // Loremaster Dedication (2°): leggendario in un'abilità con cui si Decifrano Scritti (Arcano, Occultismo, Religione, Società) = esperto in Loremaster Lore
    it('Sapienza (Maestro di Sapienza) esperta dal livello dell\'aumento leggendario', () => {
        const at = (level: number) => rank(sheet(level, [entry('Loremaster Dedication', 2)],
            { manualSkillTraining: ['Arcana'], skillIncreases: { 3: 'Arcana', 7: 'Arcana', 15: 'Arcana' } }), 'Loremaster Lore');
        expect([at(14), at(15), at(16)]).toEqual(['trained', 'expert', 'expert']);
    });

    // Dual Studies: esperto al 7°. Un talento del 4° la trova solo addestrata
    it('il grado del 7° di Studi Duali non c\'è per un talento del 4°', () => {
        const c = sheet(8, [
            entry('Dual Studies', 2, { choices: ['Intimidation', 'Arcana'] }),
            entry('Hellknight Preferment', 4, { customSlot: true, choices: ['Society'] }),
        ], { manualSkillTraining: ['Society'] });
        expect([rank(c, 'Intimidation'), rank(c, 'Society')]).toEqual(['expert', 'trained']);
    });

    // Brilliant Crafter (4°): esperto, maestro al 7°, leggendario al 15°
    it('Artigiano Brillante: gli scatti di Artigianato al 4°, 7° e 15°', () => {
        const at = (level: number) => rank(sheet(level, [entry('Inventor Dedication', 2), entry('Brilliant Crafter', 4)]), 'Crafting');
        expect([at(4), at(6), at(7), at(14), at(15)]).toEqual(['expert', 'expert', 'master', 'master', 'legendary']);
    });

    // Operatic Adventurer (12°): maestro, leggendario al 15°
    it('Avventuriero Operistico: maestro al 12°, leggendario al 15°', () => {
        const at = (level: number) => rank(sheet(level, [entry('Acrobat Dedication', 2), entry('Operatic Adventurer', 12)]), 'Performance');
        expect([at(12), at(14), at(15)]).toEqual(['master', 'master', 'legendary']);
    });
});

// «expert proficiency in two of the following skills (or in two other skills of your choice in which you're trained, if you were
// already an expert in the listed skills)»
describe('Xun della Lega Aurea: già esperto nelle abilità elencate', () => {
    const slots = (experts: string[]) => {
        const list = [...experts.map(name => ({ name, ability: 'str' as const, proficiency: 'expert' as const })),
            { name: 'Stealth', ability: 'dex' as const, proficiency: 'trained' as const },
            { name: 'Society', ability: 'int' as const, proficiency: 'trained' as const }]
            .filter((s, i, all) => all.findIndex(o => o.name === s.name) === i);
        return walkSkillGrant(getFeatSkillGrantByName('Golden League Xun Dedication')!, buildWalkContext(sheet(8, []), list)).slots.map(s => s.options);
    };

    it('nessuna esperta: si sceglie fra le quattro', () => {
        expect(slots([])).toEqual([['Athletics', 'Deception', 'Intimidation', 'Stealth'], ['Athletics', 'Deception', 'Intimidation', 'Stealth']]);
    });

    it('tutte e quattro esperte: due altre abilità in cui si è addestrati', () => {
        expect(slots(['Athletics', 'Deception', 'Intimidation', 'Stealth'])).toEqual([['Society'], ['Society']]);
    });

    it('solo una elencata da salire: quella, poi un\'altra addestrata', () => {
        const walked = walkSkillGrant(getFeatSkillGrantByName('Golden League Xun Dedication')!, buildWalkContext(sheet(8, []), [
            ...['Athletics', 'Deception', 'Intimidation'].map(name => ({ name, ability: 'str' as const, proficiency: 'expert' as const })),
            { name: 'Stealth', ability: 'dex' as const, proficiency: 'untrained' as const },
            { name: 'Society', ability: 'int' as const, proficiency: 'trained' as const },
        ], ['Stealth']));
        expect(walked.slots.map(s => s.options)).toEqual([['Stealth'], ['Society']]);
    });
});

const labels = { t: (k: string) => k, language: 'en' as const, getName: (x: { name: string }) => x.name };

// Old-blood Vishkanya: «If you would automatically become trained in Society (from your background or class, for example)»: si guarda
// il 1° livello, prima di talenti e aumenti, come fa la scheda
describe('piano dell\'eredità: la base è il 1° livello', () => {
    const heritageId = () => getHeritages().find(h => h.name === 'Old-Blood Vishkanya')!.id;
    const asked = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.id.startsWith('heritage-grant-')).length;

    it('un talento o un aumento successivo su Società non fa comparire la scelta', () => {
        const talent = sheet(4, [entry('Sentinel Dedication', 2, { choices: ['heavy', 'Society'] })], { heritageId: heritageId() });
        const increase = sheet(4, [], { heritageId: heritageId(), skillIncreases: { 3: 'Society' } });
        expect([rank(talent, 'Society'), asked(talent), asked(increase)]).toEqual(['trained', 0, 0]);
    });

    it('se Società è già addestrata al 1° livello la scelta c\'è', () => {
        expect(asked(sheet(4, [], { heritageId: heritageId(), manualSkillTraining: ['Society'] }))).toBe(1);
    });
});

// Una regola di grado con soglia di livello o di talento nel predicato va riletta a ogni livello (con `self:level` o `feat:` oggi non ce n'è nessuna; `enhancement:` è di Sapienza Automa)
it('nessuna regola di grado con self:level, feat: o enhancement: nel predicato resta valutata solo al livello del talento', () => {
    const missed = getFeats().flatMap(f => (f.rules ?? [] as Array<Record<string, unknown>>).filter(r => r.key === 'ActiveEffectLike'
        && typeof r.path === 'string' && /^system\.skills\..+\.rank$/.test(r.path)
        && /self:level|"feat:|"enhancement:/.test(JSON.stringify(r.predicate ?? ''))
        && !growsWithLevel(r)).map(() => f.name));
    expect(missed).toEqual([]);
});

const grantMenus = (c: Character) => getFeatPlanChoices(c, labels).filter(s => s.id.startsWith('feat-0-grantPick_'));

// Due scelte della stessa concessione (Old Soul: due abilità a scelta) sono due menu distinti, e valgono entrambe
it('due scelte di una concessione: due menu distinti, anche per una scheda salvata con il nome doppio', () => {
    const c = sheet(4, [entry('Old Soul', 4)]);
    const picked = grantMenus(c)[0].select(c, 'Arcana');
    const second = grantMenus(picked)[1];
    expect([second.value, second.options.some(o => o.value === 'Arcana')]).toEqual(['', false]);
    const both = recalculateCharacter(second.select(picked, 'Occultism'));
    expect([rank(both, 'Arcana'), rank(both, 'Occultism')]).toEqual(['trained', 'trained']);
    // Prima i due menu si chiamavano tutti e due grantPick_0: scegliere il secondo cancellava il nome del primo, restava solo la posizione
    const old = sheet(4, [entry('Old Soul', 4, { choices: ['Arcana', 'Occultism'], choiceMap: { 'old-soul_grantPick_0_1': 'Occultism' } })]);
    expect([rank(old, 'Arcana'), rank(old, 'Occultism'), ...grantMenus(old).map(m => m.value)]).toEqual(['trained', 'trained', 'Arcana', 'Occultism']);
});

// getCuratedGrantChoices non conosce le scelte già fatte: il secondo menu deve comunque passare al ripiego
describe('Xun nel piano: una sola abilità elencata ancora da salire', () => {
    const sheetWith = (experts: string[]) => {
        const c = sheet(8, []);
        return { ...c, skills: c.skills.map(s => experts.includes(s.name) ? { ...s, proficiency: 'expert' as const }
            : s.name === 'Society' ? { ...s, proficiency: 'trained' as const } : { ...s, proficiency: 'untrained' as const }) };
    };
    const slots = (experts: string[]) => getCuratedGrantChoices(getFeats().find(f => f.name === 'Golden League Xun Dedication')!, sheetWith(experts))!
        .map(choice => choice.options?.map(o => o.value));

    it('tre esperte: il primo menu offre la quarta, il secondo le altre addestrate', () => {
        expect(slots(['Athletics', 'Deception', 'Intimidation'])).toEqual([['Stealth'], ['Society']]);
    });

    it('il secondo menu non ripropone l\'abilità scelta nel primo, e la scheda applica le due scelte', () => {
        const c = sheet(8, [entry('Golden League Xun Dedication', 8)], {
            manualSkillTraining: ['Athletics', 'Deception', 'Intimidation', 'Stealth', 'Society'],
            skillIncreases: { 2: 'Athletics', 3: 'Deception', 4: 'Intimidation' },
        }, 'Rogue');
        const first = grantMenus(c);
        expect(first[0].options.map(o => o.value)).toEqual(['Stealth']);
        const picked = first[0].select(c, 'Stealth');
        const second = grantMenus(picked)[1];
        expect(second.value).toBe('');
        expect(second.options.map(o => o.value)).not.toContain('Stealth');
        const both = recalculateCharacter(second.select(picked, 'Society'));
        expect([rank(both, 'Stealth'), rank(both, 'Society')]).toEqual(['expert', 'expert']);
    });

    it('due esperte: tutti e due i menu offrono le due rimaste', () => {
        expect(slots(['Athletics', 'Deception'])).toEqual([['Intimidation', 'Stealth'], ['Intimidation', 'Stealth']]);
    });
});

// Magical Knowledge: «from expert to master … from trained to expert» chiede il grado di partenza, quindi si applica dopo gli aumenti
// del suo livello (piano e scheda nello stesso ordine) e prima di quelli dei livelli successivi
describe('Magical Knowledge e l\'aumento dello stesso livello', () => {
    const knowledge = () => entry('Magical Knowledge', 8, { customSlot: true, choiceMap: { skillMaster: 'arcana', skillExpert: 'nature' } });
    const rogue = (level: number, increases: Record<number, string>) => sheet(level, [knowledge()],
        { manualSkillTraining: ['Arcana', 'Nature'], skillIncreases: increases }, 'Rogue');
    const options = (c: Character, flag: string) => getFeatPlanChoices(c, labels).find(s => s.id === `feat-0-${flag}`)?.options.map(o => o.value) ?? [];

    it('il piano propone i gradi che la scheda applica', () => {
        const c = rogue(8, { 8: 'Arcana' });
        expect([rank(c, 'Arcana'), rank(c, 'Nature')]).toEqual(['master', 'expert']);
        expect(options(c, 'skillMaster')).toContain('arcana');
        expect(options(c, 'skillExpert')).not.toContain('arcana');
    });

    it('il menu dell\'aumento dell\'8° non conta ancora il talento', () => {
        const before = getSkillProficienciesBeforeIncrease(rogue(8, { 8: 'Arcana' }), 8);
        expect(before.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
    });

    it('un aumento successivo sale sopra il grado del talento', () => {
        expect(rank(rogue(9, { 8: 'Arcana', 9: 'Nature' }), 'Nature')).toBe('master');
    });
});

describe('talento e aumento allo stesso livello: prima il talento', () => {
    const asked = (c: Character) => getFeatPlanChoices(c, labels).filter(s => s.parentId === 'feat-0').length;

    // Gli aumenti in più dello stesso livello (Trucchi Eleganti, Taumaturgo) non ci sono ancora quando si sceglie il talento
    it('il piano non conta il Trucco Elegante dello stesso livello', () => {
        const at = (picks: string[]) => sheet(3, [entry('Hellknight Preferment', 3, { customSlot: true })],
            { classSpecializationId: 'KBhwFjdptrKyN5EM', swashbucklerStylishTricks: picks }, 'Swashbuckler');
        // Il Trucco del 3° non porta oltre esperto: il talento ha già dato quel grado
        expect([rank(at([]), 'Intimidation'), rank(at(['Intimidation']), 'Intimidation')]).toEqual(['expert', 'expert']);
        expect(asked(at(['Intimidation']))).toBe(asked(at([])));
    });

    it('il menu dell\'aumento del 9° non mostra l\'aumento del Taumaturgo dello stesso livello', () => {
        const c = sheet(9, [], { thaumaturgeImplements: { extraSkillIncreases: ['Religion'] } as Character['thaumaturgeImplements'] }, 'Thaumaturge');
        // Religione è addestrata dalla classe
        expect(getSkillProficienciesBeforeIncrease(c, 9).find(s => s.name === 'Religion')?.proficiency).toBe('trained');
    });

    // Il Ladro ha un aumento anche al 12°, il livello di Competenza dell'Ufficiale
    const rogue = () => sheet(12, [entry('Commander Dedication', 2), entry('Officer\'s Expertise', 12, { choices: ['Sailing Lore'] })],
        { skillIncreases: { 12: 'Warfare Lore' } }, 'Rogue');

    it('il piano chiede un\'altra Sapienza solo se la scheda la applica', () => {
        const c = rogue();
        const index = c.feats.findIndex(f => f.featId === entry('Officer\'s Expertise', 12).featId);
        const asked = getFeatPlanChoices(c, labels).some(s => s.parentId === `feat-${index}`);
        const applied = rank(c, 'Sailing Lore') !== undefined && rank(c, 'Sailing Lore') !== 'untrained';
        expect(asked).toBe(applied);
        expect(rank(c, 'Warfare Lore')).toBe('master');
    });
});
