/**
 * Fixture QA del lotto «innati, terzo giro» (docs/report/fix-innati-3.md).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import { migrateCharacter } from '../../types';
import { recalculateCharacter } from '../characterRecalculator';
import { isMythicCharacter } from '../mythic';
import { qaSpellId, type QaSpec } from './qaFixtureBuilder';
import { getSpellById } from '../../data/pf2e-loader';
import { getInnateEntryStats } from '../innateSpellStats';
import { getBattleFormChoices, getBattleFormFamilyOptions, innateFormConditions } from '../battleFormTab';
import { computeBattleFormView } from '../battleFormView';

/** Righe innate come «incantesimo | usi | condizione», in ordine alfabetico */
const rows = (c: Character) => (c.spellcasting?.innateSpells ?? [])
    .map(r => `${getSpellById(r.spellId)?.name} | ${r.uses}/${r.maxUses} | ${r.conditionKey?.replace('spells.innate.condition.', '') ?? ''}`)
    .sort();

export const QA_SPECS_INNATI3: QaSpec[] = [
    {
        file: 'I3a-guerriero-runelord-mitico-L18', no: 914, name: 'Runelord Mitico QA L18', cls: 'Fighter', level: 18,
        note: 'Avenging Runelord Dedication + Expanded + Advanced (peccato Invidia): innati con competenza mitica, contatore «Punti Mitici»',
        feats: [
            { feat: 'Avenging Runelord Dedication', level: 12, choiceMap: { sin: 'envy', spell: qaSpellId('Enfeeble') } },
            { feat: 'Expanded Runelord Magic', level: 14, choiceMap: { spell: qaSpellId('Duplicate Foe') } },
            { feat: 'Advanced Runelord Magic', level: 18, choiceMap: { spell: qaSpellId('Foresight') } },
        ],
        effective: ['Avenging Runelord Dedication', 'Expanded Runelord Magic', 'Advanced Runelord Magic'],
        check: c => {
            const innate = c.spellcasting?.innateSpells ?? [];
            expect(innate.map(r => [getSpellById(r.spellId)?.name, r.heightenedRank, !!r.mythicProficiency]).sort()).toEqual([
                ['Duplicate Foe', 9, true], ['Enfeeble', 9, true], ['Foresight', 9, true],
            ]);
            const stats = getInnateEntryStats(c, innate[0]);
            expect([stats.keyMod, stats.spellAttack, stats.spellDC]).toEqual([0, 28, 38]);
            expect(isMythicCharacter(c)).toBe(true);
        },
    },
    {
        file: 'I3b-guerriero-innati-condizioni-L20', no: 915, name: 'Innati Condizioni QA L20', cls: 'Fighter', level: 20, ancestry: 'Kholo',
        note: 'Accursed Magic (spunta), Desperate Wish (effetto), Fade Presence, Ancestor’s Rage (solo canide), Phoenix’s Flight (famiglio), oggetto personalizzato con un incantesimo «una volta all’ora»',
        feats: [
            { feat: 'Accursed Magic', customSlot: true, level: 8 },
            { feat: 'Fade Presence', customSlot: true, level: 6 },
            { feat: 'Desperate Wish', customSlot: true, level: 12 },
            { feat: 'Phoenix\'s Flight', customSlot: true, level: 16 },
            { feat: 'Ancestor\'s Rage', slot: 'ancestry', level: 17 },
        ],
        effective: ['Accursed Magic', 'Fade Presence', 'Desperate Wish', 'Phoenix\'s Flight', 'Ancestor\'s Rage'],
        items: [{ name: 'Amuleto dell’ora', kind: 'custom', equip: true, grants: [{ spell: 'Heal', rank: 3, frequency: 'once-per-hour', tradition: 'divine' }] }],
        check: c => {
            expect(rows(c)).toEqual([
                'Animal Form | 1/1 | formCanine', 'Breath of Life | 1/1 | sentinelForm', 'Claim Curse | 1/1 | curseMaelstrom', 'Heal | 1/1 | ',
                'Inevitable Disaster | 1/1 | curseMaelstrom', 'Invisibility | 1/1 | selfOnly', 'Monstrosity Form | 1/1 | phoenix', 'Seal Fate | 1/1 | curseMaelstrom', 'Silence | 1/1 | selfOnly',
            ]);
            const families = getBattleFormFamilyOptions(c).families;
            expect(families.map(f => [f.family, f.forms.map(d => d.variant).join()]).sort()).toEqual([['Animal Form', 'Canine'], ['Monstrosity Form', '']]);
            const monstrosity = families.find(f => f.family === 'Monstrosity Form')!.forms[0];
            expect([...new Set(getBattleFormChoices(c, monstrosity, 'spell', 8).find(x => x.flag === 'monstrosity-form')!.options.map(o => o.key))]).toEqual(['phoenix']);
            expect(innateFormConditions(c, 'Monstrosity Form')).toEqual(['spells.innate.condition.phoenix']);
            // La spunta dello stato sulla riga sopravvive alla ricarica
            const ticked = JSON.parse(JSON.stringify({ ...c, activeToggles: ['innate-state:curse-maelstrom'] }));
            expect(recalculateCharacter(migrateCharacter(ticked)).activeToggles).toContain('innate-state:curse-maelstrom');
        },
    },
    {
        file: 'I3d-guerriero-madre-diletta-L17', no: 917, name: 'Madre Diletta QA L17', cls: 'Fighter', level: 17, ancestry: 'Nagaji',
        note: 'Form of the Beloved Mother: Forma di Animale (solo serpente) e Serpeggiare di 5° con la sua condizione',
        feats: [{ feat: 'Form of the Beloved Mother', slot: 'ancestry', level: 17 }],
        effective: ['Form of the Beloved Mother'],
        check: c => {
            expect(rows(c)).toEqual(['Animal Form | 1/1 | formSnake', 'Slither | 1/1 | withAnimalForm']);
            expect((c.spellcasting?.innateSpells ?? []).find(r => getSpellById(r.spellId)?.name === 'Slither')!.heightenedRank).toBe(5);
        },
    },
    {
        file: 'I3c-guerriero-drago-delle-nuvole-L16', no: 916, name: 'Drago delle Nuvole QA L16', cls: 'Fighter', level: 16,
        note: 'Solo Shape of the Cloud Dragon: linguetta «Forma» con attacchi e soffio del talento',
        feats: [{ feat: 'Shape of the Cloud Dragon', customSlot: true, level: 14 }],
        effective: ['Shape of the Cloud Dragon'],
        check: c => {
            const def = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Dragon Form')!.forms[0];
            const v = computeBattleFormView(c, { formId: def.id, rank: 8, source: 'spell', choices: { dragonForm: 'cloud' } })!;
            expect(v.strikes.map(s => `${s.slug} +${s.attack} ${s.damage.formula} ${s.damage.damageType} | ${s.extras.map(e => `${e.formula} ${e.damageType}`).join(', ')}`)).toEqual([
                'claw +28 3d10+12 slashing | ', 'jaws +28 2d10+12 piercing | 1d12 electricity', 'tail +28 3d10+12 bludgeoning | ', 'horn +28 3d8+12 piercing | ',
            ]);
            expect(v.featBreath).toEqual({ feet: 30, formula: '6d12+4d6', damageType: 'electricity', dc: 30 });
        },
    },
];
