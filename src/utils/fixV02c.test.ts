/**
 * Lotto V02-c (triage 3D-1 V02): Forma Ancestrale (lo spirito è fra le eccezioni, Player Core 2 p. 258), Adozione di Stirpe di Elemental Existence
 * (il refuso `preselectCoices`), la Torcia (ha un Colpo, improvvisato: -2) e i quattro effetti a un tiro solo senza il campo nei dati
 * (Physical Boost, Battlefield Persistence, Orchestral Brooch, Skinstitch Salve), più le note dei bonus alla CA «contro l'attacco che l'ha innescato».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { effectExtraNote } from '../data/errataSystem';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { createActiveEffect } from './effectInstances';
import { recalculateCharacter } from './characterRecalculator';
import { getClassIdByName } from '../data/classMetadata';
import { listOptionalRollModifiers } from './situationalEffects';
import { parseFeatChoices, getChoiceOptions, parseGrantedItems } from './featChoices';
import { applyFeatSelection } from './featSelection';
import { getCountedAncestrySlugs } from './originGrants';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { setSituationToggle } from './situationalToggles';
import { describeActiveEffect } from './effectDescribe';
import { getFeatPlanChoices } from './featPlanChoices';
import { ignoresImprovisedPenalty } from './improvisedPenalty';
import { planLabels } from '../audit/backgroundHeritageLib';

const fighter = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ...extra,
} as Character);

const withEffect = (name: string, rank?: number, choices?: Record<string, string>): Character => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effetto mancante: ${name}`);
    return fighter({ activeEffects: [createActiveEffect(def, `inst-${name}`, { ...(rank ? { rank } : {}), ...(choices ? { choices } : {}) })] });
};

describe('Forma Ancestrale: lo spirito è fra le eccezioni', () => {
    it('la regola dell\'effetto e la sua descrizione', () => {
        const def = getEffectByName('Ancestral Form')!;
        const rule = def.rules.find(r => r.key === 'Resistance') as { exceptions?: string[] };
        expect([...(rule.exceptions ?? [])].sort()).toEqual(['force', 'ghost-touch', 'spirit']);
        expect(def.description).toMatch(/force, spirit,? and damage from Strikes with the ghost touch/i);
    });

    it('sulla scheda: resistenza 10 a ogni danno tranne forza, spirito e Tocco Fantasma; il raddoppio resta com\'era', () => {
        const c = withEffect('Ancestral Form', 6);
        const entry = c.resistances.find(r => r.type === 'all-damage')!;
        expect(entry.value).toBe(10);
        expect([...(entry.exceptions ?? [])].sort()).toEqual(['force', 'ghost-touch', 'spirit']);
        expect(entry.doubleVs).toEqual(['non-magical', 'precision']);
    });
});

describe('Adozione di Stirpe di Elemental Existence', () => {
    const feat = () => getFeats().find(f => f.name === 'Elemental Existence')!;
    /** La Dedizione che Elemental Existence richiede: senza, il talento non ha effetto */
    const stonebound = () => ({ featId: 'stonebound-dedication', level: 2, source: 'class', slotType: 'class' }) as Character['feats'][number];

    it('il dato col refuso arriva con la stirpe oread già scelta', () => {
        expect(parseGrantedItems(feat()).map(g => g.preselectChoices)).toContainEqual({ ancestry: 'oread' });
    });

    it('scegliendo il talento, Adozione di Stirpe entra con oread e i talenti oread contano per la stirpe', () => {
        const f = feat();
        let ch = fighter({ feats: [stonebound()] });
        const choices: Record<string, string> = {};
        parseFeatChoices(f).forEach((c, i) => {
            const opts = getChoiceOptions(c, ch, choices) as Array<string | { value: string }>;
            if (opts.length) choices[`${f.id}_${c.flag}_${i}`] = String(typeof opts[0] === 'string' ? opts[0] : opts[0].value);
        });
        ch = applyFeatSelection(ch, { feat: f, source: 'class', slotType: 'class', level: 2, choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(f) }, 99) ?? ch;
        const adopted = ch.feats.find(x => x.grantedBy === f.id && /adopted-ancestry/.test(String(x.featId)) || x.choiceMap?.ancestry === 'oread');
        expect(adopted?.choiceMap).toEqual({ ancestry: 'oread' });
        expect(getCountedAncestrySlugs(recalculateCharacter(ch))).toContain('oread');
        // la casella del piano non è vuota: mostra oread (non fra le 54 opzioni: ha un nome suo)
        const box = getFeatPlanChoices(recalculateCharacter(ch), planLabels('it')).find(b => b.parentId === `feat-${ch.feats.indexOf(adopted!)}`);
        expect(box?.value).toBe('oread');
    });

    // Una scheda salvata prima della correzione: la voce concessa c'è, senza la scelta. Il valore si legge al momento dell'uso, nessuna migrazione.
    it('una scheda già salvata (Adozione di Stirpe concessa e senza scelta) conta oread', () => {
        const f = feat();
        const adoptedFeat = getFeats().find(x => x.name === 'Adopted Ancestry')!;
        const stored = fighter({
            feats: [
                { featId: f.rawId || f.id, level: 2, source: 'class', slotType: 'class' },
                { featId: adoptedFeat.rawId || adoptedFeat.id, level: 2, source: 'bonus', slotType: 'class', grantedBy: f.id },
                stonebound(),
            ] as Character['feats'],
        });
        expect(getCountedAncestrySlugs(stored)).toContain('oread');
        // la casella del piano della stessa scheda: il talento che concede ha già deciso, nessuna scelta fra le 54 stirpi (una scelta lì nasconderebbe oread)
        expect(getFeatPlanChoices(stored, planLabels('it')).filter(b => b.parentId === 'feat-1')).toEqual([]);
        // il talento preso dal giocatore, invece, la casella la chiede
        const adoptedOwn = fighter({ feats: [{ featId: adoptedFeat.rawId || adoptedFeat.id, level: 1, source: 'general', slotType: 'general' }] as Character['feats'] });
        expect(getFeatPlanChoices(adoptedOwn, planLabels('it')).filter(b => b.parentId === 'feat-0').length).toBeGreaterThan(0);
        // senza la talento che la concede, o con una scelta fatta dal giocatore, non cambia
        const own = fighter({ feats: [{ featId: adoptedFeat.rawId || adoptedFeat.id, level: 1, source: 'general', slotType: 'general', choices: ['dwarf'], choiceMap: { ancestry: 'dwarf' } }] as Character['feats'] });
        expect(getCountedAncestrySlugs(own)).toEqual(['dwarf']);
    });
});

describe('Torcia: un Colpo improvvisato', () => {
    // La Torcia è equipaggiamento, non un'arma del catalogo: il suo Colpo viene dalla regola Strike dell'oggetto
    const club = () => getWeapons().find(w => w.name === 'Club')!;

    it('la Torcia impugnata ha un Colpo 1d4 contundente, semplice, con -2 oggetto', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const c = fighter({
            equipment: [
                { id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } },
                { id: club().id, instanceId: 'club', name: club().name, bulk: 1, quantity: 1, wielded: { hands: 1 } },
            ] as Character['equipment'],
        });
        const lines = getEquippedStrikeItems(c, getWeapons()).map(item => ({ item, line: getStrikeLine(c, item, { language: 'en', t: (k: string) => k }) }));
        const byName = (name: string) => lines.find(l => l.item.weaponData.name === name);
        const t = byName('Torch');
        expect(t, 'la Torcia ha un Colpo').toBeDefined();
        expect(t!.item.weaponData).toMatchObject({ damage: '1d4', damageType: 'bludgeoning', category: 'simple', nameIt: 'Torcia' });
        // Randello: stessa categoria, stessa caratteristica; la Torcia è improvvisata, -2 oggetto
        expect(t!.line.baseAttackBonus).toBe(byName('Club')!.line.baseAttackBonus - 2);
    });

    it('una Torcia portata ma non in uso non ha un Colpo; con la Torcia in uso il Colpo senz\'armi non cambia', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const carried = fighter({ equipment: [{ id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1 }] as Character['equipment'] });
        expect(getEquippedStrikeItems(carried, getWeapons()).some(s => s.weaponData.name === 'Torch')).toBe(false);
        const inUse = fighter({ equipment: [{ id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } }] as Character['equipment'] });
        const fist = (c: Character) => getEquippedStrikeItems(c, getWeapons()).filter(s => s.weaponData.name !== 'Torch').map(s => getStrikeLine(c, s, { language: 'en', t: (k: string) => k }).baseAttackBonus);
        expect(fist(inUse)).toEqual(fist(fighter()));
    });

    // Le Fasciature dei Colpi Potenti (Handwraps of Mighty Blows) con le rune danno le loro rune ai Colpi SENZ'ARMI; la Torcia è un'arma semplice: non le prende
    it('con le Fasciature dei Colpi Potenti e le rune investite, il Colpo della Torcia non cambia e il Colpo senz\'armi sì', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const wraps = getGear().find(g => g.name === 'Handwraps of Mighty Blows')!;
        const torchEntry = { id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } };
        const without = fighter({ equipment: [torchEntry] as Character['equipment'] });
        const withWraps = fighter({ equipment: [torchEntry, { id: wraps.id, instanceId: 'wraps', name: wraps.name, bulk: 0.1, quantity: 1, worn: true, invested: true, runes: { potencyRune: 2, strikingRune: 'striking' } }] as Character['equipment'] });
        const line = (c: Character, name: string) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === name)!;
            const l = getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
            return { attack: l.baseAttackBonus, damage: l.damageText };
        };
        expect(line(withWraps, 'Torch')).toEqual(line(without, 'Torch'));
        expect(line(withWraps, 'Fist').attack).toBe(line(without, 'Fist').attack + 2);
    });

    it('Maelstrom Resurgente (Magus): le armi improvvisate non hanno il -2, quindi nemmeno la Torcia', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const club = getWeapons().find(w => w.name === 'Club')!;
        const magus = (study: string) => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Magus')!, level: 5, classSpecializationId: `study_${study}`,
            equipment: [
                { id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } },
                { id: club.id, instanceId: 'club', name: club.name, bulk: 1, quantity: 1, wielded: { hands: 1 } },
            ],
        } as unknown as Character);
        const gap = (c: Character) => {
            const bonus = (name: string) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === name)!, { language: 'en', t: (k: string) => k }).baseAttackBonus;
            return bonus('Club') - bonus('Torch');
        };
        expect(ignoresImprovisedPenalty(magus('resurgent-maelstrom'))).toBe(true);
        expect(ignoresImprovisedPenalty(magus('inexorable-iron'))).toBe(false);
        expect(gap(magus('inexorable-iron'))).toBe(2);
        expect(gap(magus('resurgent-maelstrom'))).toBe(0);
    });

    // Dedizione dell'Improvvisatore di Armi (Player Core 2: «You don't take the normal -2 penalty to attack rolls with improvised weapons»): nei dati un AdjustModifier
    // su `strike-attack-roll` con slug `improvised` e `suppress`. Si legge la regola, non il nome del talento
    it('Dedizione dell\'Improvvisatore di Armi: la Torcia non ha il -2 (si legge la regola che sopprime lo slug improvised)', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const dedication = getFeats().find(f => f.name === 'Weapon Improviser Dedication')!;
        const rule = (dedication.rules as Array<Record<string, unknown>>).find(r => r.key === 'AdjustModifier');
        expect(rule).toMatchObject({ slug: 'improvised', suppress: true });
        const equipment = [
            { id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } },
            { id: getWeapons().find(w => w.name === 'Club')!.id, instanceId: 'club', name: 'Club', bulk: 1, quantity: 1, wielded: { hands: 1 } },
        ] as Character['equipment'];
        const gap = (c: Character) => {
            const bonus = (name: string) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === name)!, { language: 'en', t: (k: string) => k }).baseAttackBonus;
            return bonus('Club') - bonus('Torch');
        };
        const plain = fighter({ equipment });
        const improviser = fighter({ equipment, feats: [{ featId: dedication.rawId || dedication.id, level: 2, source: 'class', slotType: 'class' }] as Character['feats'] });
        expect(gap(plain)).toBe(2);
        expect(gap(improviser)).toBe(0);
        expect(ignoresImprovisedPenalty(improviser)).toBe(true);
        expect(ignoresImprovisedPenalty(plain)).toBe(false);
        // un talento sopra il livello del personaggio non conta (builder-mode): la scheda lo tiene, il -2 torna
        expect(gap(fighter({ level: 1, equipment, feats: improviser.feats }))).toBe(2);
    });

    // L'interruttore «accesa» è dell'oggetto stesso: come per ogni arma con un interruttore proprio, l'+1 fuoco sta nel danno del Colpo (non una spunta da confermare)
    it('accesa il Colpo fa anche +1 fuoco, spenta no; accendere non cambia il tiro per colpire', () => {
        const torch = getGear().find(g => g.name === 'Torch')!;
        const base = fighter({ equipment: [{ id: torch.id, instanceId: 'torch', name: torch.name, bulk: 0.1, quantity: 1, worn: true, wielded: { hands: 1 } }] as Character['equipment'] });
        const line = (c: Character) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === 'Torch')!;
            return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
        };
        const lit = recalculateCharacter(setSituationToggle(base, 'lit-torch', true));
        expect(line(base).damageText).not.toMatch(/fire/);
        expect(line(lit).damageText).toMatch(/\+1 fire/);
        expect(line(lit).baseAttackBonus).toBe(line(base).baseAttackBonus);
        const item = getEquippedStrikeItems(lit, getWeapons()).find(s => s.weaponData.name === 'Torch')!;
        expect(getWeaponOptionalModifiers(lit, item.weaponData, undefined, undefined, 'torch').filter(m => m.source === 'Torch')).toEqual([]);
    });
});

/** [effetto, spunte attese]: il numero, il tipo e i tiri sono quelli che l'effetto aveva come bonus della scheda */
const ONE_ROLL: Array<[string, Array<[number, string, string[]]>]> = [
    ['Physical Boost', [[2, 'status', ['fortitude', 'reflex', 'skill-acrobatics', 'skill-athletics']]]],
    ['Battlefield Persistence', [[2, 'status', ['all-saves']]]],
    ['Orchestral Brooch', [[1, 'status', ['skill-performance']]]],
    ['Skinstitch Salve', [[2, 'item', ['skill-medicine']]]],
];

describe('un tiro solo anche per Physical Boost, Battlefield Persistence, Orchestral Brooch, Skinstitch Salve', () => {
    it.each(ONE_ROLL)('%s: nessun buff, una spunta che spegne l\'effetto', (name, expected) => {
        const c = withEffect(name);
        expect((c.buffs ?? []).filter(b => b.source?.startsWith('effect:'))).toEqual([]);
        const ticks = listOptionalRollModifiers(c).filter(m => m.source === name && m.endsEffect);
        expect(ticks.map(m => [m.bonus, m.bonusType, [...m.selectors].sort()])).toEqual(expected.map(([b, t, s]) => [b, t, [...s].sort()]));
        for (const m of ticks) expect(m).toMatchObject({ endsEffect: `inst-${name}`, fromEffect: `inst-${name}` });
    });

    it('la regola dei gradi di Orchestral Brooch e Skinstitch Salve resta applicata dal tiro, come prima', () => {
        for (const name of ['Orchestral Brooch', 'Skinstitch Salve']) {
            const def = getEffectByName(name)!;
            expect(def.rules.some(r => r.key === 'AdjustDegreeOfSuccess'), name).toBe(true);
        }
    });

    it('i nomi italiani delle spunte sono quelli dell\'effetto', () => {
        for (const [name] of ONE_ROLL) {
            const tick = listOptionalRollModifiers(withEffect(name)).find(m => m.source === name)!;
            expect(tick.sourceIt ?? tick.source, name).toBe(effectNameIt(getEffectByName(name)!) ?? name);
        }
    });

    it('le righe dell\'effetto dicono che si spegne dopo quel tiro', () => {
        for (const [name] of ONE_ROLL) {
            const c = withEffect(name);
            const lines = describeActiveEffect(c, c.activeEffects![0], k => k, 'en');
            expect(lines.some(l => l.includes('effects.rollTwiceOneRoll')), name).toBe(true);
        }
    });
});

describe('bonus alla CA «contro l\'attacco che l\'ha innescato»: la nota dice di spegnerli', () => {
    const NOTES = ['Cutting Eye', "Guardian's Deflection", 'Repel Metal', 'Defense of Liberty'];
    it.each(NOTES)('%s ha la nota, in inglese nella descrizione e in italiano nelle righe', name => {
        const note = effectExtraNote(name);
        expect(note?.key, name).toBeTruthy();
        expect(en[note!.key as keyof typeof en], `${name} en`).toBeTruthy();
        expect((itDict as Record<string, string>)[note!.key], `${name} it`).toBeTruthy();
        expect(getEffectByName(name)!.description).toContain(note!.text);
    });
});
