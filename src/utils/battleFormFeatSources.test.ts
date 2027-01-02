/**
 * Linguetta «Forma» aperta da un talento senza incantesimo di forma (fix-linguetta-forma-talenti).
 * Gruppo 1: talenti con un effetto proprio nel catalogo delle forme (la famiglia si chiama come il talento).
 * Gruppo 2: talenti che danno «gli effetti di un X di rango N» senza lanciare l'incantesimo (data/featBattleForms.ts).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleFormsByFamily } from '../data/battleForms';
import { getHeritages } from '../data/pf2e-loader';
import { getClassIdByName, getKineticistElementFromGateId, getSpecializationsForClass } from '../data/classSpecializations';
import { getBattleFormChoices, getBattleFormDamageRollFormula, getBattleFormFamilyOptions, getBattleFormFrequency, getBattleFormRankOptions, hasBattleFormTab } from './battleFormTab';
import { featFormSources } from './featBattleFormGrants';
import { sanitizeBattleFormState } from '../types/character';
import { activateBattleForm, deactivateBattleForm, isRageBattleForm } from './battleFormState';
import { startRaging, stopRaging } from './barbarianRage';
import { computeBattleFormView } from './battleFormView';
import { claimTempHp, reconcileEffectTempHp } from './tempHpFromEffect';
import { getAC } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';

const PEST_FORM_SPELL = 'gfPjmG6Fe6D3MFjl'; // Foundry _id of Pest Form
const AERIAL_FORM_SPELL = 'NzXpEzcZAjuDTZjK'; // Foundry _id of Aerial Form

const pc = (level: number, featId: string, featLevel: number, overrides: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level,
    feats: [{ featId, level: featLevel, source: 'ancestry' }],
    ...overrides,
} as Character);

const families = (c: Character) => getBattleFormFamilyOptions(c);
const ranksOf = (c: Character, family: string, variant?: string) => {
    const option = families(c).families.find(f => f.family === family)!;
    const def = option.forms.find(f => f.variant === variant) ?? option.forms[0];
    return getBattleFormRankOptions(c, def, 'feat');
};

describe('gruppo 1: talento con la sua forma nel catalogo', () => {
    // «you can instead gain the effects of both the canine form of 5th-rank animal form and 7th-rank fiery body for 1 minute»
    it('Rampaging Form (slug e _id) apre la linguetta al 17°, non al 16° (invariante del builder)', () => {
        for (const id of ['rampaging-form', 'Zl6vDXJEM7Lbp8JQ']) {
            expect(hasBattleFormTab(pc(17, id, 17)), id).toBe(true);
            expect(hasBattleFormTab(pc(16, id, 17)), id).toBe(false);
        }
    });

    // «If you are a frozen wind kitsune, your form is ice instead of fire»: una sola delle due forme nel selettore
    it('Rampaging Form: forma di fuoco, e quella di ghiaccio solo per il Kitsune del Vento Gelido', () => {
        const fire = families(pc(17, 'rampaging-form', 17)).families;
        expect(fire.map(f => f.family)).toEqual(['Rampaging Form']);
        expect(fire[0].sources).toEqual(['feat']);
        expect(fire[0].forms.map(f => f.name)).toEqual(['Rampaging Form']);
        const frozen = getHeritages().find(h => h.name === 'Frozen Wind Kitsune')!;
        expect(frozen).toBeDefined();
        const ice = families(pc(17, 'rampaging-form', 17, { heritageId: frozen.id })).families;
        expect(ice[0].forms.map(f => f.name)).toEqual(['Rampaging Form (Frozen Winds Kitsune)']);
    });

    // «You fuse with your spirit guide, becoming a hybrid being … This effect lasts 1 minute»
    it('Spirit Guide Form (slug e _id) apre la linguetta al 14°, con la sola famiglia del talento', () => {
        for (const id of ['spirit-guide-form', 'WKRSBu7H9miAwUaR']) {
            const c = pc(14, id, 14);
            expect(hasBattleFormTab(c), id).toBe(true);
            expect(hasBattleFormTab(pc(13, id, 14)), id).toBe(false);
            const options = families(c);
            expect(options.fallbackAll).toBe(false);
            expect(options.families.map(f => f.family)).toEqual(['Spirit Guide Form']);
            expect(ranksOf(c, 'Spirit Guide Form')).toEqual([getBattleFormsByFamily('Spirit Guide Form')[0].rank]);
        }
    });

    it('Spirit Guide Form in uno slot d\'archetipo conta solo con Archetipo Gratuito acceso', () => {
        const inArchetypeSlot = (freeArchetype: boolean): Character => pc(14, 'spirit-guide-form', 14, {
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
            feats: [
                { featId: 'scion-of-domora-dedication', level: 4, source: 'class', slotType: 'class' }, // sempre attiva: decide solo il posto del talento
                { featId: 'spirit-guide-form', level: 14, source: 'class', slotType: 'archetype' },
            ],
        });
        expect(hasBattleFormTab(inArchetypeSlot(false))).toBe(false);
        expect(hasBattleFormTab(inArchetypeSlot(true))).toBe(true);
    });

    // «You transform into a small bird, such as a finch or a sparrow»
    it('A Little Bird Told Me... (slug con i puntini e _id) apre la linguetta all\'8°', () => {
        for (const id of ['a-little-bird-told-me...', 'Vm8Zhwa2zvXhfT5c']) {
            const c = pc(8, id, 8);
            expect(hasBattleFormTab(c), id).toBe(true);
            expect(families(c).families.map(f => f.family)).toEqual(['A Little Bird Told Me...']);
        }
    });
});

describe('gruppo 2: talento che dà gli effetti di un incantesimo di forma a un rango fisso', () => {
    // «You gain the effects of a 1st-rank pest form spell, but you must assume the battle form of a Tiny rat»
    it('Rat Form: Forma Minuscola al 1° rango, non più l\'elenco di tutte le forme', () => {
        for (const id of ['rat-form', 'SuEmijj909yxmYOO']) {
            const c = pc(9, id, 9);
            const options = families(c);
            expect(options.fallbackAll, id).toBe(false);
            expect(options.families.map(f => [f.family, f.sources.join('+')])).toEqual([['Pest Form', 'feat']]);
            expect(ranksOf(c, 'Pest Form')).toEqual([1]);
        }
    });

    // «you gain the effect of a 1st-rank pest form» (Critter Shape, Crawling Form)
    it.each([['critter-shape', 'F6C25qZ9UNYPw7pj'], ['crawling-form', 'eQl4yt4oZp8U0Sfr']])('%s: Forma Minuscola al 1° rango', (slug, id) => {
        for (const featId of [slug, id]) {
            const c = pc(1, featId, 1);
            expect(hasBattleFormTab(c), featId).toBe(true);
            expect(families(c).families.map(f => f.family)).toEqual(['Pest Form']);
            expect(ranksOf(c, 'Pest Form')).toEqual([1]);
        }
    });

    // «You gain the effects of a 4th-rank pest form, except you always transform into a bat»
    it('Form of the Bat: Forma Minuscola al 4° rango', () => {
        for (const id of ['form-of-the-bat', 'H965m1koFvY4FQkF']) {
            const c = pc(13, id, 13);
            expect(hasBattleFormTab(c), id).toBe(true);
            expect(ranksOf(c, 'Pest Form')).toEqual([4]);
        }
        expect(hasBattleFormTab(pc(12, 'form-of-the-bat', 13))).toBe(false);
    });

    // «You gain the effects of a 4th-rank pest form spell. At 14th level, … a 4th- or 5th-rank aerial form spell instead (bat form only)»
    it('Bat Form: Parassita al 4°; dal 14° anche Forma Volante, solo pipistrello, al 4° o 5°', () => {
        const l13 = pc(13, 'bat-form', 10);
        expect(families(l13).families.map(f => f.family)).toEqual(['Pest Form']);
        expect(ranksOf(l13, 'Pest Form')).toEqual([4]);
        const l14 = pc(14, 'FOk8xTCHcHYyENu2', 10);
        expect(families(l14).families.map(f => f.family).sort()).toEqual(['Aerial Form', 'Pest Form']);
        const aerial = families(l14).families.find(f => f.family === 'Aerial Form')!;
        expect(aerial.forms.map(f => f.variant)).toEqual(['Bat']);
        expect(ranksOf(l14, 'Aerial Form', 'Bat')).toEqual([4, 5]);
    });

    it('Bat Form con anche l\'incantesimo Forma Volante: tutte le varianti, ma il talento vale solo per il pipistrello', () => {
        const c = pc(14, 'bat-form', 10, { spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), knownSpells: [AERIAL_FORM_SPELL] } as unknown as Character['spellcasting'] });
        const aerial = families(c).families.find(f => f.family === 'Aerial Form')!;
        expect(aerial.sources).toEqual(['spell', 'feat']);
        expect(aerial.forms.map(f => f.variant).sort()).toEqual(['Bat', 'Bird', 'Pterosaur', 'Wasp']);
        const bird = aerial.forms.find(f => f.variant === 'Bird')!;
        expect(getBattleFormRankOptions(c, bird, 'feat')).toEqual([]);
        expect(getBattleFormRankOptions(c, aerial.forms.find(f => f.variant === 'Bat')!, 'feat')).toEqual([4, 5]);
    });

    // «choose either aerial form, animal form, dinosaur form, or insect form … the effects of a 5th-rank casting of your chosen form spell»
    it('Animal Shape (slug e _id): le quattro famiglie al 5° rango', () => {
        for (const id of ['animal-shape', 'OpSHTPkoZDrqR0Mq']) {
            const c = pc(17, id, 17);
            expect(families(c).families.map(f => f.family).sort(), id).toEqual(['Aerial Form', 'Animal Form', 'Dinosaur Form', 'Insect Form']);
            for (const family of ['Aerial Form', 'Animal Form', 'Dinosaur Form', 'Insect Form']) expect(ranksOf(c, family), family).toEqual([5]);
        }
        expect(hasBattleFormTab(pc(16, 'animal-shape', 17))).toBe(false);
    });

    // Lotto 2: «after you choose a form, you can't change the form» — la scelta salvata sul talento lascia la sola famiglia scelta
    it('Animal Shape con la forma scelta sul talento: solo quella famiglia (slug e _id)', () => {
        for (const id of ['animal-shape', 'OpSHTPkoZDrqR0Mq']) {
            const c = pc(17, id, 17, { feats: [{ featId: id, level: 17, source: 'ancestry', choices: ['insect-form'] }] });
            expect(families(c).families.map(f => f.family), id).toEqual(['Insect Form']);
            expect(ranksOf(c, 'Insect Form')).toEqual([5]);
        }
        const dino = pc(17, 'animal-shape', 17, { feats: [{ featId: 'animal-shape', level: 17, source: 'ancestry', choices: ['dinosaur-form'] }] });
        expect(families(dino).families.map(f => f.family)).toEqual(['Dinosaur Form']);
        // con Critter Shape resta anche la Forma Minuscola al 4°
        const withCritter = pc(17, 'animal-shape', 17, { feats: [
            { featId: 'critter-shape', level: 1, source: 'ancestry' }, { featId: 'animal-shape', level: 17, source: 'ancestry', choices: ['aerial-form'] },
        ] });
        expect(families(withCritter).families.map(f => f.family).sort()).toEqual(['Aerial Form', 'Pest Form']);
        expect(ranksOf(withCritter, 'Pest Form')).toEqual([1, 4]);
    });

    // Animal Shape: «If you have the Critter Shape feat, you can choose to gain the effects of a 4th-rank pest form, can remain in critter shape indefinitely»
    it('Critter Shape con Animal Shape: Forma Minuscola al 1° o al 4° rango', () => {
        const both = pc(17, 'critter-shape', 1, { feats: [{ featId: 'critter-shape', level: 1, source: 'ancestry' }, { featId: 'animal-shape', level: 17, source: 'ancestry' }] });
        expect(ranksOf(both, 'Pest Form')).toEqual([1, 4]);
        expect(ranksOf(pc(17, 'critter-shape', 1), 'Pest Form')).toEqual([1]);
    });

    // «You're affected by an elemental form spell … You can heighten it to any spell rank up to half your level rounded up»
    it('Elemental Transformation: Forma Elementale dal 5° rango fino a metà del livello', () => {
        expect(ranksOf(pc(10, 'elemental-transformation', 10), 'Elemental Form')).toEqual([5]);
        expect(ranksOf(pc(13, 'KwYtlupIsQyx7n8Z', 10), 'Elemental Form')).toEqual([5, 6, 7]);
        expect(hasBattleFormTab(pc(9, 'elemental-transformation', 10))).toBe(false);
    });

    // Durata all'attivazione dalla linguetta (activateBattleForm, fonte 'feat'): quella dell'incantesimo, salvo Cambiare Forma senza scadenza
    it.each([
        ['crawling-form', 1, 1, 'Pest Form', 1, undefined], // «You can Change Shape to assume a crawling form»: nessuna durata
        ['animal-shape', 17, 17, 'Animal Form', 5, undefined], // «You can remain in animal shape indefinitely»
        ['critter-shape', 1, 1, 'Pest Form', 1, 100], // «You can remain in critter shape for up to 10 minutes» = i 10 minuti di pest form
        ['form-of-the-bat', 13, 13, 'Pest Form', 4, 100], // gli effetti di pest form: i suoi 10 minuti
        ['elemental-transformation', 13, 10, 'Elemental Form', 6, 10], // elemental form: 1 minuto
    ] as const)('durata: %s', (featId, level, featLevel, family, rank, rounds) => {
        const c = pc(level, featId, featLevel);
        const def = getBattleFormsByFamily(family)[0];
        const on = activateBattleForm(c, { formId: def.id, rank, source: 'feat' });
        expect(on.battleForm, 'la forma si attiva').toBeDefined();
        expect(on.battleForm!.roundsRemaining).toBe(rounds);
    });

    it('Critter Shape con Animal Shape: al 4° rango non scade, al 1° restano i 10 minuti', () => {
        const both = pc(17, 'critter-shape', 1, { feats: [{ featId: 'critter-shape', level: 1, source: 'ancestry' }, { featId: 'animal-shape', level: 17, source: 'ancestry' }] });
        const pest = getBattleFormsByFamily('Pest Form')[0];
        expect(activateBattleForm(both, { formId: pest.id, rank: 4, source: 'feat' }).battleForm!.roundsRemaining).toBeUndefined();
        expect(activateBattleForm(both, { formId: pest.id, rank: 1, source: 'feat' }).battleForm!.roundsRemaining).toBe(100);
    });

    // Elemental Transformation: «You're affected by an elemental form spell with the same trait as your kinetic element» (revisione #695, B1)
    it('Elemental Transformation: la scelta dell\'elemento propone solo quello del cancello (i due col cancello doppio)', () => {
        const kineticistId = getClassIdByName('Kineticist')!;
        const gate = (el: string) => getSpecializationsForClass(kineticistId)[0].options.find(g => getKineticistElementFromGateId(g.id) === el)!.id;
        const elemental = getBattleFormsByFamily('Elemental Form')[0];
        const elementsOf = (c: Character, source: 'feat' | 'spell') => getBattleFormChoices(c, elemental, source, 5)
            .find(ch => ch.flag === 'spellEffectElementalForm')?.options.map(o => o.key);
        const fire = pc(10, 'elemental-transformation', 10, { classId: kineticistId, classSpecializationId: gate('fire') });
        expect(elementsOf(fire, 'feat')).toEqual(['fire']);
        const dual = pc(10, 'elemental-transformation', 10, { classId: kineticistId, classSpecializationId: [gate('water'), gate('air')] } as unknown as Partial<Character>);
        expect(elementsOf(dual, 'feat')?.sort()).toEqual(['air', 'water']);
        // L'incantesimo Forma Elementale lascia tutti e sei gli elementi
        expect(elementsOf(fire, 'spell')).toEqual(['air', 'earth', 'fire', 'metal', 'water', 'wood']);
    });

    // Animal Shape: «can use your humanoid form's AC if it's higher than what the animal form grants» (revisione #695, B2)
    describe('Animal Shape: la CA della forma umanoide se è più alta', () => {
        const animal = () => getBattleFormsByFamily('Animal Form')[0];
        // Un bonus di oggetto alla CA conta per la CA propria e non per quella della forma
        const armored = (c: Character): Character => ({ ...c, buffs: [{ id: 'qa-armor', name: 'Armatura', bonus: 30, type: 'item', selector: 'ac' }] } as Character);
        const acOf = (c: Character, source: 'feat' | 'spell', formId = animal().id, rank = 5) => computeBattleFormView(c, { formId, rank, source })!.ac!;

        it('CA propria più alta: la vista usa quella', () => {
            const c = armored(pc(17, 'animal-shape', 17));
            const own = getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));
            const ac = acOf(c, 'feat');
            expect(own).toBeGreaterThan(ac.base + ac.bonus);
            expect(ac.ownAc).toBe(own);
            expect(ac.total).toBe(own);
        });

        it('CA propria più bassa: resta quella della forma', () => {
            const c = pc(17, 'animal-shape', 17);
            const own = getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));
            const ac = acOf(c, 'feat');
            expect(own).toBeLessThan(ac.base + ac.bonus);
            expect(ac.ownAc).toBeUndefined();
            expect(ac.total).toBe(ac.base + ac.bonus);
        });

        it('solo per Animal Shape: non con l\'incantesimo né con Critter Shape al 4°', () => {
            const c = armored(pc(17, 'animal-shape', 17, { feats: [{ featId: 'critter-shape', level: 1, source: 'ancestry' }, { featId: 'animal-shape', level: 17, source: 'ancestry' }] }));
            expect(acOf(c, 'spell').ownAc).toBeUndefined();
            expect(acOf(c, 'feat', getBattleFormsByFamily('Pest Form')[0].id, 4).ownAc).toBeUndefined();
        });
    });

    it('con anche l\'incantesimo Forma Minuscola: due fonti, il talento al suo rango e l\'incantesimo ai suoi (lotto 2: la fonte resta salvata)', () => {
        const c = pc(13, 'form-of-the-bat', 13);
        const pest = getBattleFormsByFamily('Pest Form')[0];
        expect(featFormSources(c, pest, 4)).toEqual(['Form of the Bat']);
        const on = activateBattleForm(c, { formId: pest.id, rank: 4, source: 'feat', grantedBy: 'Form of the Bat' });
        expect(on.battleForm!.grantedBy).toBe('Form of the Bat');
        expect(sanitizeBattleFormState(on.battleForm)!.grantedBy).toBe('Form of the Bat');
        // una forma da incantesimo non salva una fonte di talento
        expect(activateBattleForm(c, { formId: pest.id, rank: 1, source: 'spell', grantedBy: 'Form of the Bat' }).battleForm!.grantedBy).toBeUndefined();
    });

    it('con anche l\'incantesimo Forma Minuscola: due fonti, il talento al suo rango e l\'incantesimo ai suoi', () => {
        const c = pc(13, 'form-of-the-bat', 13, { spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), knownSpells: [PEST_FORM_SPELL] } as unknown as Character['spellcasting'] });
        const pest = families(c).families.find(f => f.family === 'Pest Form')!;
        expect(pest.sources).toEqual(['spell', 'feat']);
        expect(getBattleFormRankOptions(c, pest.forms[0], 'feat')).toEqual([4]);
        expect(getBattleFormRankOptions(c, pest.forms[0], 'spell')).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });
});

describe('lotto 2: Animal Rage (Furia Animale)', () => {
    const barbarian = (animal: string, extra: Partial<Character> = {}): Character => pc(8, 'animal-rage', 8, {
        classId: getClassIdByName('Barbarian') ?? undefined, barbarianInstinctChoice: { animal } as Character['barbarianInstinctChoice'], ...extra,
    });
    const raging = (c: Character) => startRaging(c);

    // «You transform into your animal. You gain the effects of the 3rd-rank animal form spell»
    it('la forma del proprio animale al 3° rango: il lupo è il canide', () => {
        const c = barbarian('wolf');
        const options = families(c);
        expect(options.families.map(f => [f.family, f.forms.map(d => d.variant).join()])).toEqual([['Animal Form', 'Canine']]);
        expect(ranksOf(c, 'Animal Form', 'Canine')).toEqual([3]);
        expect(featFormSources(c, options.families[0].forms[0], 3)).toEqual(['Animal Rage']);
        expect(families(barbarian('bear')).families[0].forms.map(d => d.variant)).toEqual(['Bear']);
    });

    it('un animale che Forma di Animale non ha (ragno): tutte le varianti, sceglie il giocatore', () => {
        expect(families(barbarian('spider')).families[0].forms.length).toBeGreaterThan(10);
    });

    // «except you use your own statistics, temporary Hit Points, and unarmed attacks instead of those granted by animal form»
    it('statistiche proprie: la propria CA, niente abilità, Colpi e PF temporanei della forma; restano taglia, Velocità e sensi', () => {
        const c = raging(barbarian('bear'));
        const def = families(c).families[0].forms[0];
        const v = computeBattleFormView(c, { formId: def.id, rank: 3, source: 'feat', grantedBy: 'Animal Rage' })!;
        expect(v.ac!.total).toBe(getAC(c, calculateConditionPenalties(getEffectiveConditions(c))));
        expect(v.ac!.ownAlways).toBe(true);
        expect(v.skills).toEqual([]);
        expect(v.strikes).toEqual([]);
        expect(v.tempHp).toBeUndefined();
        expect(v.flags.ownStatistics).toBe(true);
        expect(v.flags.rageAbility).toBe(true);
        expect(v.size).toBe('medium'); // Forma di Animale al 3°: Media
        expect(Object.keys(v.speeds).length).toBeGreaterThan(0);
        // la stessa forma dall'incantesimo resta com'era
        const spell = computeBattleFormView(c, { formId: def.id, rank: 3, source: 'spell' })!;
        expect(spell.strikes.length).toBeGreaterThan(0);
        expect(spell.flags.ownStatistics).toBe(false);
    });

    it('attivazione: niente PF temporanei della forma, durata di Forma di Animale; la fine della Furia chiude la forma e toglie i PF della Furia', () => {
        const c = raging(barbarian('bear'));
        const rageTemp = c.hitPoints.temporary;
        expect(rageTemp).toBeGreaterThan(0);
        const def = families(c).families[0].forms[0];
        const on = activateBattleForm(c, { formId: def.id, rank: 3, source: 'feat', grantedBy: 'Animal Rage' });
        expect(on.battleForm!.tempHpGranted).toBeUndefined();
        expect(on.hitPoints.temporary).toBe(rageTemp);
        expect(on.battleForm!.roundsRemaining).toBe(10);
        expect(isRageBattleForm(on)).toBe(true);
        const off = stopRaging(on);
        expect(off.battleForm).toBeUndefined();
        expect(off.activeRage).toBeUndefined();
        expect(off.hitPoints.temporary).toBe(0);
        // una forma che non è una capacità di furia resta quando la Furia finisce
        const pest = getBattleFormsByFamily('Pest Form')[0];
        const other = activateBattleForm(c, { formId: pest.id, rank: 1, source: 'spell' });
        expect(isRageBattleForm(other)).toBe(false);
        expect(stopRaging(other).battleForm?.formId).toBe(pest.id);
    });
});

describe('lotto 2: Dragon Transformation (Trasformazione in Drago)', () => {
    const dragonForm = () => getBattleFormsByFamily('Dragon Form')[0];
    const barbarian = (level: number, extra: Partial<Character> = {}): Character => pc(level, 'dragon-transformation', 16, {
        classId: getClassIdByName('Barbarian') ?? undefined, classSpecializationId: 'dragon-instinct',
        abilityScores: { str: 20, dex: 14, con: 16, int: 10, wis: 10, cha: 10 },
        barbarianInstinctChoice: { dragonType: 'diabolic' } as Character['barbarianInstinctChoice'], ...extra,
    });
    const view = (c: Character) => computeBattleFormView(c, { formId: dragonForm().id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: c.barbarianInstinctChoice?.dragonType ?? 'diabolic' } })!;
    const strike = (c: Character, slug: string) => view(c).strikes.find(s => s.slug === slug)!;

    it('Forma di Drago al 6° rango, con il solo drago dell\'istinto', () => {
        const c = barbarian(16);
        expect(families(c).families.map(f => f.family)).toEqual(['Dragon Form']);
        expect(ranksOf(c, 'Dragon Form')).toEqual([6]);
        expect(getBattleFormChoices(c, dragonForm(), 'feat', 6).find(x => x.flag === 'dragonForm')!.options.map(o => o.key)).toEqual(['diabolic']);
        // l'incantesimo resta con tutti i draghi
        expect(getBattleFormChoices(c, dragonForm(), 'spell', 6).find(x => x.flag === 'dragonForm')!.options.length).toBeGreaterThan(10);
        // senza drago dell'istinto scelto: tutti
        const none = barbarian(16, { barbarianInstinctChoice: {} as Character['barbarianInstinctChoice'] });
        expect(getBattleFormChoices(none, dragonForm(), 'feat', 6).find(x => x.flag === 'dragonForm')!.options.length).toBeGreaterThan(10);
    });

    // «you use your own AC and attack modifier, you apply your extra damage from Rage»
    it('CA e attacco propri, danno della Furia sui Colpi (dimezzato sugli agili)', () => {
        const c = startRaging(barbarian(16));
        const v = view(c);
        expect(v.ac!.total).toBe(getAC(c, calculateConditionPenalties(getEffectiveConditions(c))));
        expect(v.ac!.ownAlways).toBe(true);
        expect(v.flags.ownStatistics).toBe(false);
        expect(v.flags.rageAbility).toBe(true);
        for (const s of v.strikes) {
            expect(s.usesOwn, s.slug).toBe(true);
            expect(s.attack, s.slug).toBe(s.ownBonus);
        }
        // Forma di Drago: +6 ai danni; la Furia di un istinto del drago non potenziato: +2, +1 sull'artiglio agile
        expect(strike(c, 'jaws').damage.modifier).toBe(8);
        expect(strike(c, 'jaws').rage).toBe(2);
        expect(strike(c, 'claw').damage.modifier).toBe(7);
        expect(strike(c, 'claw').rage).toBe(1);
        // senza Furia (anteprima): niente danno della Furia
        expect(strike(barbarian(16), 'jaws').damage.modifier).toBe(6);
        expect(strike(barbarian(16), 'jaws').rage).toBeUndefined();
    });

    it('05 Furia Possente si aggiunge una volta con il tipo di Furia sulle Fauci e sul Colpo agile', () => {
        const angry = startRaging(barbarian(16, { barbarianInstinctChoice: { dragonType: 'cinder' } }));
        const c = { ...angry, activeRage: { ...angry.activeRage!, instinctEmpowered: true } };
        for (const [part, amount] of [['jaws', 16], ['claw', 8]] as const) {
            const s = strike(c, part);
            const id = part + '-mighty-rage';
            expect.soft(s.extras.find(e => e.id === id)).toMatchObject({ kind: 'conditional', formula: String(amount), damageType: 'fire' });
            expect.soft(getBattleFormDamageRollFormula(s, new Set([id]))).toBe(getBattleFormDamageRollFormula(s, new Set()) + '+' + amount);
            expect(strike({ ...c, activeRage: { ...c.activeRage, firstTurnEnded: true } }, part).extras.some(e => e.id === id)).toBe(false);
        }
    });

    it('Furia Draconica: il danno della Furia ha il tipo del soffio, come addendo a parte', () => {
        const angry = startRaging(barbarian(16));
        const c = { ...angry, activeRage: { ...angry.activeRage!, instinctEmpowered: true } } as Character;
        const jaws = strike(c, 'jaws');
        expect(jaws.damage.modifier).toBe(6);
        expect(jaws.rage).toBe(16);
        expect(jaws.extras.find(e => e.id === 'jaws-rage')).toMatchObject({ kind: 'always', formula: '16', damageType: 'fire' });
        expect(jaws.damage.totalFormula).toContain('+16');
        expect(strike(c, 'claw').rage).toBe(8);
    });

    // «At 18th level, you gain a +20-foot status bonus to your fly Speed, your damage bonus with dragon Strikes increases to +12, and … +14 status bonus to your Dragon Breath damage»
    it('al 18°: volo +20, bonus ai danni 12, +14 al soffio; il soffio usa la CD di classe', () => {
        const at16 = view(barbarian(16));
        const at18 = view(barbarian(18));
        expect(at18.speeds.fly).toBe(at16.speeds.fly + 20);
        expect(view(barbarian(18)).strikes.find(s => s.slug === 'jaws')!.damage.modifier).toBe(12);
        expect(at16.dragonBreath?.damageBonus).toBeUndefined();
        expect(at18.dragonBreath?.damageBonus).toBe(14);
        expect(at16.dragonBreath?.classDc).toBeGreaterThan(30);
        // la forma dall'incantesimo: niente di tutto questo
        const spell = computeBattleFormView(barbarian(18), { formId: dragonForm().id, rank: 6, source: 'spell', choices: { dragonForm: 'diabolic' } })!;
        expect(spell.dragonBreath).toBeUndefined();
        expect(spell.speeds.fly).toBe(at16.speeds.fly);
    });

    // «Add the temporary Hit Points from dragon form to any you already have from entering a rage»
    it('PF temporanei sommati a quelli della Furia; la fine della forma toglie solo i suoi, la fine della Furia chiude tutto', () => {
        const angry = startRaging(barbarian(16));
        const rageTemp = angry.hitPoints.temporary;
        const on = activateBattleForm(angry, { formId: dragonForm().id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' } });
        expect(on.hitPoints.temporary).toBe(rageTemp + 10);
        expect(on.battleForm).toMatchObject({ tempHpGranted: 10, tempHpStacked: true, roundsRemaining: 10 });
        expect(sanitizeBattleFormState(on.battleForm)!.tempHpStacked).toBe(true);
        // 6 danni subiti, poi fine della forma: la forma si riprende i suoi 10 (i danni si contano sulla parte della Furia)
        const hurt = { ...on, hitPoints: { ...on.hitPoints, temporary: rageTemp + 4 } } as Character;
        expect(deactivateBattleForm(hurt).hitPoints.temporary).toBe(rageTemp - 6);
        // più di 10 danni: non si va sotto zero
        expect(deactivateBattleForm({ ...on, hitPoints: { ...on.hitPoints, temporary: 3 } } as Character).hitPoints.temporary).toBe(0);
        // fine della Furia a forma attiva: prima la forma, poi la Furia
        const off = stopRaging(on);
        expect(off.battleForm).toBeUndefined();
        expect(off.hitPoints.temporary).toBe(0);
    });

    // La somma vale solo sopra i PF di un'azione con tratto rage: quelli di un effetto sono un'altra fonte (una sola alla volta)
    it('sopra i PF temporanei di un effetto non si sommano: resta il valore più alto, col suo legame', () => {
        const angry = startRaging(barbarian(16));
        const launch = { formId: dragonForm().id, rank: 6, source: 'feat' as const, grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' } };
        const card = { id: 'card', effectId: 'fx', name: 'Effect: False Vitality' };
        const withEffect = (amount: number) => claimTempHp(
            { ...angry, activeEffects: [card], hitPoints: { ...angry.hitPoints, temporary: amount } } as unknown as Character, card);
        const higher = activateBattleForm(withEffect(25), launch);
        expect(higher.hitPoints.temporary).toBe(25);
        expect(reconcileEffectTempHp({ ...higher, activeEffects: [] }).hitPoints.temporary).toBe(0);
        expect(view(withEffect(25)).tempHp).toEqual({ granted: 10, current: 25 });
        const lower = activateBattleForm(withEffect(6), launch);
        expect(lower.hitPoints.temporary).toBe(10);
        expect(reconcileEffectTempHp(lower).tempHpFromEffect).toBeUndefined();
        expect(deactivateBattleForm(lower).hitPoints.temporary).toBe(0);
    });
});

describe('lotto 2: eredità kitsune con la volpe', () => {
    const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;

    // Dark Fields / Earthly Wilds Kitsune: «Your alternate form is a fox, which has the statistics of 1st-rank pest form»
    it.each(['Dark Fields Kitsune', 'Earthly Wilds Kitsune'])('%s: linguetta con Forma Minuscola al 1°, senza scadenza', name => {
        const c = { ...createEmptyCharacter(), level: 1, heritageId: heritage(name) } as Character;
        expect(hasBattleFormTab(c)).toBe(true);
        const options = families(c);
        expect(options.fallbackAll).toBe(false);
        expect(options.families.map(f => [f.family, f.sources])).toEqual([['Pest Form', ['feat']]]);
        const pest = options.families[0].forms[0];
        expect(getBattleFormRankOptions(c, pest, 'feat')).toEqual([1]);
        expect(featFormSources(c, pest, 1)).toEqual([name]);
        // Cambiare Forma dell'ascendenza: nessuna durata
        expect(activateBattleForm(c, { formId: pest.id, rank: 1, source: 'feat', grantedBy: name }).battleForm!.roundsRemaining).toBeUndefined();
    });

    it('le altre eredità kitsune non scrivono le statistiche della volpe: niente linguetta', () => {
        const c = { ...createEmptyCharacter(), level: 1, heritageId: heritage('Frozen Wind Kitsune') } as Character;
        expect(hasBattleFormTab(c)).toBe(false);
    });
});

describe('lotto 2: frequenza nella linguetta', () => {
    const t = (key: string) => key;
    const freq = (c: Character, family: string, source: 'feat' | 'spell', grantedBy?: string) =>
        getBattleFormFrequency(c, getBattleFormsByFamily(family)[0], { source, ...(grantedBy ? { grantedBy } : {}) }, t);

    it('dal talento che dà la forma: una volta al giorno, una volta all\'ora, niente per un Cambiare Forma', () => {
        expect(freq(pc(14, 'spirit-guide-form', 14), 'Spirit Guide Form', 'feat', 'Spirit Guide Form')).toBe('feats.frequencyInterval.day'); // «Frequency once per day»
        expect(freq(pc(13, 'form-of-the-bat', 13), 'Pest Form', 'feat', 'Form of the Bat')).toBe('feats.frequencyInterval.PT1H'); // «Frequency once per hour»
        expect(freq(pc(17, 'rampaging-form', 17), 'Rampaging Form', 'feat', 'Rampaging Form')).toBe('feats.frequencyInterval.day'); // «Once per day» solo nel testo
        expect(freq(pc(1, 'crawling-form', 1), 'Pest Form', 'feat', 'Crawling Form')).toBeUndefined();
        // il talento non c'è (livello sotto la soglia): niente frequenza
        expect(freq(pc(13, 'spirit-guide-form', 14), 'Spirit Guide Form', 'feat', 'Spirit Guide Form')).toBeUndefined();
    });

    it('da un incantesimo innato con il nome della forma: i suoi usi al giorno', () => {
        const withInnate = (maxUses: number, itemFrequency?: string) => ({
            ...createEmptyCharacter(), level: 9,
            spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), innateSpells: [{ spellId: PEST_FORM_SPELL, uses: maxUses, maxUses, source: 'QA', sourceType: 'feat', ...(itemFrequency ? { itemFrequency } : {}) }] },
        } as unknown as Character);
        expect(freq(withInnate(1), 'Pest Form', 'spell')).toBe('feats.frequencyInterval.day');
        expect(freq(withInnate(2), 'Pest Form', 'spell')).toBe('feats.frequencyUses');
        expect(freq(withInnate(1, 'once-per-hour'), 'Pest Form', 'spell')).toBe('customItem.spellFrequency.once-per-hour');
        // un incantesimo noto, non innato: nessun limite da ricordare
        expect(freq(pc(9, 'rat-form', 9), 'Pest Form', 'spell')).toBeUndefined();
    });
});
