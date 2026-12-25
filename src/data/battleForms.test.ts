import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getBattleFormAtRank, getBattleFormById, getBattleFormNameIt, getBattleForms, type BattleFormDef } from './battleForms';

const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';
const DRAGON_FORM = '1pC1qjvCuAKzjYo8';
const PEST_FORM = 'ydsLEGjY89Akc4oZ';
const ELEMENTAL_FORM = 'Qp0dlhJaCzXIx73r';
const ABERRANT_FORM = 'OH3sdHE6xWwOjq9v';
const COSMIC_FORM = 'tfdDpf9xSWgQer5g';

function def(id: string): BattleFormDef {
    const found = getBattleFormById(id);
    if (!found) throw new Error(`Forma ${id} non nel catalogo`);
    return found;
}

describe('catalogo delle forme di battaglia', () => {
    it('carica i 74 effetti con una regola BattleForm (67 incantesimi, 5 talenti, 2 campagna), tutti con almeno una regola', () => {
        const forms = getBattleForms();
        expect(forms).toHaveLength(74);
        expect(forms.filter(f => f.source === 'spell')).toHaveLength(67);
        expect(forms.filter(f => f.source === 'feat')).toHaveLength(5);
        expect(forms.filter(f => f.source === 'campaign')).toHaveLength(2);
        expect(forms.every(f => f.rules.length >= 1)).toBe(true);
        expect(new Set(forms.map(f => f.id)).size).toBe(74);
        // 105 regole BattleForm nei JSON pf2e 8.6.1, più le due aggiunte dalle errata di Demon Form (Brimorak e Kithangian: Velocità 30; artiglio del Vloriak)
        // e quella dell'ofalth di Aberrant Form
        expect(forms.reduce((n, f) => n + f.rules.length, 0)).toBe(108);
    });

    it('separa famiglia e variante dal nome Foundry e segna le forme legacy', () => {
        const bear = def(ANIMAL_BEAR);
        expect(bear.name).toBe('Animal Form (Bear)');
        expect(bear.family).toBe('Animal Form');
        expect(bear.variant).toBe('Bear');
        expect(bear.rank).toBe(2);
        expect(bear.source).toBe('spell');
        expect(bear.legacy).toBe(false);
        expect(bear.duration).toEqual({ unit: 'minutes', value: 1 });

        const dragon = def(DRAGON_FORM);
        expect(dragon.family).toBe('Dragon Form');
        expect(dragon.variant).toBeUndefined();

        const pest = def(PEST_FORM);
        expect(pest.rank).toBe(1);
        expect(pest.duration).toEqual({ unit: 'minutes', value: 10 });

        expect(def(COSMIC_FORM).legacy).toBe(true); // Secrets of Magic, remaster false
    });
});

describe('nomi italiani delle forme', () => {
    // le traduzioni italiane di massa si caricano a richiesta
    beforeAll(async () => { await loadContentTranslations(); });

    it('famiglia tradotta + variante tra parentesi: «Forma di Animale (Orso)», senza variante «Forma di Drago»', () => {
        expect(getBattleFormNameIt(def(ANIMAL_BEAR))).toBe('Forma di Animale (Orso)');
        expect(getBattleFormNameIt(def(DRAGON_FORM))).toBe('Forma di Drago');
        expect(getBattleFormNameIt(def(PEST_FORM))).toBe('Forma Minuscola');
    });

    it('tutte le famiglie hanno un nome italiano proprio (nessun nome inglese rimasto come prefisso); le forme di campagna sono tradotte a mano', () => {
        for (const form of getBattleForms()) {
            expect(getBattleFormNameIt(form), form.name).not.toMatch(/\bForm\b/);
        }
        expect(getBattleFormNameIt({ name: 'Boar Form', family: 'Boar Form' })).toBe('Forma di Cinghiale');
    });

    it('ogni forma del catalogo ha un nome italiano e nessuna variante resta con nome inglese tra parentesi (salvo i nomi di creature)', () => {
        const KEEP_ENGLISH = new Set(['Babau', 'Hezrou', 'Nabasu', 'Vrock', 'Barbazu', 'Erinys', 'Osyluth', 'Ceustodaemon', 'Piscodaemon', 'Shambler', 'Kaiju', 'Orca', 'Frozen Winds Kitsune']);
        for (const form of getBattleForms()) {
            const it = getBattleFormNameIt(form);
            expect(it, form.name).toBeTruthy();
            if (form.variant && !KEEP_ENGLISH.has(form.variant)) expect(it, form.name).not.toContain(`(${form.variant})`);
        }
    });
});

describe('getBattleFormAtRank: Animal Form (Bear)', () => {
    const bear = def(ANIMAL_BEAR);

    it('rango 2: CA 16 + livello, 5 PF temporanei, Velocità 30, fauci 2d8 perforanti +9 / danno +1', () => {
        const form = getBattleFormAtRank(bear, 2);
        expect(form.ac?.formula).toBe('16 + @actor.level');
        expect(form.tempHp).toBe(5);
        expect(form.size).toBe('med');
        expect(form.speeds).toEqual({ land: 30 });
        expect(form.traits).toEqual(['animal']);
        expect(form.senses['low-light-vision']).toBeDefined();
        expect(form.senses.scent).toEqual({ acuity: 'imprecise', range: 30 });
        expect(form.skills.athletics?.modifier).toBe(9);
        expect(form.hasHands).toBe(false);
        expect(form.canCast).toBe(false);
        const jaws = form.strikes.jaws;
        expect(jaws.damage).toMatchObject({ dice: 2, die: 'd8', damageType: 'piercing', modifier: 1 });
        expect(jaws.modifier).toBe(9);
        expect(jaws.traits).toEqual(['unarmed']);
        const claw = form.strikes.claw;
        expect(claw.damage).toMatchObject({ dice: 1, die: 'd8', damageType: 'slashing', modifier: 1 });
        expect(claw.modifier).toBe(9);
        expect(claw.traits).toEqual(['unarmed', 'agile']);
    });

    it('rango 3: CA 17 + livello, 10 PF temporanei, +14 / danno +5', () => {
        const form = getBattleFormAtRank(bear, 3);
        expect(form.ac?.formula).toBe('17 + @actor.level');
        expect(form.tempHp).toBe(10);
        expect(form.skills.athletics?.modifier).toBe(14);
        expect(form.strikes.jaws.modifier).toBe(14);
        expect(form.strikes.jaws.damage?.modifier).toBe(5);
    });

    it('rango 4: taglia Grande, 15 PF temporanei, +16 / danno +9, portata', () => {
        const form = getBattleFormAtRank(bear, 4);
        expect(form.size).toBe('lg');
        expect(form.tempHp).toBe(15);
        expect(form.ac?.formula).toBe('18 + @actor.level');
        expect(form.strikes.jaws.modifier).toBe(16);
        expect(form.strikes.jaws.damage?.modifier).toBe(9);
        expect(form.strikes.jaws.damage?.dice).toBe(2); // i dadi restano quelli di base
        expect(form.strikes.jaws.traits).toEqual(['unarmed', 'reach']);
        expect(form.strikes.claw.traits).toEqual(['unarmed', 'agile', 'reach']);
    });

    it('rango 5: taglia Mastodontica, 20 PF temporanei, dadi fauci 4 e artigli 2, portata 15', () => {
        const form = getBattleFormAtRank(bear, 5);
        expect(form.size).toBe('huge');
        expect(form.tempHp).toBe(20);
        expect(form.skills.athletics?.modifier).toBe(20);
        expect(form.strikes.jaws.damage).toMatchObject({ dice: 4, die: 'd8', modifier: 7 });
        expect(form.strikes.jaws.modifier).toBe(18);
        expect(form.strikes.jaws.traits).toEqual(['unarmed', 'reach-15']);
        expect(form.strikes.claw.damage).toMatchObject({ dice: 2, die: 'd8', modifier: 7 });
        expect(form.strikes.claw.traits).toEqual(['unarmed', 'agile', 'reach-15']);
    });

    it('un rango oltre l\'ultimo scaglione usa l\'ultimo (7 = 5); un rango sotto il primo non applica scaglioni', () => {
        expect(getBattleFormAtRank(bear, 7)).toEqual(getBattleFormAtRank(bear, 5));
        const below = getBattleFormAtRank(bear, 1);
        expect(below.ac).toBeUndefined();
        expect(below.tempHp).toBeUndefined();
        expect(below.strikes.jaws.modifier).toBeUndefined();
    });

    it('non modifica la definizione del catalogo (nessun riuso di oggetti tra i ranghi)', () => {
        getBattleFormAtRank(bear, 5);
        const again = getBattleFormAtRank(bear, 2);
        expect(again.strikes.jaws.damage).toMatchObject({ dice: 2, modifier: 1 });
        expect(again.size).toBe('med');
    });
});

describe('getBattleFormAtRank: Dragon Form (scelta del tipo)', () => {
    const dragon = def(DRAGON_FORM);

    it('rango 6 (scelta Cinder): CA 18 + livello, Grande, 10 PF temporanei, resistenza 10 al fuoco, mani', () => {
        const form = getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder' });
        expect(form.ac?.formula).toBe('18 + @actor.level');
        expect(form.size).toBe('lg');
        expect(form.tempHp).toBe(10);
        expect(form.skills.athletics?.modifier).toBe(23);
        expect(form.speeds).toEqual({ fly: 100, land: 40 });
        expect(form.hasHands).toBe(true);
        expect(form.traits).toEqual(['dragon']);
        expect(form.resistances).toEqual([{ type: 'fire', value: 10 }]);
        expect(form.strikes.jaws.damage).toMatchObject({ dice: 2, die: 'd12', modifier: 6 });
        expect(form.strikes.jaws.modifier).toBe(22);
        expect(form.strikes.tail.traits).toEqual(['unarmed', 'reach-10']);
    });

    it('rango 8: CA 21 + livello, Mastodontica, 15 PF temporanei, +28 / danno +12, portata maggiore; 7 = scaglione 6', () => {
        const form = getBattleFormAtRank(dragon, 8, { dragonForm: 'cinder' });
        expect(form.ac?.formula).toBe('21 + @actor.level');
        expect(form.size).toBe('huge');
        expect(form.tempHp).toBe(15);
        expect(form.skills.athletics?.modifier).toBe(28);
        expect(form.strikes.jaws.modifier).toBe(28);
        expect(form.strikes.jaws.damage?.modifier).toBe(12);
        expect(form.strikes.claw.traits).toEqual(['unarmed', 'agile', 'reach-10']);
        expect(form.strikes.tail.traits).toEqual(['unarmed', 'reach-15']);
        expect(getBattleFormAtRank(dragon, 7, { dragonForm: 'cinder' }).tempHp).toBe(10);
    });

    it('la scelta cambia il tipo della resistenza; senza scelta la resistenza non si risolve e non compare', () => {
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'bog' }).resistances).toEqual([{ type: 'acid', value: 10 }]);
        expect(getBattleFormAtRank(dragon, 6).resistances).toEqual([]);
    });

    it('espone la scelta con le opzioni e i dati dell\'opzione (tipo di danno, tradizione)', () => {
        const choice = dragon.choices.find(c => c.flag === 'dragonForm');
        expect(choice).toBeDefined();
        const cinder = choice!.options.find(o => o.key === 'cinder');
        expect(cinder?.data).toMatchObject({ damageType: 'fire', tradition: 'primal', dragonType: 'cinder' });
    });
});

describe('getBattleFormAtRank: Pest Form (scaglione oltre il rango base, Atletica sempre applicata)', () => {
    const pest = def(PEST_FORM);

    it('rango 1: Minuscola, Velocità 20, Atletica -4 che vale sempre, debolezza fisica 5', () => {
        const form = getBattleFormAtRank(pest, 1);
        expect(form.size).toBe('tiny');
        expect(form.ac?.formula).toBe('15 + @actor.level');
        expect(form.ac?.ignoreCheckPenalty).toBe(true);
        expect(form.ac?.ignoreSpeedReduction).toBe(true);
        expect(form.speeds).toEqual({ land: 20 });
        expect(form.skills.athletics).toEqual({ modifier: -4, ownIfHigher: false });
        expect(form.skills.acrobatics?.modifier).toBe(10);
        expect(form.skills.stealth?.modifier).toBe(10);
        expect(form.weaknesses).toEqual([{ type: 'physical', value: 5 }]);
        expect(form.tempHp).toBeUndefined(); // nessun PF temporaneo nei dati di Pest Form
    });

    it('rango 4: aggiunge il volo 20', () => {
        expect(getBattleFormAtRank(pest, 4).speeds).toEqual({ land: 20, fly: 20 });
    });
});

describe('getBattleFormAtRank: varianti scelte con regole a predicato', () => {
    it('Elemental Form applica solo la regola della scelta (aria: volo 80 e mani; fuoco: terra 50)', () => {
        const elemental = def(ELEMENTAL_FORM);
        const air = getBattleFormAtRank(elemental, 5, { spellEffectElementalForm: 'air' });
        expect(air.speeds).toEqual({ fly: 80 });
        expect(air.hasHands).toBe(true);
        expect(air.tempHp).toBe(10);
        expect(air.ac?.formula).toBe('19 + @actor.level');
        const fire = getBattleFormAtRank(elemental, 6, { spellEffectElementalForm: 'fire' });
        expect(fire.speeds).toEqual({ land: 50 });
        // «You have hands in this battle form» holds for every element, not only for air, earth and wood
        expect(fire.hasHands).toBe(true);
        expect(fire.tempHp).toBe(15);
    });

    it('Aberrant Form: ogni scelta ha la sua Velocità; senza scelta nessuna regola vale', () => {
        const aberrant = def(ABERRANT_FORM);
        expect(getBattleFormAtRank(aberrant, 5, { 'aberrant-form': 'chuul' }).speeds).toEqual({ land: 30, swim: 25 });
        expect(getBattleFormAtRank(aberrant, 5, { 'aberrant-form': 'gug' }).speeds).toEqual({ climb: 20, land: 40 });
        const none = getBattleFormAtRank(aberrant, 5);
        expect(none.speeds).toEqual({});
        expect(none.ac).toBeUndefined();
    });

    it('Aberrant Form: l\'ofalth (aggiunto dalle errata) è fra le scelte, Velocità 30 e +2 ai tiri salvezza su malattia e veleno; l\'otyugh resta', () => {
        const aberrant = def(ABERRANT_FORM);
        expect(aberrant.choices[0].options.map(o => o.key)).toEqual(['chuul', 'gogiteth', 'gug', 'ofalth', 'otyugh']);
        const ofalth = getBattleFormAtRank(aberrant, 5, { 'aberrant-form': 'ofalth' });
        expect(ofalth.speeds).toEqual({ land: 30 });
        expect(ofalth.rollModifiers).toEqual([
            { selectors: ['saving-throw'], bonus: 2, bonusType: 'circumstance', conditions: ['item:trait:disease', 'item:trait:poison'], join: 'or' },
        ]);
    });
});

describe('getBattleFormAtRank: resistenze e debolezze scritte come formula (@item.level = rango)', () => {
    const SACRED_FORM = 'W4lb3417rNDd9tCq';
    const OOZE_FORM = 'ciQhlQbQcarzRYzf';
    const ANGEL_MOVANIC = 'Bd86oAvK3RLN076H';

    it('Sacred Form: resistenza fisica ternary(gte(@item.level, 8), 4, 3): rango 8 → 4, rango 7 → 3', () => {
        expect(getBattleFormAtRank(def(SACRED_FORM), 8).resistances).toEqual([{ type: 'physical', value: 4 }]);
        expect(getBattleFormAtRank(def(SACRED_FORM), 7).resistances).toEqual([{ type: 'physical', value: 3 }]);
    });

    it('Ooze Form: match(when(lte), when(lte), when(lte), 12) con default: rango 3 → 5, 4 → 7, 6 → 10, 8 → 12, per i tre tipi', () => {
        const at = (rank: number) => getBattleFormAtRank(def(OOZE_FORM), rank, { 'ooze-form': 'black-pudding' }).resistances;
        expect(at(3)).toEqual([{ type: 'acid', value: 5 }, { type: 'piercing', value: 5 }, { type: 'slashing', value: 5 }]);
        expect(at(4).map(r => r.value)).toEqual([7, 7, 7]);
        expect(at(6).map(r => r.value)).toEqual([10, 10, 10]);
        expect(at(8).map(r => r.value)).toEqual([12, 12, 12]);
    });

    it('un valore non valutabile (template non risolto, parola semplice) non crea voci a 0, e le altre voci restano', () => {
        const base = def(SACRED_FORM);
        const withValues = (...values: Array<number | string>): BattleFormDef => ({
            ...base,
            rules: [{
                ...base.rules[0],
                brackets: [],
                overrides: { resistances: values.map((value, i) => ({ type: `type${i}`, value })) },
            }],
        });
        const at = (...values: Array<number | string>) => getBattleFormAtRank(withValues(...values), 5).resistances;
        expect(at('{item|foo}')).toEqual([]);
        expect(at('foo')).toEqual([]);
        expect(at('{item|foo}', 4, '@item.level')).toEqual([{ type: 'type1', value: 4 }, { type: 'type2', value: 5 }]);
    });

    it('Angel Form (Movanic Deva): debolezza unholy 10+ 5*floor((@item.level -7)/2): rango 7 → 10, 9 → 15', () => {
        const weak = (rank: number) => getBattleFormAtRank(def(ANGEL_MOVANIC), rank).weaknesses;
        expect(weak(7)).toEqual([{ type: 'unholy', value: 10 }]);
        expect(weak(9)).toEqual([{ type: 'unholy', value: 15 }]);
    });
});

describe('getBattleFormAtRank: colpi con predicato (Spirit Guide Form: artiglio OPPURE fauci)', () => {
    const SPIRIT_GUIDE = 'KanP6trNwPOggb7P';

    it('con la scelta artiglio compare solo l\'artiglio, con fauci solo le fauci, senza scelta nessuno dei due', () => {
        const strikes = (picks: Record<string, string>) => Object.keys(getBattleFormAtRank(def(SPIRIT_GUIDE), 14, picks).strikes);
        expect(strikes({ spiritGuideForm: 'claw' })).toEqual(['claw']);
        expect(strikes({ spiritGuideForm: 'jaws' })).toEqual(['jaws']);
        expect(strikes({})).toEqual([]);
    });
});

describe('getBattleFormAtRank: exceptions, doubleVs e chiavi dei sensi', () => {
    it('Spirit Guide Form conserva exceptions e doubleVs della resistenza a ogni danno', () => {
        const form = getBattleFormAtRank(def('KanP6trNwPOggb7P'), 14, { spiritGuideForm: 'claw' });
        expect(form.resistances).toEqual([{ type: 'all-damage', value: 10, doubleVs: ['non-magical'], exceptions: ['force', 'ghost-touch', 'spirit'] }]);
    });

    it('Devil Form (Barbazu): resistenza fisica 5 con eccezione argento, fuoco 10 senza eccezioni', () => {
        const form = getBattleFormAtRank(def('0yy4t4UY1HqrEo70'), 6);
        expect(form.resistances).toEqual([{ type: 'physical', value: 5, exceptions: ['silver'] }, { type: 'fire', value: 10 }]);
    });

    it('le chiavi dei sensi sono normalizzate: lowLightVision (Boar Form) e low-light-vision (Pterosaur) diventano la stessa chiave', () => {
        expect(Object.keys(getBattleFormAtRank(def('LJOZk2O6KS3iulXy'), 1).senses)).toEqual(['low-light-vision', 'scent']);
        expect(Object.keys(getBattleFormAtRank(def('UjoNm3lrhlg4ctAQ'), 4).senses)).toEqual(['low-light-vision', 'scent']);
    });
});

const byName = (name: string): BattleFormDef => {
    const found = getBattleForms().find(f => f.name === name);
    if (!found) throw new Error(`Forma ${name} non nel catalogo`);
    return found;
};

describe('getBattleFormAtRank: DamageDice della forma (L7)', () => {
    it('Animal Form (Snake): 1d6 veleno alle zanne a rango 4, 2d6 dal rango 5 (ternary su @item.level)', () => {
        const snake = byName('Animal Form (Snake)');
        expect(getBattleFormAtRank(snake, 4).damageDice).toEqual([
            expect.objectContaining({ strikes: ['fangs'], dice: 1, die: 'd6', damageType: 'poison', critical: false, target: [] }),
        ]);
        expect(getBattleFormAtRank(snake, 5).damageDice[0]).toMatchObject({ dice: 2, die: 'd6', damageType: 'poison' });
    });

    it('Insect Form (Scorpion): veleno persistente al pungiglione, 1d4 a rango 3, 2d4 dal 5', () => {
        const scorpion = byName('Insect Form (Scorpion)');
        expect(getBattleFormAtRank(scorpion, 3).damageDice).toEqual([
            expect.objectContaining({ strikes: ['stinger'], dice: 1, die: 'd4', damageType: 'poison', category: 'persistent' }),
        ]);
        expect(getBattleFormAtRank(scorpion, 5).damageDice[0].dice).toBe(2);
    });

    it('una forma senza DamageDice (Animal Form Bear) non ne ha', () => {
        expect(getBattleFormAtRank(def(ANIMAL_BEAR), 2).damageDice).toEqual([]);
    });

    it('un DamageDice con predicato sulla scelta vale solo per l\'opzione scelta (Elemental Form: metallo / fuoco)', () => {
        const elemental = def(ELEMENTAL_FORM);
        expect(getBattleFormAtRank(elemental, 5, { spellEffectElementalForm: 'metal' }).damageDice).toEqual([
            expect.objectContaining({ dice: 1, die: 'd4', damageType: 'electricity' }),
        ]);
        expect(getBattleFormAtRank(elemental, 7, { spellEffectElementalForm: 'fire' }).damageDice).toEqual([
            expect.objectContaining({ dice: 2, die: 'd4', damageType: 'fire', category: 'persistent' }),
        ]);
        expect(getBattleFormAtRank(elemental, 5, { spellEffectElementalForm: 'water' }).damageDice).toEqual([]);
    });

    it('Dragon Form: 2d6 del tipo di danno del soffio alle fauci; senza scelta il tipo non si risolve e il dado non compare', () => {
        const dragon = def(DRAGON_FORM);
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder' }).damageDice).toEqual([
            expect.objectContaining({ strikes: ['jaws'], dice: 2, die: 'd6', damageType: 'fire' }),
        ]);
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'bog' }).damageDice[0].damageType).toBe('acid');
        expect(getBattleFormAtRank(dragon, 6).damageDice).toEqual([]);
    });

    it('un dado che dipende dal bersaglio (Demon Form Babau: 2d6 precisione se Impreparato) è marcato condizionale, non sempre attivo', () => {
        const babau = byName('Demon Form (Babau)');
        const dice = getBattleFormAtRank(babau, 6).damageDice;
        expect(dice).toHaveLength(2);
        expect(dice.find(d => d.category === 'precision')).toMatchObject({ dice: 2, die: 'd6', target: ['target:condition:off-guard'] });
        expect(dice.find(d => d.damageType === 'spirit')).toMatchObject({ dice: 1, die: 'd6', target: [] });
    });

    it('solo critico (Dinosaur Form Triceratops: 1d6 sanguinamento al corno)', () => {
        expect(getBattleFormAtRank(byName('Dinosaur Form (Triceratops)'), 4).damageDice).toEqual([
            expect.objectContaining({ strikes: ['horn'], dice: 1, die: 'd6', damageType: 'bleed', critical: true }),
        ]);
    });

    it('il selettore "strike-damage" vale per ogni colpo della forma (strikes non definito)', () => {
        expect(getBattleFormAtRank(byName('Demon Form (Hezrou)'), 6).damageDice[0].strikes).toBeUndefined();
    });

    it('ogni selettore specifico dei DamageDice corrisponde a un colpo della forma (nessun dado orfano)', () => {
        for (const form of getBattleForms()) {
            for (let rank = form.rank; rank <= 10; rank++) {
                const picks: Record<string, string> = {};
                for (const c of form.choices) picks[c.flag] = c.options[0].key;
                const resolved = getBattleFormAtRank(form, rank, picks);
                for (const d of resolved.damageDice) {
                    for (const slug of d.strikes ?? []) expect(Object.keys(resolved.strikes), `${form.name} r${rank}`).toContain(slug);
                }
            }
        }
    });
});

describe('getBattleFormAtRank: resistenze fuori dalla regola BattleForm, legate alla scelta (L7)', () => {
    const dragon = def(DRAGON_FORM);

    it('Dragon Form: la resistenza di tradizione c\'è solo se la tradizione del drago combacia con quella dell\'incantesimo', () => {
        // Cinder = primordiale
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder', spellTradition: 'primal' }).resistances)
            .toEqual([{ type: 'fire', value: 10 }, { type: 'physical', value: 5 }]);
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder', spellTradition: 'arcane' }).resistances)
            .toEqual([{ type: 'fire', value: 10 }]);
        // Barrage = arcano: resistenza 5 agli incantesimi
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'barrage', spellTradition: 'arcane' }).resistances)
            .toEqual([{ type: 'force', value: 10 }, { type: 'spells', value: 5 }]);
        // Delight = divino: 10 a spirito, vitalità, vuoto (più il 10 al tipo del soffio, spirito)
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'delight', spellTradition: 'divine' }).resistances.map(r => `${r.type}${r.value}`))
            .toEqual(['spirit10', 'spirit10', 'void10', 'vitality10']);
        // Conspirator = occulto: 10 al mentale
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'conspirator', spellTradition: 'occult' }).resistances)
            .toEqual([{ type: 'poison', value: 10 }, { type: 'mental', value: 10 }]);
    });

    it('senza scelta della tradizione non si inventa nessuna resistenza di tradizione; la scelta "nessuna" equivale', () => {
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder' }).resistances).toEqual([{ type: 'fire', value: 10 }]);
        expect(getBattleFormAtRank(dragon, 6, { dragonForm: 'cinder', spellTradition: 'no-tradition' }).resistances).toEqual([{ type: 'fire', value: 10 }]);
        expect(getBattleFormAtRank(dragon, 6).resistances).toEqual([]);
    });

    it('la scelta della tradizione dell\'incantesimo è un ChoiceSet sintetico con "nessuna" per prima', () => {
        const choice = dragon.choices.find(c => c.flag === 'spellTradition');
        expect(choice?.options.map(o => o.key)).toEqual(['no-tradition', 'arcane', 'divine', 'occult', 'primal']);
        expect(def(ANIMAL_BEAR).choices.some(c => c.flag === 'spellTradition')).toBe(false);
    });

    it('Demon Form: resistenza 10 all\'acido solo per il Vloriak', () => {
        const demon = byName('Demon Form');
        expect(getBattleFormAtRank(demon, 6, { 'demon-form': 'vloriak' }).resistances).toContainEqual({ type: 'acid', value: 10 });
        expect(getBattleFormAtRank(demon, 6, { 'demon-form': 'brimorak' }).resistances).not.toContainEqual({ type: 'acid', value: 10 });
        expect(getBattleFormAtRank(demon, 6).resistances).toEqual([]);
    });
});

describe('DamageDice: predicati di bersaglio negati (L7 ritocchi)', () => {
    const snake = byName('Animal Form (Snake)');
    const withPredicate = (predicate: unknown) => ({ ...snake, damageDice: [{ ...snake.damageDice[0], predicate }] });

    it('un atomo target: positivo (anche dentro or) rende il dado condizionale', () => {
        expect(getBattleFormAtRank(withPredicate(['target:condition:off-guard']), 4).damageDice[0].target).toEqual(['target:condition:off-guard']);
        expect(getBattleFormAtRank(withPredicate([{ or: ['target:condition:off-guard', 'target:trait:animal'] }]), 4).damageDice[0].target)
            .toEqual(['target:condition:off-guard', 'target:trait:animal']);
    });

    it('un atomo target: negato (not / nor) non diventa una condizione positiva: il dado cade', () => {
        expect(getBattleFormAtRank(withPredicate([{ not: 'target:condition:off-guard' }]), 4).damageDice).toEqual([]);
        expect(getBattleFormAtRank(withPredicate([{ nor: ['target:trait:animal'] }]), 4).damageDice).toEqual([]);
        expect(getBattleFormAtRank(withPredicate([{ not: { or: ['target:trait:animal'] } }]), 4).damageDice).toEqual([]);
    });
});

describe('catalogo: ogni regola DamageDice e Resistance è interpretata (L7 ritocchi)', () => {
    const root = join(process.cwd(), 'src/data');
    const library = JSON.parse(readFileSync(join(root, 'battle-form-library.json'), 'utf8')) as Array<{ path: string }>;
    type Raw = { key: string; predicate?: unknown; [k: string]: unknown };
    const rawRules = library.map(({ path }) => {
        const json = JSON.parse(readFileSync(join(root, 'pf2e', path), 'utf8')) as { name: string; system: { rules?: Raw[] } };
        return { name: json.name.replace(/^(Spell )?Effect: /, ''), rules: json.system.rules ?? [] };
    });
    const KNOWN_DAMAGE_FIELDS = ['key', 'predicate', 'selector', 'selectors', 'diceNumber', 'dieSize', 'damageType', 'category', 'critical', 'hideIfDisabled'];
    const KNOWN_RESISTANCE_FIELDS = ['key', 'predicate', 'type', 'value'];
    const atoms = (p: unknown): string[] => (typeof p === 'string' ? [p] : Array.isArray(p) ? p.flatMap(atoms) : p && typeof p === 'object' ? Object.values(p).flatMap(atoms) : []);
    const operators = (p: unknown): string[] => (Array.isArray(p) ? p.flatMap(operators) : p && typeof p === 'object' ? Object.entries(p).flatMap(([k, v]) => [k, ...operators(v)]) : []);

    it('nessun campo sconosciuto (brackets, exceptions, doubleVs, value di formula...) e ogni regola grezza è stata letta', () => {
        for (const { name, rules } of rawRules) {
            const form = byName(name);
            const dice = rules.filter(r => r.key === 'DamageDice');
            const res = rules.filter(r => r.key === 'Resistance');
            // Le errata accodano in Devil Form i due dadi del Coarti che Foundry non ha (spirituale sul mazzafrusto, fuoco sull'ala) e nel Ceustodaemon il
            // d6 col contraccolpo
            expect(form.damageDice, name).toHaveLength(dice.length + (name === 'Devil Form' ? 2 : name === 'Daemon Form (Ceustodaemon)' ? 1 : 0));
            expect(form.resistanceRules, name).toHaveLength(res.length);
            for (const r of dice) expect(Object.keys(r).filter(k => !KNOWN_DAMAGE_FIELDS.includes(k)), `${name} DamageDice`).toEqual([]);
            for (const r of res) expect(Object.keys(r).filter(k => !KNOWN_RESISTANCE_FIELDS.includes(k)), `${name} Resistance`).toEqual([]);
        }
    });

    it('i predicati usano solo atomi noti (scelte della forma, target:, unarmed, tradizione) e operatori or/and/not/nor', () => {
        for (const { name, rules } of rawRules) {
            const form = byName(name);
            const prefixes = [...form.choices.flatMap(c => [c.rollOption, c.flag]), ...form.rollOptions.map(o => o.split(':')[0])].filter(Boolean) as string[];
            for (const r of rules.filter(x => x.key === 'DamageDice' || x.key === 'Resistance')) {
                for (const a of atoms(r.predicate)) {
                    const known = a === 'unarmed' || a.startsWith('target:') || a.startsWith('parent:spellcasting:tradition:') || prefixes.some(p => a.startsWith(`${p}:`));
                    expect(known, `${name}: atomo «${a}» non interpretato`).toBe(true);
                }
                for (const op of operators(r.predicate)) expect(['or', 'and', 'not', 'nor'], `${name}: operatore ${op}`).toContain(op);
            }
        }
    });

    it('ogni dado si risolve (numero di dadi e tipo) a ogni rango con la prima scelta, salvo il tipo di Dragon Form senza scelta', () => {
        for (const form of getBattleForms()) {
            const picks: Record<string, string> = {};
            for (const c of form.choices) picks[c.flag] = c.options[0].key;
            for (let rank = form.rank; rank <= 10; rank++) {
                const resolved = getBattleFormAtRank(form, rank, picks);
                for (const d of resolved.damageDice) {
                    expect(Number.isInteger(d.dice) && d.dice > 0, `${form.name} r${rank}`).toBe(true);
                    expect(d.die).toMatch(/^d\d+$/);
                }
            }
        }
    });
});
