/**
 * Note con esito, fase 2: le note sul fallimento (e le altre note d'esito) dei Colpi, nei tre modi in cui arrivano al tiro: su una spunta che c'e' gia'
 * (Assalto Brutale, Schianto Stasiano, Schianto Aereo, Lancio Roteante, Stratagemma Certo, Colpo Finale), su una spunta tutta sua (Cannone Impazzito, Ariete dei
 * Cinque Dei, Interruzione dell'Implemento, Proiettile Meteorico, Carica di Balzo, Reticolo Energizzante, Finalizzatore Rivitalizzante) e sempre accese per il
 * Colpo (Bomba di Spore Perniciose, Colpo Disperato). Ogni voce: quando c'e' e quando no, esiti e numeri in inglese e in italiano.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getArmor, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getStanceStrikes } from './grantedUnarmedStrikes';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { resolveWeaponStrike } from './thrownStrike';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import { grantedStrikeId } from './grantedUnarmedStrikes';
import { getStrikeActionTicks } from './strikeActionTicks';
import { equipArmorFromInventory } from './defenseEquip';
import { buildCheckRollDegree } from './checkRollDegree';
import { getStrikeOutcomeNoteTicks, getStrikeOutcomeNotes } from './strikeOutcomeTicks';
import { getRevitalizingFinisherTempHp } from './swashbucklerStrike';
import { collectSituationalEffects, type OptionalRollModifier } from './situationalEffects';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { WeaponRollData } from '../types/dice';

afterEach(() => clearArmedModifiers());

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (className: string | undefined, level: number, feats: string[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), ...(className ? { classId: getClassIdByName(className)! } : {}), level, feats: feats.map(featEntry), ...extra } as Character);
const withPanache = (c: Character) => recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));
const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const dataOf = (c: Character, name: string): WeaponRollData => dataOfWeapon(c, weaponOf(name));
const dataOfWeapon = (c: Character, w: LoadedWeapon): WeaponRollData => {
    const name = w.name;
    const item = { id: w.id, instanceId: `${w.id}-1`, quantity: 1, wielded: true } as unknown as EquippedItem;
    const v = buildWeaponStrikeViews(c, w, item, false, () => '');
    return { weaponId: w.id, scopeKey: 'k', weaponName: name, damageType: w.damageType, isTwoHanded: false, isAgile: true, ...v.view, range: v.range, ...(v.thrown ? { thrown: v.thrown } : {}) } as unknown as WeaponRollData;
};
// the ticks of a weapon carry the weapon's scope in their id (`weapon:<scope>|<id>`)
const tickOf = (d: WeaponRollData, id: string, increment = 0): OptionalRollModifier | undefined => (resolveWeaponStrike(d, increment).optionalModifiers ?? []).find(m => m.id.split('|').pop() === id);
const withEffect = (c: Character, name: string, rank?: number): Character => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} not found`);
    return recalculateCharacter({ ...c, activeEffects: [...(c.activeEffects ?? []), createActiveEffect(def, `inst-${name}`, { rank: rank ?? defaultEffectRank(def), choices: defaultEffectChoices(def) })] } as Character);
};
const bothLanguages = (n: { text: string; textIt: string } | undefined) => { expect(n?.text).toBeTruthy(); expect(n?.textIt).toBeTruthy(); expect(n!.textIt).not.toBe(n!.text); };

describe('note su una spunta che c\'e\' gia\'', () => {
    it('Assalto Brutale (Guerriero 12): sul fallimento 1 dado dell\'arma; non con un\'arma a distanza', () => {
        const c = build('Fighter', 12, ['Brutal Finish']);
        const m = tickOf(dataOf(c, 'Longsword'), 'fighter:brutal-finish');
        expect(m?.outcomeNotes).toHaveLength(1);
        expect(m!.outcomeNotes![0].outcomes).toEqual(['failure']);
        expect(m!.outcomeNotes![0].text).toContain(m!.dice);
        expect(m!.sourceIt).toBe('Assalto Brutale');
        bothLanguages(m!.outcomeNotes![0]);
        expect(tickOf(dataOf(c, 'Shortbow'), 'fighter:brutal-finish')).toBeUndefined();
    });

    it('Assalto Brutale dal 18°: 2 dadi', () => {
        const m = tickOf(dataOf(build('Fighter', 18, ['Brutal Finish']), 'Longsword'), 'fighter:brutal-finish');
        expect(m!.dice).toBe('2d8');
        expect(m!.outcomeNotes![0].text).toContain('2d8');
    });

    it('Stratagemma Certo: la spunta del danno (metà dei dadi del Colpo Strategico dopo il mancato) esiste col talento; la nota sta su Escogita (vedi sotto)', () => {
        const pg = build('Investigator', 5, ['Certain Stratagem']);
        const c = { ...pg, abilityScores: { ...pg.abilityScores, int: 18, str: 10, dex: 10 } };
        const m = tickOf(dataOf(c, 'Rapier'), 'investigator:certain-stratagem:damage');
        expect(m).toBeDefined();
        expect(m!.halfOnMiss).toBe(true);
        const devise = tickOf(dataOf(c, 'Rapier'), 'investigator:devise-a-stratagem:attack')!;
        expect(devise.outcomeNotes![0].text).toContain(`${m!.dice} halved`);
        expect(devise.outcomeNotes![0].textIt).toContain(`${m!.dice} dimezzati`);
        expect(tickOf(dataOf(build('Investigator', 5, []), 'Rapier'), 'investigator:certain-stratagem:damage')).toBeUndefined();
    });

    it('Schianto Aereo (Lottatore): fallimento (perdi la presa) e fallimento critico (cadi Prono), solo a mani nude', () => {
        const c = build(undefined, 10, ['Wrestler Dedication', 'Aerial Piledriver']);
        const fist = { id: 'fist', name: 'Fist', category: 'unarmed' };
        const m = getStrikeActionTicks(c, fist, { ranged: false, weaponDice: 1 }).find(t => t.id === 'strike-aerial-piledriver');
        expect(m?.outcomeNotes?.map(n => n.outcomes)).toEqual([['failure'], ['criticalFailure']]);
        m!.outcomeNotes!.forEach(bothLanguages);
        expect(m!.outcomeNotes![1].text).toContain('Prone');
        expect(getStrikeActionTicks(c, { id: 'sword', name: 'Sword', category: 'martial' }, { ranged: false, weaponDice: 1 }).some(t => t.id === 'strike-aerial-piledriver')).toBe(false);
    });

    it('Schianto Stasiano (Dinamo): solo sul fallimento critico, 1d12 elettricita\' e due attacchi', () => {
        const c = build(undefined, 10, ['Sterling Dynamo Dedication', 'Stasian Smash']);
        const dynamo = { id: grantedStrikeId('sterling-dynamo-dedication', 'sterling-dynamo'), name: 'Sterling Dynamo' };
        const m = getStrikeActionTicks(c, dynamo, { ranged: false, weaponDice: 1 }).find(t => t.id === 'strike-stasian-smash');
        expect(m?.outcomeNotes).toHaveLength(1);
        expect(m!.outcomeNotes![0].outcomes).toEqual(['criticalFailure']);
        expect(m!.outcomeNotes![0].text).toMatch(/1d12 electricity/);
        expect(m!.outcomeNotes![0].textIt).toMatch(/1d12 danni da elettricit/);
        bothLanguages(m!.outcomeNotes![0]);
    });

    it('Lancio Roteante (decisione utente): solo il fallimento critico, "l\'arma non torna"; mai su un altro esito', () => {
        const c = withPanache(build('Swashbuckler', 6, ['Twirling Throw', 'Flying Blade']));
        const m = tickOf(dataOf(c, 'Dagger'), 'range:twirling-throw', 1);
        expect(m?.outcomeNotes).toHaveLength(1);
        expect(m!.outcomeNotes![0].outcomes).toEqual(['criticalFailure']);
        expect(m!.outcomeNotes![0].textIt).toContain('non torna');
    });

    it('Colpo Finale (Pistolero 18): sul fallimento e sul fallimento critico, solo con un\'arma da fuoco', () => {
        // the feat's tick is there while its roll option is on (the situational toggle `final-shot`)
        const c = recalculateCharacter(setSituationToggle(build('Gunslinger', 18, ['Final Shot']), 'final-shot', true));
        const m = (resolveWeaponStrike(dataOf(c, 'Flintlock Pistol'), 1).optionalModifiers ?? []).find(t => t.source === 'Final Shot' && t.degreeRule);
        // two notes: the misfire on a miss, and Off-Guard + Stunned 1 on EVERY outcome (the feat says «regardless of your roll»)
        expect(m?.outcomeNotes?.map(n => n.outcomes)).toEqual([['failure', 'criticalFailure'], ['criticalSuccess', 'success', 'failure', 'criticalFailure']]);
        expect(m!.outcomeNotes![0].textIt).toBe('L\'arma da fuoco si inceppa');
        expect(m!.outcomeNotes![1].text).toMatch(/Off-Guard.*Stunned 1/);
        expect(m!.outcomeNotes![1].textIt).toMatch(/Impreparato.*Stordito 1/);
    });
});

describe('Stratagemma Certo: la nota sta sulla spunta di Escogita uno Stratagemma (attivo su quel Colpo), non sulla spunta del danno', () => {
    // recalculation rebuilds the scores from the boosts: the scores are set after it (Int 18 against Dex 10: Devise a Stratagem gives a real bonus)
    const inv = (feats: string[], int = 18): Character => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Investigator')!, level: 5, feats: feats.map(featEntry) } as Character);
        return { ...c, abilityScores: { ...c.abilityScores, int, str: 10, dex: 10 } };
    };
    const tick = (c: Character, id: string, weapon = 'Rapier') => tickOf(dataOf(c, weapon), id);

    it('con il talento la spunta di Escogita porta la nota (fallimento e fallimento critico) con la fonte «Stratagemma Certo»; la spunta del danno no', () => {
        const c = inv(['Certain Stratagem']);
        const devise = tick(c, 'investigator:devise-a-stratagem:attack')!;
        expect(devise.bonus).toBeGreaterThan(0); // the Int bonus: a real tick
        expect(devise.outcomeNotes).toHaveLength(1);
        expect(devise.outcomeNotes![0]).toMatchObject({ outcomes: ['failure', 'criticalFailure'], source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo' });
        expect(tick(c, 'investigator:certain-stratagem:damage')!.outcomeNotes).toBeUndefined();
        const roll = buildCheckRollDegree([devise], 'ac');
        expect(roll.notes).toHaveLength(1);
        expect(roll.notes![0]).toMatchObject({ source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo' });
    });

    it('a parità la spunta di Escogita a zero sceglie Int con la nota, senza il talento non c’è nessuna nota', () => {
        const c = inv(['Certain Stratagem'], 10);
        const devise = tick(c, 'investigator:devise-a-stratagem:attack')!;
        expect(devise).toMatchObject({ bonus: 0 });
        expect(devise.outcomeNotes).toHaveLength(1);
        expect(tick(inv([], 10), 'investigator:devise-a-stratagem:attack')!.outcomeNotes).toBeUndefined();
        expect(tick(inv([]), 'investigator:devise-a-stratagem:attack')!.outcomeNotes).toBeUndefined();
    });
});

describe('spunta tutta sua, armata per il Colpo', () => {
    const pistol = weaponOf('Flintlock Pistol');
    const ticks = (c: Character, w: LoadedWeapon = pistol) => getStrikeOutcomeNoteTicks(c, w, { weaponDice: 2, instanceId: w.id + '-1' });

    it('Cannone Impazzito: porta il suo bonus di circostanza al danno (pari ai dadi dell\'arma); con l\'opzione loose-cannon accesa non ci sono due spunte e le note stanno sulla spunta del talento', () => {
        const feat = build(undefined, 4, ['Alkenstar Agent Dedication', 'Loose Cannon']);
        const own = ticks(feat).find(t => t.id === 'strike-loose-cannon')!;
        expect(own).toMatchObject({ bonus: 2, bonusType: 'circumstance', selectors: ['damage'] });
        // the feat's own tick is the only place: the situational panel does not list the Foundry option / modifier (a second entry for the same bonus)
        expect(collectSituationalEffects(feat).groups.some(g => g.toggle === 'loose-cannon' || g.effects.some(e => e.source.slug === 'loose-cannon'))).toBe(false);
        expect((dataOf(feat, 'Flintlock Pistol').optionalModifiers ?? []).filter(m => m.source === 'Loose Cannon')).toHaveLength(1);
        // a stored `loose-cannon` toggle (older sheet) neither adds a second tick nor drops the notes
        const on = recalculateCharacter(setSituationToggle(feat, 'loose-cannon', true));
        const cannon = (dataOf(on, 'Flintlock Pistol').optionalModifiers ?? []).filter(m => m.source === 'Loose Cannon');
        expect(cannon).toHaveLength(1);
        expect(cannon[0].id).toContain('strike-loose-cannon');
        expect(cannon[0].outcomeNotes?.map(n => n.outcomes)).toEqual([['failure'], ['criticalFailure']]);
    });

    it('Cannone Impazzito: fallimento e fallimento critico (esplosione 6 m, Riflessi base contro la CD di classe), solo a distanza con arma da fuoco', () => {
        const c = build(undefined, 4, ['Alkenstar Agent Dedication', 'Loose Cannon']);
        const m = ticks(c).find(t => t.id === 'strike-loose-cannon');
        expect(m?.outcomeNotes?.map(n => n.outcomes)).toEqual([['failure'], ['criticalFailure']]);
        expect(m!.outcomeNotes![1].textIt).toMatch(/6 m.*Riflessi.*CD di classe/);
        expect(ticks(c, weaponOf('Longsword')).some(t => t.id === 'strike-loose-cannon')).toBe(false);
        expect(ticks(c, weaponOf('Shortbow')).some(t => t.id === 'strike-loose-cannon')).toBe(false);
        expect(ticks(build(undefined, 4, [])).some(t => t.id === 'strike-loose-cannon')).toBe(false);
    });

    it('Ariete dei Cinque Dei: sul corno d\'urto della Posizione della Capra, Stordito 1 sul fallimento e sul fallimento critico', () => {
        const c = build('Monk', 12, ['Five-Gods Ram']);
        const horn = { id: 'stance-ramming-horn', name: 'Ramming Horn', group: 'brawling', traits: ['unarmed'] } as unknown as LoadedWeapon;
        const m = ticks(c, horn).find(t => t.id === 'strike-five-gods-ram');
        expect(m?.outcomeNotes?.[0].outcomes).toEqual(['failure', 'criticalFailure']);
        expect(m!.outcomeNotes![0].textIt).toContain('Stordito 1');
        expect(ticks(c, weaponOf('Longsword')).some(t => t.id === 'strike-five-gods-ram')).toBe(false);
        expect(ticks(build('Monk', 12, []), horn).some(t => t.id === 'strike-five-gods-ram')).toBe(false);
    });

    it('Interruzione dell\'Implemento: solo il Taumaturgo con l\'implemento arma e il beneficio adepto, 1 danno sul fallimento', () => {
        const sword = weaponOf('Longsword');
        const instance = { id: sword.id, name: sword.name, bulk: sword.bulk, instanceId: sword.id + '-1', wielded: { hands: 1 as const } };
        const thaum = (level: number, adept: string[]) => build('Thaumaturge', level, [], { equipment: [instance], thaumaturgeImplements: { weaponInstanceId: instance.instanceId, implements: ['weapon'], adeptImplements: adept } });
        const m = ticks(thaum(9, ['weapon']), weaponOf('Longsword')).find(t => t.id === 'strike-implements-interruption');
        expect(m?.outcomeNotes?.[0].outcomes).toEqual(['failure']);
        expect(m!.outcomeNotes![0].textIt).toContain('1 danno');
        expect(ticks(thaum(1, []), weaponOf('Longsword')).some(t => t.id === 'strike-implements-interruption')).toBe(false);
    });

    it('Proiettile Meteorico: per ogni versione portata, danni e CD diversi; il fallimento critico e\' l\'arma che si inceppa', () => {
        const owned = (id: string) => build(undefined, 5, [], { equipment: [{ id, instanceId: `${id}-1`, quantity: 5, wielded: false } as unknown as EquippedItem] });
        const base = ticks(owned('2Rnw5hTlMd0YSozb')).find(t => t.id.startsWith('strike-meteor-shot'));
        expect(base?.outcomeNotes?.[0].outcomes).toEqual(['criticalSuccess', 'success', 'failure']);
        expect(base!.outcomeNotes![0].text).toMatch(/3d6 fire.*5-foot emanation.*DC 23/);
        expect(base!.outcomeNotes![0].text).not.toContain('1,5'); // the English text uses feet only; the Italian one metres
        expect(base!.outcomeNotes![0].textIt).toContain('1,5 m');
        expect(base!.outcomeNotes![1].outcomes).toEqual(['criticalFailure']);
        expect(base!.outcomeNotes![1].textIt).toBe('L\'arma si inceppa');
        const major = ticks(owned('mPta1oQq0IWp5uE3')).find(t => t.id.startsWith('strike-meteor-shot'));
        expect(major!.outcomeNotes![0].textIt).toMatch(/9d6.*6 m.*CD 37/);
        expect(major!.sourceIt).toBe('Proiettile Meteorico (Maggiore)');
        expect(ticks(build(undefined, 5, [])).some(t => t.id.startsWith('strike-meteor-shot'))).toBe(false);
        expect(ticks(owned('2Rnw5hTlMd0YSozb'), weaponOf('Longsword')).some(t => t.id.startsWith('strike-meteor-shot'))).toBe(false);
    });

    // the armor in the pack, and the armor equipped THE WAY THE DEFENSE PANEL DOES (equipArmorFromInventory: it sets `equippedArmor`, not the `worn` flag)
    const inPack = (c: Character) => ({ ...c, equipment: [...(c.equipment ?? []), { id: 'AqVJOBjXbeao5An7', instanceId: 'lattice-1', quantity: 1, wielded: false } as unknown as EquippedItem] }) as Character;
    const lattice = (c: Character, worn = true) => (worn ? equipArmorFromInventory(inPack(c), { id: 'AqVJOBjXbeao5An7', acBonus: 3, dexCap: 1 }, 'lattice-1') : inPack(c));

    it('Reticolo Energizzante: solo con l\'armatura INDOSSATA dal pannello Difesa (non in inventario); porta i suoi 6d6 di forza; sul fallimento meta\' della forza (6d6 dimezzati)', () => {
        const m = ticks(lattice(build(undefined, 5, []))).find(t => t.id === 'strike-energizing-lattice');
        expect(m).toMatchObject({ dice: '6d6', diceType: 'force', selectors: ['damage'] });
        expect(ticks(lattice(build(undefined, 5, []), false)).some(t => t.id === 'strike-energizing-lattice')).toBe(false);
        expect(m?.outcomeNotes?.[0].outcomes).toEqual(['failure']);
        expect(m!.outcomeNotes![0].text).toContain('6d6 halved');
        expect(m!.outcomeNotes![0].textIt).toContain('6d6 dimezzati');
        expect(m!.outcomeNotes![0].textIt).toContain('metà del danno da forza');
        expect(ticks(build(undefined, 5, [])).some(t => t.id === 'strike-energizing-lattice')).toBe(false);
    });

    it('Carica di Balzo: per chi ha l\'incantesimo (noto o preparato, per _id o slug); fallimento (bersaglio) e fallimento critico (tu), 1d8 al grado 5 e +1d8 ogni 2 gradi', () => {
        const withSpell = (known: string[]) => build(undefined, 9, [], { spellcasting: { knownSpells: known, spellSlots: {} } } as unknown as Partial<Character>);
        const m = ticks(withSpell(['TDaMnCtZ72uyYrz8'])).find(t => t.id === 'strike-blink-charge');
        expect(m).toMatchObject({ dice: '2d8', diceType: 'force', selectors: ['damage'] }); // the extra damage of rank 5, declared in the reminder
        expect(m!.reminderText).toContain('rank 5');
        expect(m!.reminderTextIt).toContain('grado 5');
        expect(m?.outcomeNotes?.map(n => n.outcomes)).toEqual([['failure'], ['criticalFailure']]);
        expect(m!.outcomeNotes![0].text).toContain('target takes 1d8 force');
        expect(m!.outcomeNotes![0].text).toContain('+1d8 per 2 ranks above 5th');
        expect(m!.outcomeNotes![1].textIt).toContain('subisci 1d8 danni da forza');
        expect(ticks(withSpell(['blink-charge'])).some(t => t.id === 'strike-blink-charge')).toBe(true);
        expect(ticks(withSpell(['other-spell'])).some(t => t.id === 'strike-blink-charge')).toBe(false);
        expect(ticks(build(undefined, 9, [])).some(t => t.id === 'strike-blink-charge')).toBe(false);
    });

    it('le spunte senza danno proprio (Ariete, Interruzione, Proiettile Meteorico) valgono zero e stanno sul tiro d\'attacco', () => {
        const horn = { id: 'stance-ramming-horn', name: 'Ramming Horn', group: 'brawling', traits: ['unarmed'] } as unknown as LoadedWeapon;
        const m = ticks(build('Monk', 12, ['Five-Gods Ram']), horn).find(t => t.id === 'strike-five-gods-ram')!;
        expect(m).toMatchObject({ bonus: 0, selectors: ['attack'] });
        expect(m.dice).toBeUndefined();
    });
});

describe('Finalizzatore Rivitalizzante: terzo finalizzatore del Colpo', () => {
    const swash = (feats: string[]) => withPanache(build('Swashbuckler', 16, feats));
    it('con il talento e il panache: una spunta con le due note (fallimento: tu; colpito: tu e gli alleati entro 9 m), N = meta\' del livello', () => {
        const c = swash(['Revitalizing Finisher']);
        const m = tickOf(dataOf(c, 'Rapier'), 'swashbuckler:revitalizing-finisher');
        expect(m).toBeDefined();
        expect(getRevitalizingFinisherTempHp(c)).toBe(8);
        expect(m!.outcomeNotes?.map(n => n.outcomes)).toEqual([['failure'], ['success', 'criticalSuccess']]);
        expect(m!.outcomeNotes![0].text).toContain('8 temporary');
        expect(m!.outcomeNotes![1].textIt).toContain('entro 9 m');
        expect(m!.sourceIt).toBe('Finalizzatore Rivitalizzante');
        expect(m!.conditions).toContain('finisher');
    });
    it('mai senza panache, senza talento, o con un\'arma ne\' agile ne\' finesse', () => {
        expect(tickOf(dataOf(build('Swashbuckler', 16, ['Revitalizing Finisher']), 'Rapier'), 'swashbuckler:revitalizing-finisher')).toBeUndefined();
        expect(tickOf(dataOf(swash([]), 'Rapier'), 'swashbuckler:revitalizing-finisher')).toBeUndefined();
        expect(tickOf(dataOf(swash(['Revitalizing Finisher']), 'Longsword'), 'swashbuckler:revitalizing-finisher')).toBeUndefined();
    });
    it('il fallimento del Finalizzatore Sicuro e Preciso non vale sul fallimento critico (onFailureOnly)', () => {
        for (const feats of [[], ['Precise Finisher']]) {
            expect(tickOf(dataOf(swash(feats), 'Rapier'), 'swashbuckler:confident-finisher:failure')!.onFailureOnly).toBe(true);
        }
    });
    it('i tre finalizzatori sono azioni diverse: armare uno spegne gli altri', () => {
        const d = dataOf(swash(['Revitalizing Finisher', 'Retreating Finisher']), 'Rapier');
        const ids = ['swashbuckler:confident-finisher:failure', 'swashbuckler:retreating-finisher', 'swashbuckler:revitalizing-finisher'];
        const [conf, retr, rev] = ids.map(id => tickOf(d, id)!);
        for (const m of [conf, retr, rev]) expect(m).toBeDefined();
        setArmedModifier(conf, true); setArmedModifier(retr, true); setArmedModifier(rev, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([rev.id]);
        setArmedModifier(conf, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([conf.id]);
    });
});

describe('Fiducia Eterna (19°): l\'effetto di Sicuro si aggiunge a ogni finalizzatore, ma Ritirata e Rivitalizzante restano due azioni diverse', () => {
    it('al 19°: Sicuro + Ritirata e Sicuro + Rivitalizzante insieme; Ritirata e Rivitalizzante si escludono', () => {
        const d = dataOf(withPanache(build('Swashbuckler', 19, ['Revitalizing Finisher', 'Retreating Finisher'])), 'Rapier');
        const [conf, retr, rev] = ['swashbuckler:confident-finisher:failure', 'swashbuckler:retreating-finisher', 'swashbuckler:revitalizing-finisher'].map(id => tickOf(d, id)!);
        const armed = (...mods: OptionalRollModifier[]) => { clearArmedModifiers(); mods.forEach(m => setArmedModifier(m, true)); return getArmedModifiers().length; };
        expect(armed(conf, retr)).toBe(2);
        expect(armed(conf, rev)).toBe(2);
        expect(armed(retr, rev)).toBe(1);
        expect(armed(conf, retr, rev)).toBe(2);
    });
});

describe('note sempre accese del Colpo, senza spunta', () => {
    it('Bomba di Spore Perniciose: terreno difficile tranne con un fallimento critico, durata e area della bomba', () => {
        const notes = (id: string) => getStrikeOutcomeNotes(build(undefined, 5, []), { id } as unknown as LoadedWeapon);
        const lesser = notes('841G24r5ITFYk5zQ');
        expect(lesser).toHaveLength(1);
        expect(lesser[0].outcomes).toEqual(['criticalSuccess', 'success', 'failure']);
        expect(lesser[0].text).toContain('one square');
        expect(lesser[0].textIt).toContain('un quadretto');
        expect(lesser[0].sourceIt).toBe('Bomba di Spore Perniciose (Inferiore)');
        expect(notes('4Thv3O2smZ8AHNjP')[0].text).toContain('1 minute');
        expect(notes('cbgJbCMU330TVmmO')[0].text).toContain('1 round');
        expect(notes('cbgJbCMU330TVmmO')[0].textIt).toContain('area di spargimento'); // «spargimento» = splash (GLOSSARIO-IT)
        expect(notes('not-a-bomb')).toEqual([]);
    });

    it('Colpo Disperato: con l\'effetto acceso, fallimento e fallimento critico (lasci l\'arma o cadi Prono)', () => {
        const on = getStrikeOutcomeNotes(withEffect(build(undefined, 5, []), 'Desperate Swing'), weaponOf('Longsword'));
        expect(on).toHaveLength(1);
        expect(on[0].outcomes).toEqual(['failure', 'criticalFailure']);
        expect(on[0].textIt).toContain('cadi Prono');
        expect(on[0].sourceIt).toBe('Colpo Disperato');
        expect(getStrikeOutcomeNotes(build(undefined, 5, []), weaponOf('Longsword'))).toEqual([]);
    });

    it('il Colpo porta le note nella finestra dell\'arma (data.outcomeNotes), e il Colpo lanciato le conserva', () => {
        const c = withEffect(build('Swashbuckler', 6, ['Flying Blade']), 'Desperate Swing');
        const melee = dataOf(c, 'Dagger');
        expect(melee.outcomeNotes?.map(n => n.source)).toEqual(['Desperate Swing']);
        expect(resolveWeaponStrike(melee, 1).outcomeNotes?.map(n => n.source)).toEqual(['Desperate Swing']);
        expect(dataOf(build(undefined, 5, []), 'Dagger').outcomeNotes).toBeUndefined();
    });
});

describe('con i dati veri del gioco (id dei caricatori, percorso della finestra dell\'arma), nessun doppione', () => {
    const sourcesOf = (d: WeaponRollData, source: string) => (d.optionalModifiers ?? []).filter(m => m.source === source);
    const carrying = (c: Character, item: { id: string }) => ({ ...c, equipment: [...(c.equipment ?? []), { id: item.id, instanceId: `${item.id}-1`, quantity: 3, wielded: false } as unknown as EquippedItem] }) as Character;

    it('la bomba vera (id del caricatore) tira dalla finestra con la sua nota, in ognuna delle 4 versioni', () => {
        const c = build(undefined, 5, []);
        for (const [name, text] of [['Lesser', 'one square'], ['Moderate', 'splash area'], ['Greater', 'splash area'], ['Major', '1 minute']] as const) {
            const d = dataOf(c, `Pernicious Spore Bomb (${name})`);
            expect(d.outcomeNotes, name).toHaveLength(1);
            expect(d.outcomeNotes![0].text, name).toContain(text);
        }
    });

    it('la munizione vera dell\'inventario (id del caricatore) e un\'arma da fuoca vera: una spunta per versione, nessun doppione', () => {
        const meteor = getGear().find(g => g.name === 'Meteor Shot (Greater)')!;
        const d = dataOf(carrying(build(undefined, 5, []), meteor), 'Flintlock Pistol');
        const ticks = (d.optionalModifiers ?? []).filter(m => m.id.includes('strike-meteor-shot'));
        expect(ticks).toHaveLength(1);
        expect(ticks[0].outcomeNotes![0].text).toContain('6d6');
        expect(dataOf(carrying(build(undefined, 5, []), meteor), 'Longsword').optionalModifiers!.some(m => m.id.includes('strike-meteor-shot'))).toBe(false);
    });

    it('l\'armatura vera (id del caricatore) INDOSSATA: una spunta del Reticolo su un Colpo qualunque; nello zaino no', () => {
        const lattice = getArmor().find(a => a.name === 'Energizing Lattice')!;
        // equipped through the Defense panel's own function, with the real loader armor
        const worn = (c: Character, on: boolean) => {
            const withItem = { ...c, equipment: [{ id: lattice.id, instanceId: 'l-1', quantity: 1, wielded: false } as unknown as EquippedItem] } as Character;
            return on ? equipArmorFromInventory(withItem, { id: lattice.id, acBonus: lattice.acBonus, dexCap: lattice.dexCap }, 'l-1') : withItem;
        };
        expect(sourcesOf(dataOf(worn(build(undefined, 5, []), true), 'Longsword'), 'Energizing Lattice')).toHaveLength(1);
        expect(sourcesOf(dataOf(worn(build(undefined, 5, []), false), 'Longsword'), 'Energizing Lattice')).toHaveLength(0);
    });

    it('il Corno Cozzante vero della Posizione della Capra Impetuosa (stance acceso): una sola spunta dell\'Ariete', () => {
        const c = recalculateCharacter(setSituationToggle(build('Monk', 12, ['Five-Gods Ram', 'Rushing Goat Stance']), 'stance:rushing-goat-stance', true));
        const horn = getStanceStrikes(c).find(w => w.name === 'Ramming Horn')!;
        expect(horn).toBeDefined();
        expect(sourcesOf(dataOfWeapon(c, horn), 'Five-Gods Ram')).toHaveLength(1);
        expect(sourcesOf(dataOf(c, 'Longsword'), 'Five-Gods Ram')).toHaveLength(0);
    });

    it('Cannone Impazzito e Interruzione dell\'Implemento: nessun\'altra spunta con la stessa fonte (la sola nostra)', () => {
        const loose = build(undefined, 4, ['Alkenstar Agent Dedication', 'Loose Cannon']);
        expect(sourcesOf(dataOf(loose, 'Flintlock Pistol'), 'Loose Cannon')).toHaveLength(1);
        const sword = weaponOf('Longsword');
        const instance = { id: sword.id, name: sword.name, bulk: sword.bulk, instanceId: sword.id + '-1', wielded: { hands: 1 as const } };
        const thaum = build('Thaumaturge', 9, [], { equipment: [instance], thaumaturgeImplements: { weaponInstanceId: instance.instanceId, implements: ['weapon'], adeptImplements: ['weapon'] } });
        expect(sourcesOf(dataOf(thaum, 'Longsword'), 'Implement\'s Interruption')).toHaveLength(1);
    });
});
