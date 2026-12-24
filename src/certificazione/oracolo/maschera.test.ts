// Maschera dei talenti non modellati: copre ciò che le regole grezze o il testo toccano davvero, non di più né di meno.
// Correttivo 1 della #819 (revisione: M1, B1, B2).
import { describe, expect, it } from 'vitest';
import { copre, mascheraTalento, predicatoARiposo } from './maschera';

const maschera = (slug: string, scelte?: Record<string, string>) => mascheraTalento(slug, scelte).schemi;
const coperte = (slug: string, chiavi: string[], scelte?: Record<string, string>) =>
    chiavi.filter(k => copre(maschera(slug, scelte), k));

describe('verifica 1 della #819: falsi uguali e maschere troppo larghe', () => {
    it('N1: un modificatore di abilità non spegne gli addestramenti scritti solo nel testo', () => {
        // Kitharodian Actor: «trained in Society and in Theater Lore», regola solo un FlatModifier a interruttore
        expect(coperte('kitharodian-actor-dedication', ['training:society', 'skill:society', 'training:theater-lore'])).toEqual([
            'training:society', 'skill:society', 'training:theater-lore']);
        // Blackjacket: «trained in Intimidation», il FlatModifier su intimidation non cambia il grado
        expect(coperte('blackjacket-dedication', ['training:intimidation', 'skill:intimidation'])).toEqual(['training:intimidation', 'skill:intimidation']);
    });
    it('N2: Animist Dedication, le abilità dell’apparizione sintonizzata sono tutte possibili', () => {
        expect(coperte('animist-dedication', ['training:arcana', 'skill:stealth', 'training:nature'])).toEqual(['training:arcana', 'skill:stealth', 'training:nature']);
    });
    it('R5: Nimble Crawl nomina Acrobazia come soglia, non la addestra', () => {
        expect(coperte('nimble-crawl', ['training:acrobatics', 'skill:acrobatics', 'speed'])).toEqual([]);
    });
    it('C1: i tratti nudi del pugno sono veri sui Colpi, falsi altrove', () => {
        expect(predicatoARiposo(['unarmed'], [], true)).toBe(true);
        expect(predicatoARiposo(['melee', 'agile'], [], true)).toBe(true);
        expect(predicatoARiposo(['unarmed'], [], false)).toBe(false);
        expect(predicatoARiposo(['ranged'], [], true)).toBe(false);
    });
    it('C2: Bardic Lore non maschera le altre Sapienze', () => {
        expect(coperte('bardic-lore', ['skill:bardic-lore', 'skill:undead-lore', 'training:undead-lore'])).toEqual(['skill:bardic-lore']);
    });
    it('R22: Commander Dedication fuori dalla classe Commander, con le due tattiche scelte, lascia PF e CA', () => {
        const tattiche = { firstTactic: 'Compendium.pf2e.actionspf2e.Item.Kp325Qf0qpF6RCDE', secondTactic: 'Compendium.pf2e.actionspf2e.Item.c5jVVnNYlP5HB6Ob' };
        const ladro = mascheraTalento('commander-dedication', tattiche, 'rogue');
        expect(ladro.ignote).toEqual([]);
        expect(['maxHP', 'ac', 'fortitude', 'attack:fist-0'].filter(k => copre(ladro.schemi, k))).toEqual([]);
        // Senza la classe del PG il predicato class:commander non si sa: la terza tattica non risolta maschera tutto.
        expect(mascheraTalento('commander-dedication', tattiche).schemi).toContain('*');
        // Una tattica non scelta resta non risolta anche fuori dal Commander
        expect(mascheraTalento('commander-dedication', { firstTactic: tattiche.firstTactic }, 'rogue').schemi).toContain('*');
    });
});

describe('M1: le abilità mascherate sono solo quelle toccate', () => {
    it('Assurance non cambia né modificatori né gradi: nessuna abilità mascherata (anche Codex R8)', () => {
        // ChoiceSet senza effetti, SubstituteRoll e AdjustModifier su substitute:assurance (situazionale)
        expect(coperte('assurance', ['skill:arcana', 'training:stealth', 'skill:undead-lore'])).toEqual([]);
        expect(coperte('assurance', ['skill:arcana', 'training:arcana', 'skill:stealth'], { assurance: 'arcana' })).toEqual([]);
    });
    it('Viking Shieldbearer: competenza in un’arma, nessuna abilità (Codex R9)', () => {
        expect(coperte('viking-shieldbearer', ['skill:stealth', 'training:stealth', 'attack:fist-0'])).toEqual([]);
    });
    it('Alchemist Dedication: CraftingAbility non tocca PF, CA, TS (Codex R7)', () => {
        const { schemi, trovato, ignote } = mascheraTalento('alchemist-dedication');
        expect(trovato).toBe(true);
        expect(ignote).toEqual([]);
        expect(['maxHP', 'ac', 'fortitude', 'attack:fist-0'].filter(k => copre(schemi, k))).toEqual([]);
        expect(copre(schemi, 'skill:crafting')).toBe(true);
    });
    it('Pet: la Velocità è dell’animale, non del PG (Codex R10)', () => {
        expect(maschera('pet')).toEqual([]);
    });
    it('una regola che la maschera non sa leggere è nominata in `ignote`', () => {
        expect(mascheraTalento('talento-che-non-esiste')).toEqual({ schemi: ['*'], trovato: false, ignote: [] });
    });
    it('Bardic Lore maschera Bardic Lore, non le altre abilità', () => {
        expect(coperte('bardic-lore', ['skill:bardic-lore', 'training:bardic-lore', 'skill:arcana', 'skill:stealth', 'training:diplomacy']))
            .toEqual(['skill:bardic-lore', 'training:bardic-lore']);
    });
    it('Skill Training con la scelta salvata maschera solo quell’abilità; senza scelta tutte', () => {
        // scelte per flag, come le passa l'adattatore (`skill` del ChoiceSet di Skill Training)
        expect(coperte('skill-training', ['skill:arcana', 'training:arcana', 'skill:stealth'], { skill: 'arcana' }))
            .toEqual(['skill:arcana', 'training:arcana']);
        expect(coperte('skill-training', ['skill:arcana', 'skill:stealth'])).toEqual(['skill:arcana', 'skill:stealth']);
    });
    it('le dedizioni con l’abilità sostitutiva solo nel testo mascherano tutte le abilità (corsa 7: rogue-10, 14, 16)', () => {
        // «for each of these skills in which you were already trained, you instead become trained in a skill of your choice»:
        // le regole addestrano solo le abilità fisse, la sostitutiva non ha ChoiceSet.
        for (const t of ['bard-dedication', 'druid-dedication', 'magus-dedication']) {
            expect(coperte(t, ['skill:diplomacy', 'training:acrobatics']), t).toEqual(['skill:diplomacy', 'training:acrobatics']);
        }
    });
    it('Additional Lore maschera le sole Sapienze', () => {
        expect(coperte('additional-lore', ['skill:undead-lore', 'training:sailing-lore', 'skill:arcana', 'training:stealth']))
            .toEqual(['skill:undead-lore', 'training:sailing-lore']);
    });
    it('uno schema con * in mezzo: skill:*-lore', () => {
        expect(copre(['skill:*-lore'], 'skill:undead-lore')).toBe(true);
        expect(copre(['skill:*-lore'], 'skill:arcana')).toBe(false);
    });
});

describe('B1: il «will» verbo o il Will del bersaglio non mascherano i TS', () => {
    for (const t of ['fascinating-performance', 'group-coercion', 'tame-animal', 'battle-prayer']) {
        it(t, () => expect(coperte(t, ['fortitude', 'reflex', 'will', 'proficiency:will'])).toEqual([]));
    }
    it('un talento che cambia davvero un TS resta mascherato', () => {
        // Canny Acumen: il percorso della scelta salvata (o, senza scelta, tutto)
        expect(coperte('canny-acumen', ['will', 'fortitude', 'perception'], { cannyAcumen: 'system.saves.will.rank' })).toEqual(['will']);
        expect(coperte('canny-acumen', ['will', 'perception'])).toEqual(['will', 'perception']);
    });
    it('armi e armature nel testo non coprono le competenze dei TS', () => {
        expect(coperte('weapon-proficiency', ['attack:fist-0', 'proficiency:martial', 'proficiency:will'])).toEqual(['attack:fist-0', 'proficiency:martial']);
    });
});

describe('B2: una regola saltata non lascia giudicata una misura che tocca a riposo', () => {
    const interruttore = { key: 'RollOption', option: 'nimble-dodge', toggleable: true };
    it('predicato di stato del PG (vero a riposo) contro predicato situazionale', () => {
        expect(predicatoARiposo(['proficiency:untrained'], [])).toBe(true);
        expect(predicatoARiposo([{ gte: ['skill:acrobatics:rank', 1] }, 'class:bard'], [])).toBe(true);
        expect(predicatoARiposo(['action:perform', { gte: ['skill:acrobatics:rank', 1] }], [])).toBe(false);
        expect(predicatoARiposo(['nimble-dodge'], [interruttore])).toBe(false);
        expect(predicatoARiposo(['sempre'], [{ key: 'RollOption', option: 'sempre' }])).toBe(true);
        expect(predicatoARiposo([{ not: 'target:condition:off-guard' }, 'item:tag:sneak-attack'], [], true)).toBe(false);
        expect(predicatoARiposo([{ or: ['curse', 'origin:trait:hag'] }], [])).toBe(false);
        // un prefisso sconosciuto non si salta: maschera
        expect(predicatoARiposo(['inventato:qualcosa'], [])).toBe(true);
        // `item:` è il pugno solo sui Colpi
        expect(predicatoARiposo(['item:trait:agile'], [], true)).toBe(true);
        expect(predicatoARiposo(['item:trait:thrown'], [], true)).toBe(false);
        expect(predicatoARiposo(['item:trait:divine'], [])).toBe(false);
    });
    it('Spirit Warrior: l’alterazione del pugno maschera i Colpi', () => {
        expect(copre(maschera('spirit-warrior-dedication'), 'faces:fist-0')).toBe(true);
    });
    it('un ItemAlteration su un talento o una condizione non tocca i Colpi', () => {
        expect(coperte('poison-weapon', ['attack:fist-0', 'faces:fist-0'])).toEqual([]);
        expect(coperte('stifle-flames', ['attack:fist-0', 'ac'])).toEqual([]);
    });
    it('Armored Stealth (stealth-check) maschera Furtività: il selettore -check è un’abilità', () => {
        // predicato «not armor:trait:noisy»: senza armatura è vero a riposo
        expect(coperte('armored-stealth', ['skill:stealth', 'skill:arcana'])).toEqual(['skill:stealth']);
    });
});
