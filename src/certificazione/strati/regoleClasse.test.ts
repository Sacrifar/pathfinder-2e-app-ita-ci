import { expect, it } from 'vitest';
import { createEmptyCharacter } from '../../types/character';
import { getFeatById, getShields, getSpells } from '../../data';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, normalizeEffectChoices } from '../../utils/effectInstances';
import { activateEffect } from '../../utils/effectActivation';
import { effectShieldHardness } from '../../utils/effectShieldHardness';
import { withWeaponOptions } from '../../utils/weaponChoiceEffects';
import { buyDefenseCopy } from '../../utils/sheetCharacterActions';
import { equipaggia } from '../contratti/equipaggia';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { collectSituationalEffects, groupsForPanel } from '../../utils/situationalEffects';
import { daTalento } from '../contratti/spendi';
import { senzaOmografi, senzaTitoli } from './scheda';
import { alternativa, controllaEffetto, verificaPenalita } from './situazioni';
import { armaDaiDati } from '../oracolo/oggetti';
import { gradoDiClasse, precisioneDiClasse, trattiAttesi } from '../contratti/oggetti';
import { sottocaselleDeiDati } from '../contratti/offerta';
import { misura, Risultato, verificaPugno } from './numeri';
import { bonusAttacco, faccePugno, gradoPugno, passoMAP, pfStirpe, ricordi, slotCredo } from './regoleClasse';
import { getClassIdByName } from '../../data/classMetadata';
import { cambi } from '../contratti/decisioni';
import { libroComune } from '../contratti/stato';
import { annullaAlPasso, confronta } from '../contratti/rimozione';
import { cambioFonte, risorsaRipresa, talentoSospeso } from './proprieta';
import { fontiDelSangue, misuraSituazione, verificaOndata, verificaSelettori } from './tiriSituazioni';
import { copione, type Copione } from '../banco/azioni';
import { attesiDi } from './origine';
import type { Personaggio } from '../banco/piano';
import { scelteDa } from '../confronto/adattatore';
import { ABILITA } from '../atteso.schema';
import { altreAbilita, elencoChiuso, enLabels, slotPreparati, valoriAperti } from './scelte';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { doniStregone } from './doniStregone';

it('i doni secondari seguono il massimo, i trucchetti restano a zero e il prestito non duplica un dono', () => {
    const id = (nome: string) => getSpells().find(s => s.name === nome)!.id;
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Sorcerer')!;
    c.classSpecializationId = 'bloodline_aberrant';
    c.feats = [
        { featId: 'occult-evolution', source: 'class', level: 4, choiceMap: { dailySpell: id('Phantom Pain') } },
        { featId: 'crossblooded-evolution', source: 'class', level: 8, choiceMap: { bloodline: 'angelic' } },
        { featId: 'greater-crossblooded-evolution', source: 'class', level: 18,
            choiceMap: { crossGift0: id('Heal'), crossGift1: id('Light') } },
    ];
    expect(doniStregone({ ...c, level: 17 }).extra.size).toBe(0);
    expect(doniStregone({ ...c, level: 18 }).extra).toEqual(new Map([[id('Heal'), 9], [id('Light'), 0]]));
    expect(doniStregone({ ...c, level: 19 }).extra.get(id('Heal'))).toBe(10);
    const prestito = { ...c.feats[0], choiceMap: { dailySpell: id('Fear') } };
    expect(doniStregone({ ...c, level: 4, feats: [prestito] }).extra.get(id('Fear'))).toBe(1);
});

it('Magia del Sangue distingue dono, focalizzato della linea, innato e trucchetto', () => {
    const c = { ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Sorcerer')! };
    const magia = (nome: string) => getSpells().find(s => s.name === nome)!;
    const dono = magia('Phantom Pain');
    const aberrante = fontiDelSangue({ ...c, classSpecializationId: 'bloodline_aberrant' });
    expect(aberrante(dono, false)).toBe(true);
    expect(aberrante(dono, false, { sourceType: 'background' })).toBe(false);
    expect(aberrante(magia('Daze'), false)).toBe(false);
    expect(aberrante(magia('Barbed Spear'), true)).toBe(false);
    const aesir = fontiDelSangue({ ...c, classSpecializationId: 'bloodline_aesir',
        feats: [{ featId: 'ancestral-blood-magic', source: 'class', level: 10 }] });
    expect(aesir(magia('Barbed Spear'), true)).toBe(true);
    expect(aesir(dono, false)).toBe(false);
    expect(aesir(dono, false, { sourceType: 'heritage' })).toBe(true);
    expect(aesir(dono, false, { sourceType: 'heritage', itemGrantKey: 'item' })).toBe(false);
    expect(aesir(magia('Daze'), false, { sourceType: 'heritage' })).toBe(false);
});

it('ripresa riallinea solo la risorsa rimossa e riaggiunta intatta in coda', () => {
    const [a, b, c] = ['a', 'b', 'c'].map(id => ({ id, name: id, current: 1, max: 1, frequency: 'daily' as const }));
    const prima = [a, b, c];
    expect(risorsaRipresa(prima, [b, c], [b, c, a])).toEqual(prima);
    expect(risorsaRipresa(prima, [b, c], [c, b, a])).not.toEqual(prima);
    expect(risorsaRipresa(prima, [b, c], [b, c, { ...a, current: 0 }])).not.toEqual(prima);
    expect(risorsaRipresa(prima, prima, [b, c, a])).not.toEqual(prima);
});

const pianoBase: Personaggio = {
    id: 'prova-01', sottoclasse: 'Ranger', chiave: 'dex', caratteristicheMinime: {}, abilitaIniziali: [], spazioInt: 0,
    aumenti: [], posti: [], concessi: [], scelte: [], giaAddestrato: null,
};

const voti = [['holy', 0, 'natural'], ['unholy', 1, 'urban'], ['none', 2, 'natural']] as const;
it.each(voti)('il Vindicator sceglie un culto prima del voto %s e il terreno al 5°', (valore, variante, terreno) => {
    const azioni = copione('Ranger', { ...pianoBase, sottoclasse: 'Vindicator', scelte: [
        { fonte: 'Vindicator', flag: 'deity', valore: null, variante: 0 },
        { fonte: 'Vindicator', flag: 'scelta1', valore, variante: 0 },
        { fonte: 'Vindicator', flag: 'testo:elenco', valore: null, variante },
    ] });
    const indice = azioni.findIndex(a => a.a === 'divinità');
    expect(indice).toBeGreaterThan(0);
    expect(azioni[indice + 1]).toEqual({ a: 'santità', valore, livello: 1 });
    expect(azioni.filter(a => a.a === 'scelta' && a.scelta.flag === 'tracklessTerrain')).toMatchObject([
        { livello: 5, scelta: { fonte: 'Vindicator Dedication', valore: terreno } },
    ]);
});

it('Preda Prescelta offre tutte e sole le quattro categorie, compresa quella congiunta', () => {
    const offerte = ['animals', 'beasts', 'dragons', 'fungi-plants'].map(value => ({ value, label: value }));
    const valida = (v: typeof offerte) => elencoChiuso('favored-prey', ['animal', 'beast', 'dragon', 'fungus and plant'], v);
    expect(valida(offerte)).toBe(true);
    expect(valida(offerte.slice(0, 3))).toBe(false);
    expect(valida([...offerte, offerte[0]])).toBe(false);
});

it('la tradizione del Bloodrager richiede entrambe le abilità e nessuna sostituzione nel primo menu', () => {
    const offerte = ['arcana', 'religion'].map(value => ({ value, label: value }));
    const valida = (v: typeof offerte) => elencoChiuso('bloodrager-dedication', ['arcane and Arcana', 'divine and Religion'], v);
    expect(valida(offerte)).toBe(true);
    expect(valida([offerte[0], offerte[0]])).toBe(false);
    expect(valida([...offerte, { value: 'nature', label: 'Nature' }])).toBe(false);
});

it('il trucchetto conservato durante un apprendimento si può svuotare ma non richiede un secondo gesto', () => {
    const prima = createEmptyCharacter();
    const dopo = { ...prima, spellcasting: { ...prima.spellcasting!, preparedSlots: {
        0: [{ spellId: 'light' }], 1: [{ spellId: 'bless' }],
    } } };
    expect(slotPreparati(prima, dopo, 'gesti')).toEqual([{ rango: 1, indice: 0, id: 'bless' }]);
    expect(slotPreparati(prima, dopo, 'tutti')).toEqual([{ rango: 0, indice: 0, id: 'light' }, { rango: 1, indice: 0, id: 'bless' }]);
    const ampliato = { ...dopo, spellcasting: { ...dopo.spellcasting, preparedSlots: {
        ...dopo.spellcasting.preparedSlots, 0: [{ spellId: 'light' }, { spellId: 'shield' }],
    } } };
    expect(slotPreparati(dopo, ampliato, 'gesti')).toEqual([{ rango: 0, indice: 1, id: 'shield' }]);
});

it('Pet è interno solo quando viene da Familiar', () => {
    const pet = { talento: 'Pet', livello: 2 };
    const scelte = [{ fonte: 'Pet', flag: 'testo:elenco', valore: null, variante: 0 }];
    const interno = copione('Ranger', { ...pianoBase, scelte, concessi: [pet], posti: [{ talento: 'Familiar', livello: 2, tipo: 'class' }] });
    expect(interno.some(a => a.a === 'concessione' && a.nome === pet.talento)).toBe(true);
    expect(interno.some(a => a.a === 'scelta')).toBe(false);
    const libero = copione('Ranger', { ...pianoBase, scelte, posti: [{ ...pet, tipo: 'general' }] });
    expect(libero.some(a => a.a === 'scelta' && a.scelta.fonte === 'Pet')).toBe(true);
});

it.each(['bqZkAFS6eq9TKXMO', 'nI67dTzKYg5kKMsd'])('due condizioni congiunte della stessa regola %s', featId => {
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level: 20, source: 'class' }] });
    const gruppi = groupsForPanel(collectSituationalEffects(c).groups);
    const coppia = gruppi.filter(g => g.effects.some(x => x.id.includes(featId)));
    expect(coppia).toHaveLength(2);
    const [prima, seconda] = coppia;
    const e = seconda.effects.find(x => x.id.includes(featId))!;
    expect(alternativa(seconda.toggle, e, gruppi)).toBe(true);
    expect(alternativa(seconda.toggle, e, [prima, { ...seconda, effects: [e, e] }])).toBe(false);
});

it('K5 conserva risposte e formule personali, anche omonime, e rivela copie e fonti sbagliate', () => {
    const curriculumSlot = 'wizard-curriculum-3-0';
    const dono = { spellId: 'A', rank: 3, source: 'curriculum' as const, curriculumSlot };
    const propria = { spellId: 'A', rank: 3, source: 'learned' as const };
    const curriculum = { schoolId: 'scuola', picks: { [curriculumSlot]: 'A' } };
    const libro = { spells: [propria, dono], curriculum };
    expect(libroComune(libro, 5, 4)).toEqual({ spells: [propria], curriculum });
    expect(libroComune(libro, 6, 5)).toEqual(libro);
    for (const altra of [dono, { ...dono, spellId: 'B' }, { ...dono, rank: 4 }, { ...dono, curriculumSlot: undefined }])
        expect(libroComune({ ...libro, spells: [dono, altra] }, 5, 4).spells).toEqual([altra]);
});

it('K7 legge scuola e origine della rotazione', () => {
    const azioni: Copione = [
        { a: 'stirpe', nome: 'Centaur', livello: 1 }, { a: 'retaggio', nome: 'Ponygait Centaur', livello: 1 },
        { a: 'background', nome: 'Gunsmith', livello: 1 },
        { a: 'aumenti iniziali', livello: 1, stirpe: [], background: [], chiave: 'int', liberi: [], abilitaBackground: 'crafting' },
        { a: 'privilegio', livello: 1, casella: 'wizard-school', valore: 'scuola', variante: 0, riservati: [] },
    ];
    const pg = createEmptyCharacter();
    const { scelte } = scelteDa('wizard', azioni, pg);
    expect(attesiDi(pg, azioni, false)).toBeUndefined();
    expect(() => attesiDi(pg, [...azioni, { a: 'origine', minime: 0, variante: 0, riservate: [], livello: 1 }], false))
        .toThrow('origine senza attesi: ancestry-centaur');
    expect(scelte.sottoclasse).toBe('scuola');
    expect(scelte.origine?.stirpe).toBe('centaur');
    expect(scelte.abilitaIniziali).toContain('crafting');
});

it('Sincretismo distingue le armi delle seconde divinità anche a parità di etichetta', () => {
    const valori = ['doctrine_warpriest', 'doctrine_battle_creed'].map((classSpecializationId, variante) => {
        const c = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 6,
            classSpecializationId, deityId: 'deity-pharasma', feats: [{ featId: 'syncretism', level: 6, source: 'class' }] });
        const i = c.feats.findIndex(f => f.featId === 'syncretism');
        const seconda = getFeatPlanChoices(c, enLabels, i).find(b => b.id.endsWith('-syncretismDeity'))!;
        const prima = seconda.select(c, seconda.options[variante].value);
        const beneficio = getFeatPlanChoices(prima, enLabels, i).find(b => b.id.endsWith('-syncretismBenefit'))!;
        expect(beneficio.options.map(o => o.value)).toEqual(['favored-weapon']);
        const dopo = beneficio.select(prima, 'favored-weapon');
        const scelta = { fonte: 'Syncretism', flag: 'testo:dominio', valore: null, variante };
        return valoriAperti([{ prima, dopo, azione: { a: 'scelta', scelta, livello: 6, copia: 0, riservati: [] } }])[0].valore;
    });
    expect(new Set(valori).size).toBe(2);
});

it('al ritorno dal Ladro il Guerriero può scegliere di nuovo Forza', () => {
    const vuoto = createEmptyCharacter();
    const c = prepareCharacterUpdate({ ...vuoto, classId: getClassIdByName('Fighter')!,
        abilityBoosts: { ...vuoto.abilityBoosts, class: 'str' } });
    const cambio = cambioFonte(c, c.feats.find(f => f.featId === 'shield-block')!)!;
    const via = prepareCharacterUpdate(cambio.via(c)!);
    const torna = prepareCharacterUpdate(cambio.torna(via));
    expect(via.abilityBoosts.class).toBe('dex');
    expect(torna.abilityBoosts.class).toBe('str');
    expect(torna.classKeyAbility).toBe(c.classKeyAbility);
    expect(torna.abilityScores).toEqual(c.abilityScores);
});

it('chiudere la domanda non spezza il riferimento tra Dedizione e Robustezza', () => {
    const prima = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!,
        deityId: 'deity-pharasma', classSpecializationId: 'doctrine_battle_creed', level: 2,
        manualSkillTraining: ['Acrobatics', 'Athletics'] });
    const i = prima.feats.findIndex(f => f.featId === 'battle-harbinger-dedication');
    const domanda = getFeatPlanChoices(prima, enLabels, i).find(b => b.id.endsWith('-grantPick_0'))!;
    const dopo = prepareCharacterUpdate(domanda.select(prima, 'Arcana'));
    const esito = annullaAlPasso({ passi: [{ prima, dopo, azione: { a: 'sostituzioni', livello: 2, copia: 0,
        nome: 'Battle Harbinger Dedication', minime: 1, riservate: [] } }] });
    expect(esito.provati.condizionale).toBeGreaterThan(0);
    expect(esito.errori.filter(e => e.startsWith('condizionale'))).toEqual([]);
});

it('la Dedizione dormiente conserva la concessione e la sua identità', () => {
    const prima = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!,
        deityId: 'deity-pharasma', classSpecializationId: 'doctrine_battle_creed', level: 1 });
    const dopo = prepareCharacterUpdate({ ...prima, level: 2 });
    const [passo] = [...cambi({ prima, dopo, azione: { a: 'livello', livello: 2 } }, () => {})!];
    const c = prepareCharacterUpdate(passo.trovata!);
    expect(c.feats.some(f => f.featId === 'toughness')).toBe(true);
    expect(passo.eseguito(c)).toBe(true);
    expect(confronta(c, prima, passo.dormiente)).toEqual([]);
    expect(passo.eseguito({ ...c, feats: c.feats.filter(f => f.featId !== 'toughness') })).toBe(false);
    expect(passo.eseguito({ ...c, feats: c.feats.map(f => f.featId === 'toughness' ? { ...f, grantedBy: 'altro' } : f) })).toBe(false);
});

it('il Credo perde i ranghi bassi al 5° e si ferma ai ranghi 8 e 9', () => {
    const posti = (l: number) => [1, 2, 3, 8, 9, 10].map(r => slotCredo(l, r));
    expect(posti(3)).toEqual([2, 1, 0, 0, 0, 0]);
    expect(posti(5)).toEqual([0, 2, 2, 0, 0, 0]);
    expect(posti(20)).toEqual([0, 0, 0, 2, 2, 0]);
});

it('il talento temporaneo può spegnersi solo perdendo il requisito e conservando la scelta', () => {
    for (const slug of ['slam-down', 'disarming-stance']) {
        const talento = getFeatById(slug)!;
        const featId = talento.rawId!;
        const voce = { featId, level: 9, source: 'bonus' as const, grantedBy: 'combat-flexibility' };
        const via = { ...createEmptyCharacter(), skills: [{ name: 'Athletics', ability: 'str' as const, proficiency: 'untrained' as const }], fighterFlexibility: {
            temporaryFeats: [{ featId: slug, level: talento.level, sourceDate: '2026-01-01' }], lastUpdateDate: '2026-01-01' } };
        const c = { ...via, skills: via.skills.map(s => s.name === 'Athletics' ? { ...s, proficiency: 'trained' as const } : s) };
        expect(talentoSospeso(c, via, voce)).toBe(true);
        expect(talentoSospeso(c, c, voce)).toBe(false);
        expect(talentoSospeso(c, { ...via, fighterFlexibility: undefined }, voce)).toBe(false);
    }
});

it('l’abilità sostitutiva libera offre anche Lore e non ripropone le abilità già addestrate', () => {
    const c = createEmptyCharacter();
    const elenco = ['acrobatics', 'athletics'];
    const escluse = [...elenco, 'arcana'];
    c.skills = ABILITA.map(name => ({ name, ability: 'int', proficiency: escluse.includes(name) ? 'trained' : 'untrained' }));
    const menu = (nomi: string[]) => ({ value: 'Arcana', options: nomi.map(value => ({ value, label: value })) });
    const offerte = c.skills.map(s => s.name).filter(n => !elenco.includes(n.toLowerCase()));
    expect(altreAbilita(c, elenco, menu([...offerte, 'Lore']), true)).toBe(true);
    expect(altreAbilita(c, elenco, menu(offerte), true)).toBe(false);
    expect(altreAbilita(c, elenco, menu([...offerte, 'Lore', 'Athletics']), true)).toBe(false);
});

it('Ondata dell’Arma alza solo il tiro della copia selezionata', () => {
    const c = equipaggia(createEmptyCharacter(), 'arma', 'Shortsword');
    const def = withWeaponOptions(getEffectByName('Weapon Surge')!, c, 'en', 'Missing weapon');
    const nome = 'effetto/' + def.id;
    const choices = normalizeEffectChoices(def, undefined);
    const pg = prepareCharacterUpdate(activateEffect(c, createActiveEffect(def, nome, { choices })));
    const r = new Risultato();
    const base = misuraSituazione(c, 'base', r, [], false), dopo = misuraSituazione(pg, nome, r, [], false);
    const k = verificaOndata(nome, c, choices.spellEffectWeaponSurge, base, dopo, r)!;
    verificaSelettori(nome, c, pg, base, dopo, r, new Set([k]));
    const benedetto = { ...c, buffs: [...c.buffs, { id: 'benedizione', name: 'Bless', type: 'status' as const,
        selector: 'attack' as const, bonus: 1, source: 'Bless' }] };
    verificaOndata(nome, benedetto, choices.spellEffectWeaponSurge, dopo, dopo, r);
    expect(r.scarti()).toEqual([]);
    verificaOndata(nome, c, choices.spellEffectWeaponSurge, base, base, r);
    expect(r.scarti().join()).toContain(k);
    const altro = Object.keys(base).find(x => x.startsWith('attack:fist'))!;
    verificaSelettori(nome, c, pg, base, { ...dopo, [altro]: base[altro] + 1 }, r, new Set([k]));
    expect(r.scarti().join()).toContain(altro);
});

it('solo il retaggio guerriero aumenta il dado del pugno degli Jotunborn', () => {
    expect(faccePugno('Warrior Jotunborn')).toBe(6);
    expect(faccePugno('Weaver Jotunborn')).toBe(4);
    const r = new Risultato();
    verificaPugno(r, 'pugno', '1d6', '+8/+4/+0', 8, 4, 'Warrior Jotunborn');
    expect(r.scarti()).toEqual([]);
    verificaPugno(r, 'pugno', '1d4', '+8/+4/+0', 8, 4, 'Warrior Jotunborn');
    expect(r.scarti().join()).toContain('dadi');
});

it('il talento condizionato è offerto anche prendendo Robustezza al primo livello', () => {
    const esito = sottocaselleDeiDati(f => f.id === 'battle-harbinger-dedication');
    expect(esito.errori).toEqual([]);
    expect(esito.provati.talenti).toBe(1);
}, 60000);

it('pugno agile, penalità e bonus agli attacchi rispettano il livello di presa', () => {
    const talenti = [{ slug: 'agile-grace', livello: 16 }, { slug: 'eternal-blessing', livello: 17 }];
    expect(passoMAP(true, talenti, 15)).toBe(4);
    expect(passoMAP(false, talenti, 16)).toBe(5);
    expect(bonusAttacco(talenti, 16)).toBe(0);
    expect(bonusAttacco(talenti, 17)).toBe(1);
    const r = new Risultato();
    verificaPugno(r, 'pugno', '1d4', '+25/+22/+19', 25, passoMAP(true, talenti, 16));
    expect(r.scarti()).toEqual([]);
    verificaPugno(r, 'pugno', '1d4', '+25/+21/+17', 25, passoMAP(true, talenti, 16));
    expect(r.scarti().join()).toContain('MAP');
});

it('la seconda scelta del gruppo sostituisce la prima al 13°, il grado comune la raggiunge al 19°', () => {
    const a = [{ a: 'scelta classe', tipo: 'fighterWeaponGroup', valore: 'bow', livello: 5 },
        { a: 'scelta classe', tipo: 'fighterWeaponLegend', valore: 'brawling', livello: 13 }] as const;
    expect(gradoPugno([...a], 12, 2)).toBe(2);
    expect(gradoPugno([...a], 13, 3)).toBe(4);
    expect(gradoPugno([...a], 19, 4)).toBe(4);
    expect(gradoPugno([{ ...a[0], valore: 'brawling' }, { ...a[1], valore: 'bow' }], 13, 3)).toBe(3);
});

it('retaggio sulle radici e ricordi di vite passate restano distinti dai gradi di competenza', () => {
    expect(pfStirpe('Root Leshy', 8)).toBe(10);
    expect(pfStirpe('New Moon Sarangay', 8)).toBe(10);
    expect(pfStirpe('Leaf Leshy', 8)).toBe(8);
    expect(ricordi('Samsaran', 0)).toBe(1);
    expect(ricordi('Samsaran', 1)).toBe(0);
    expect(ricordi('Human', 0)).toBe(0);
});

it('portata piccolissima e Parare da Dedizione compongono i tratti del Colpo', () => {
    const lancia = armaDaiDati('longspear');
    expect(trattiAttesi(lancia, 0, true)).toBe('parry reach-5');
    expect(trattiAttesi(lancia, 0, true, 'sprite')).toBe('magical parry reach-5');
    expect(trattiAttesi(lancia, 5, false)).toBe('reach-10');
    expect(trattiAttesi(armaDaiDati('mace'), 0, true)).toBe('reach-0 shove');
    expect(trattiAttesi(armaDaiDati('shortbow'), 0, true)).not.toContain('reach');
});

it('Deadly Grace e la precisione di classe guardano i tratti dell’arma', () => {
    expect(trattiAttesi(armaDaiDati('dagger'), 5, false, undefined, true)).toContain('deadly-d8');
    expect(trattiAttesi(armaDaiDati('rapier'), 5, false, undefined, true)).toBe(trattiAttesi(armaDaiDati('rapier'), 5, false));
    for (const arma of ['mace', 'shortbow']) expect(trattiAttesi(armaDaiDati(arma), 5, false, undefined, true)).not.toContain('deadly-d8');
    const colpoPreciso = { preciseStrike: { strike: 3, finisher: '3d6' } };
    expect(precisioneDiClasse(colpoPreciso, armaDaiDati('dagger'))).toBe('+3');
    expect(precisioneDiClasse(colpoPreciso, armaDaiDati('mace'))).toBeUndefined();
    expect(precisioneDiClasse({}, armaDaiDati('dagger'))).toBeUndefined();
});

it('il grado del Tiratore vale per armi da fuoco e balestre, non per le altre armi della categoria', () => {
    const stato = { firearmsAndCrossbows: { simple: 2, martial: 2, advanced: 1, criticalSpecialization: false } } as const;
    expect(gradoDiClasse(stato, armaDaiDati('crossbow'))).toBe(2);
    expect(gradoDiClasse(stato, armaDaiDati('flintlock-pistol'))).toBe(2);
    expect(gradoDiClasse(stato, armaDaiDati('dagger'))).toBe(0);
    expect(gradoDiClasse({}, armaDaiDati('crossbow'))).toBe(0);
});

it('titolo nel richiamo bibliografico e campagna organizzata conservano il controllo del testo circostante', () => {
    expect(senzaTitoli('Afferrare (Monster Core 359) Jaws')).toContain('Jaws');
    expect(senzaTitoli('Afferrare (Monster Core 359)')).not.toContain('Monster Core');
    expect(senzaTitoli('Monster Core e Pathfinder Society')).toBe('Monster Core e Pathfinder Society');
    expect(senzaTitoli('campagna organizzata Pathfinder Society')).toBe('campagna organizzata');
    expect(senzaOmografi('difese innate e innate spells, zone remote e remote control')).toBe('difese e innate spells, zone e remote control');
    expect(senzaOmografi('lunghe code prensili e code, Create dopo essere Create')).toBe('lunghe prensili e code, Create dopo essere');
    expect(senzaOmografi('carisma da star, Light Blindness')).toContain('Light Blindness');
});

it('il pannello può esporre lo stesso bonus in due condizioni alternative, non due volte nella stessa', () => {
    const featId = 'ZcKW5n7F0oAqRw5o';
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 9, feats: [{ featId, level: 9, source: 'ancestry' }] });
    const gruppi = groupsForPanel(collectSituationalEffects(c).groups);
    const coppia = gruppi.filter(g => g.effects.some(x => x.id.includes(featId)));
    expect(coppia).toHaveLength(2);
    const [prima, seconda] = coppia;
    const e = seconda.effects.find(x => x.id.includes(featId))!;
    expect(alternativa(seconda.toggle, e, gruppi)).toBe(true);
    expect(alternativa(seconda.toggle, e, [prima, { ...seconda, effects: [e, e] }])).toBe(false);
    const r = new Risultato();
    for (const cond of ['wounded', 'persistent-damage']) {
        verificaPenalita('condizione/' + cond, { fortitude: 12 }, { fortitude: 14 }, r, c);
    }
    expect(r.scarti()).toEqual([]);
    verificaPenalita('condizione/wounded', { fortitude: 12 }, { fortitude: 12 }, r, c);
    expect(r.scarti().join()).toContain('fortitude');
});

it('Volontà contro controllo rimane una spunta, la sospensione di Benedizione raggiunge anche la magia', () => {
    const r = new Risultato();
    controllaEffetto('non morto', '+2 status to Will saves against being controlled', { will: 20 }, { will: 20, 'contro:will:controlled': 2 }, r);
    const base = { spellAttack: 26, 'attack:fist': 26 };
    controllaEffetto('sospendi', '-1 status to attack rolls', base, { spellAttack: 25, 'attack:fist': 25 }, r);
    expect(r.scarti()).toEqual([]);
    controllaEffetto('sospendi', '-1 status to attack rolls', base, { spellAttack: 26, 'attack:fist': 25 }, r);
    expect(r.scarti().join()).toContain('spellAttack');
});

it('la provenienza distingue la proiezione dal bonus salvato anche a parità di nome', () => {
    const b = { id: 'feat:a:ac', name: 'A', selector: 'ac', type: 'circumstance', bonus: 1, source: 'feat:A' } as const;
    expect(daTalento(b)).toBe(true);
    expect(daTalento({ ...b, source: 'effect:A' })).toBe(false);
    expect(daTalento({ ...b, id: 'banco-bonus' })).toBe(false);
});

it('Paragon’s Guard richiede lo scudo e gli dà la CA anche senza premere Alza', () => {
    const scudo = getShields().find(s => s.name === 'Steel Shield')!;
    const c = prepareCharacterUpdate(createEmptyCharacter());
    const carta = createActiveEffect(getEffectByName("Paragon's Guard")!, 'guardia');
    expect(activateEffect(c, carta).activeEffects ?? []).toHaveLength(0);
    const con = prepareCharacterUpdate({ ...c, equippedShield: scudo.id, shieldState: { raised: false, currentHp: scudo.maxHp } });
    expect(misura(prepareCharacterUpdate(activateEffect(con, carta))).ac - misura(con).ac).toBe(scudo.acBonus);
});

it('Emblazon Armament distingue le due istanze e lascia fermo il Pugno', () => {
    const scudo = getShields().find(s => s.name === 'Steel Shield')!;
    const aggiunta = buyDefenseCopy(equipaggia(createEmptyCharacter(), 'arma', 'Shortsword'), scudo, 'shield', false)!;
    const c = aggiunta.character;
    const def = withWeaponOptions(getEffectByName('Emblazon Armament')!, c, 'en', 'Missing weapon');
    const attiva = (item: string) => {
        const choices = normalizeEffectChoices(def, item === 'shield' ? { weapon: aggiunta.entryKey } : undefined);
        return prepareCharacterUpdate(activateEffect(c, createActiveEffect(def, 'simbolo', { choices })));
    };
    const difesa = attiva('shield'), attacco = attiva('weapon');
    const copia = { instanceId: aggiunta.entryKey };
    expect(effectShieldHardness(difesa, copia)).toBe(1);
    expect(effectShieldHardness(attacco, copia)).toBe(0);
    const base = misura(c), armato = misura(attacco);
    const id = attacco.activeEffects!.find(x => x.id === 'simbolo')!.choices!.weapon;
    expect(armato['damage:' + id] - base['damage:' + id]).toBe(1);
    const pugno = Object.keys(base).find(k => k.startsWith('damage:fist-'))!;
    expect(armato[pugno] - base[pugno]).toBe(0);
});
