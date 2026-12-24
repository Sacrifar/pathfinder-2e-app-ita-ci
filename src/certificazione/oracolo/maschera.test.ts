// Maschera dei talenti non modellati: copre ciò che le regole grezze o il testo toccano davvero, non di più né di meno.
// Correttivo 1 della #819 (revisione: M1, B1, B2).
import { describe, expect, it } from 'vitest';
import { calcola, PUGNO } from './calcola';
import type { Grezzo } from './datiGrezzi';
import { copre, mascheraGrezzo, mascheraTalento, predicatoARiposo } from './maschera';
import { armaDaiDati } from './oggetti';
import type { Scelte, TalentoScelto } from './tipi';

/** Talento che nei dati non c'è, per le forme che le regole generali devono reggere comunque */
const sintetico = (testo: string, rules: Array<Record<string, unknown>> = []): Grezzo =>
    ({ _id: 'sintetico0000000', name: 'Sintetico', type: 'feat', system: { description: { value: testo }, rules } });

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
        // Una tattica non scelta (o la terza, senza la classe del PG) può essere una qualunque dell'elenco: la maschera è la somma, e
        // nessuna tattica cambia PF, CA o TS a riposo. Prima copriva tutto.
        for (const m of [mascheraTalento('commander-dedication', tattiche), mascheraTalento('commander-dedication', { firstTactic: tattiche.firstTactic }, 'rogue')]) {
            expect(m.ignote).toEqual([]);
            expect(['maxHP', 'ac', 'fortitude'].filter(k => copre(m.schemi, k))).toEqual([]);
        }
        // Una tattica fuori dall'elenco non si indovina
        expect(mascheraTalento('commander-dedication', { firstTactic: 'inventata' }, 'rogue').schemi).toContain('*');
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
        expect(mascheraTalento('talento-che-non-esiste')).toEqual({ schemi: ['*'], trovato: false, ignote: [], concesse: ['*'] });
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

// ---------------------------------------------------------------------------------------------------------------------
// Dedizioni che lasciavano il PG senza giudizio (docs/report/maschera-oracolo.md)

/** Un Ladro (o un Bardo) con i talenti dati, il pugno, un'arma semplice, una da guerra e una avanzata */
const pg = (talenti: TalentoScelto[], classe: Scelte['classe'] = 'rogue'): Scelte => ({
    classe, sottoclasse: classe === 'rogue' ? 'Thief' : 'Maestro', livello: 20,
    aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: classe === 'rogue' ? 'dex' : 'cha', liberi: ['dex', 'con', 'wis', 'str'], livelli: {} },
    abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: {}, abilitaSottoclasse: [], talenti,
    colpi: { fist: PUGNO, semplice: armaDaiDati('dagger'), guerra: armaDaiDati('longsword'), avanzata: armaDaiDati('falcata') },
});
const tipi = (s: Scelte, livello: number, chiavi: readonly string[]) => {
    const { esiti } = calcola(s, livello);
    return chiavi.filter(k => esiti[k]?.tipo === 'giudicata');
};
const COLPI = ['fist', 'semplice', 'guerra', 'avanzata'].flatMap(x => ['attack:' + x, 'damage:' + x, 'dice:' + x, 'faces:' + x, `map:${x}:1`]);
const DI_BASE = ['maxHP', 'ac', 'fortitude', 'reflex', 'will', 'perception', 'initiative', 'speed', 'sneakAttack',
    ...['fortitude', 'reflex', 'will', 'perception', 'unarmored', 'light', 'medium', 'heavy', 'unarmed', 'simple', 'martial', 'advanced'].map(x => 'proficiency:' + x),
    ...COLPI];

describe('le Dedizioni da incantatore lasciano giudicate le misure che non toccano', () => {
    // PC p. 217 righe 16859-16880 (Chierico), PC p. 225 righe 17245-17252 (Strega), PC2 p. 181 righe 11135-11137 (Stregone), Impossible Magic righe
    // 5980-5992 (Magus) e 6213-6243 (Evocatore): danno abilità, trucchetti e addestramento negli incantesimi, nient'altro sul PG.
    const casi: Record<string, Record<string, string>> = {
        'cleric-dedication': {}, 'sorcerer-dedication': { bloodline: 'aberrant' }, 'summoner-dedication': { eidolonType: 'dragon' },
        'witch-dedication': { patron: 'baba-yaga' }, 'magus-dedication': {},
    };
    for (const [slug, scelte] of Object.entries(casi)) {
        it(slug, () => {
            const s = pg([{ slug, livello: 1, scelte }]);
            for (const l of [1, 5, 13, 20]) {
                expect(tipi(s, l, DI_BASE), 'L' + l).toEqual(DI_BASE);
                // Restano coperte: l'abilità sostitutiva è a scelta e sta solo nel testo, la magia e la CD non sono modellate
                expect(tipi(s, l, ['skill:arcana', 'training:athletics', 'skill:stealth', 'classDC', 'proficiency:classDC']), 'L' + l).toEqual([]);
            }
            const { schemi, ignote } = mascheraTalento(slug, scelte, 'rogue');
            expect(ignote).toEqual([]);
            for (const k of ['spellAttack', 'spellDC', 'proficiency:spellDC', 'cantrips', 'repertoire:1']) expect(copre(schemi, k), k).toBe(true);
        });
    }
});

describe('scelta di una concessione', () => {
    it('la scelta si risolve fra gli oggetti con l’etichetta del filtro, anche con il nome breve', () => {
        for (const bloodline of ['aberrant', 'bloodline-aberrant', 'Bloodline: Aberrant', '3qqvnC2U8W26yae7']) {
            const { schemi, ignote } = mascheraTalento('sorcerer-dedication', { bloodline });
            expect(ignote, bloodline).toEqual([]);
            expect(schemi, bloodline).toEqual(expect.arrayContaining(['training:intimidation', 'training:occultism']));
            expect(schemi, bloodline).not.toContain('speed');
        }
    });
    it('senza la scelta valgono tutte: la maschera è la somma', () => {
        const { schemi, ignote } = mascheraTalento('sorcerer-dedication');
        expect(ignote).toEqual([]);
        expect(schemi).toEqual(expect.arrayContaining(['training:intimidation', 'training:stealth', 'training:society', 'training:performance']));
    });
    it('una scelta che non è fra quelle possibili non si indovina: maschera tutto', () => {
        const { schemi, ignote } = mascheraTalento('sorcerer-dedication', { bloodline: 'inventata' });
        expect(schemi).toContain('*');
        expect(ignote).toHaveLength(1);
    });
    it('il filtro si legge con le sue alternative e le sue esclusioni', () => {
        // Commander Dedication → Tactics: tattiche di movimento o d'attacco (`or` di etichette), scelta non salvata
        const c = mascheraTalento('commander-dedication', {}, 'bard');
        expect([c.ignote, c.schemi.includes('*')]).toEqual([[], false]);
        expect(['training:warfare-lore', 'classDC', 'ac', 'attack:x', 'maxHP'].filter(k => copre(c.schemi, k))).toEqual(['training:warfare-lore', 'classDC']);
        // Gunslinger Dedication: le Vie senza gli archetipi di classe. Way of the Spellshot, esclusa dal filtro, copriva tutto
        const p = mascheraTalento('gunslinger-dedication', {}, 'bard');
        expect([p.ignote, p.schemi.includes('*')]).toEqual([[], false]);
        expect(mascheraTalento('gunslinger-dedication', { way: 'way-of-the-spellshot' }, 'bard').schemi).toContain('*');
        // «You become trained in your way's associated skill»; le armi da fuoco e le balestre da guerra contano come semplici
        expect(['training:thievery', 'attack:x', 'maxHP', 'ac', 'will'].filter(k => copre(p.schemi, k))).toEqual(['training:thievery', 'attack:x']);
    });
    it('due elenchi con lo stesso flag contano tutti e due', () => {
        const elenco = (...filter: string[]) => ({ key: 'ChoiceSet', flag: 'via', choices: { filter } });
        const concede = { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.via}' };
        const linee = 'item:tag:sorcerer-bloodline', vie = 'item:tag:gunslinger-way';
        const maschera = (regole: Array<Record<string, unknown>>, via?: string) => mascheraGrezzo(sintetico('', regole), via ? { via } : {}, 'bard');
        for (const regole of [[elenco(linee), elenco(vie), concede], [elenco(vie), elenco(linee), concede]]) {
            // Intrattenere lo danno solo le linee di sangue, Atletica solo le Vie
            expect(['training:performance', 'training:athletics'].filter(k => copre(maschera(regole).schemi, k))).toEqual(['training:performance', 'training:athletics']);
            // La scelta salvata si trova in qualunque dei due
            expect(maschera(regole, 'aberrant').ignote).toEqual([]);
            expect(maschera(regole, 'way-of-the-pistolero').ignote).toEqual([]);
        }
        // Se uno dei due elenchi non è chiuso non si sa che cosa può arrivare
        expect(maschera([elenco(linee), elenco('item:level:1'), concede]).schemi).toContain('*');
        expect(maschera([elenco(linee), { key: 'ChoiceSet', flag: 'via', choices: { itemType: 'deity', filter: [] } }, concede]).schemi).toContain('*');
    });
    it('un filtro senza etichette non è un elenco chiuso: Multitalented senza scelta maschera tutto', () => {
        expect(mascheraTalento('multitalented').schemi).toContain('*');
    });
    it('una divinità dà anche l’arma prediletta, salvo che il talento lo escluda', () => {
        // Mortal Herald sceglie la divinità senza la frase «You don't gain any other abilities from your choice of deity»
        expect(coperte('mortal-herald-dedication', ['skill:nature', 'attack:x', 'proficiency:martial', 'ac'])).toEqual(['skill:nature', 'attack:x', 'proficiency:martial']);
        expect(coperte('cleric-dedication', ['skill:nature', 'attack:x', 'proficiency:martial', 'ac'])).toEqual(['skill:nature']);
    });
});

describe('un talento concesso che il PG ha già come voce propria', () => {
    const multitalented = { slug: 'multitalented', livello: 9, scelte: { multitalented: 'druid-dedication' } };
    it('maschera con le sue scelte, non una seconda volta senza', () => {
        // L'ordine è salvato sulla voce della Dedizione: da Multitalented non si vede
        const s = pg([multitalented, { slug: 'druid-dedication', livello: 9, scelte: { druidicOrder: 'inventato' } }]);
        const c = calcola(s, 9);
        expect(c.maschere.multitalented).not.toContain('*');
        expect(c.maschere['druid-dedication']).toContain('*');
    });
    it('se la voce propria manca, o arriva più tardi, la maschera segue la concessione', () => {
        expect(calcola(pg([multitalented]), 9).maschere.multitalented).toEqual(expect.arrayContaining(['training:nature', 'cantrips']));
        const tardi = pg([multitalented, { slug: 'druid-dedication', livello: 12 }]);
        expect(calcola(tardi, 9).maschere.multitalented).toEqual(expect.arrayContaining(['training:nature', 'cantrips']));
    });
    it('una seconda copia con un’altra scelta non sparisce dietro la prima', () => {
        // Shiny Button Eyes dà un Canny Acumen sulla Percezione; quello preso dal PG è sui TS sulla Tempra, ed è modellato: non ha maschera
        const occhi = { slug: 'shiny-button-eyes', livello: 1 };
        const c = calcola(pg([{ slug: 'canny-acumen', livello: 1, scelte: { cannyAcumen: 'system.saves.fortitude.rank' } }, occhi]), 5);
        expect(copre(c.maschere['shiny-button-eyes'], 'perception')).toBe(true);
        // Skill Training si prende più volte: la copia del PG copre la sua abilità, quella concessa può essere su un'altra
        const dono = sintetico('', [{ key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Skill Training' }]);
        const stato = (talenti: string[]) => ({ livello: 5, gradi: {}, talenti });
        expect(copre(mascheraGrezzo(dono, {}, 'rogue', undefined, stato(['skill-training'])).schemi, 'training:arcana')).toBe(true);
    });
    it('un talento modellato senza scelte è lo stesso, comunque arrivi', () => {
        const dono = sintetico('', [{ key: 'GrantItem', uuid: 'Compendium.pf2e.feats-srd.Item.Toughness' }]);
        const stato = (talenti: string[]) => ({ livello: 5, gradi: {}, talenti, modellati: ['toughness'] });
        expect(copre(mascheraGrezzo(dono, {}, 'rogue', undefined, stato(['toughness'])).schemi, 'maxHP')).toBe(false);
        expect(copre(mascheraGrezzo(dono, {}, 'rogue', undefined, stato([])).schemi, 'maxHP')).toBe(true);
    });
});

describe('soggetto diverso dal PG', () => {
    it('i gradi dell’eidolon non sono del PG, le abilità che ne riceve sì', () => {
        // «Your eidolon is trained in unarmed attacks and unarmored defense, and shares your proficiency rank for Perception, saving throws…»
        expect(coperte('summoner-dedication', ['proficiency:unarmed', 'proficiency:unarmored', 'perception', 'attack:x'], { eidolonType: 'dragon' })).toEqual([]);
        // «You become trained in your eidolon's listed skills»
        expect(coperte('summoner-dedication', ['training:arcana', 'training:athletics'], { eidolonType: 'dragon' })).toEqual(['training:arcana', 'training:athletics']);
    });
    it('in una frase con due soggetti conta la parte sul PG', () => {
        const misure = ['proficiency:martial', 'proficiency:fortitude', 'fortitude', 'speed'];
        const da = (testo: string) => misure.filter(k => copre(mascheraGrezzo(sintetico(testo)).schemi, k));
        expect(da('Your eidolon is trained in martial weapons, and your proficiency rank in Fortitude saves increases to expert.')).toEqual(['proficiency:fortitude', 'fortitude']);
        expect(da('Your eidolon is trained in martial weapons; your proficiency rank in Fortitude saves increases to expert.')).toEqual(['proficiency:fortitude', 'fortitude']);
        expect(da('Your familiar gains a +2 bonus, and your Speed increases by 5 feet.')).toEqual(['speed']);
        expect(da('Your familiar gains a +2 bonus and your Speed increases by 5 feet.')).toEqual(['speed']);
        // Il soggetto resta la creatura
        expect(da('Your eidolon is trained in martial weapons, and its proficiency rank in Fortitude saves increases to expert.')).toEqual([]);
        expect(da('Your eidolon is trained in martial weapons, and your eidolon’s Speed increases by 5 feet.')).toEqual([]);
        expect(da('Your eidolon is an expert in martial weapons and shares your proficiency rank in Fortitude saves.')).toEqual([]);
    });
});

describe('un’alterazione dell’oggetto che porta la regola', () => {
    it('non tocca le armi del PG, salvo che il talento crei un Colpo', () => {
        // Draconic Resilience aggiunge a sé il tratto della tradizione; la CA e la resistenza valgono un round
        expect(coperte('draconic-resilience', ['attack:x', 'damage:x', 'ac'])).toEqual([]);
        // Bestial Manifestation: il Colpo creato ha l'id del talento, e l'alterazione gli dà Letale
        expect(coperte('bestial-manifestation', ['attack:x', 'damage:x'])).toEqual(['attack:x', 'damage:x']);
    });
});

describe('un addestramento che non alza il grado della classe', () => {
    const simple = ['proficiency:simple', 'attack:semplice', 'damage:semplice'];
    it('senza i gradi del PG la maschera copre', () => {
        expect(coperte('magus-dedication', ['proficiency:simple', 'attack:semplice'])).toEqual(['proficiency:simple', 'attack:semplice']);
    });
    it('con un grado più basso copre, con uno pari o più alto no', () => {
        const con = (g: number) => mascheraTalento('magus-dedication', {}, 'rogue', undefined, { livello: 2, gradi: { simple: g }, talenti: [] }).schemi;
        expect(simple.filter(k => copre(con(0), k))).toEqual(simple);
        for (const g of [1, 2]) expect(simple.filter(k => copre(con(g), k))).toEqual([]);
    });
    it('Weapon Proficiency: chi ha già le armi da guerra guadagna solo un’arma avanzata', () => {
        // PC p. 265, righe 20487-20498: addestrato in tutte le armi da guerra; se lo è già, in un'arma avanzata a scelta; esperto in queste armi dall'11°
        const s = (classe: Scelte['classe']) => pg([{ slug: 'weapon-proficiency', livello: 1 }], classe);
        const chiavi = ['proficiency:simple', 'proficiency:martial', 'proficiency:advanced', 'attack:fist', 'attack:guerra', 'damage:guerra', 'attack:avanzata', 'damage:avanzata'];
        const libere = ['proficiency:simple', 'proficiency:martial', 'attack:fist', 'attack:guerra', 'damage:guerra'];
        for (const classe of ['rogue', 'bard'] as const) for (const l of [1, 10, 11, 20]) expect(tipi(s(classe), l, chiavi), classe + ' ' + l).toEqual(libere);
        // Chi all'11° è solo addestrato nelle armi da guerra diventa esperto: lì la maschera copre
        const { schemi } = mascheraTalento('weapon-proficiency', {}, 'rogue', undefined, { livello: 11, gradi: { martial: 1, advanced: 0 }, talenti: [] });
        expect(['proficiency:martial', 'attack:guerra'].filter(k => copre(schemi, k))).toEqual(['proficiency:martial', 'attack:guerra']);
    });
});
