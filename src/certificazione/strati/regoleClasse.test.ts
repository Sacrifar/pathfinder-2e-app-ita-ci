import { expect, it } from 'vitest';
import { createEmptyCharacter } from '../../types/character';
import { getShields } from '../../data';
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
import { senzaTitoli } from './scheda';
import { alternativa, controllaEffetto, verificaPenalita } from './situazioni';
import { armaDaiDati } from '../oracolo/oggetti';
import { trattiAttesi } from '../contratti/oggetti';
import { sottocaselleDeiDati } from '../contratti/offerta';
import { misura, Risultato, verificaPugno } from './numeri';
import { bonusAttacco, gradoPugno, passoMAP, pfStirpe, ricordi } from './regoleClasse';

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
    expect(pfStirpe('Leaf Leshy', 8)).toBe(8);
    expect(ricordi('Samsaran', 0)).toBe(1);
    expect(ricordi('Samsaran', 1)).toBe(0);
    expect(ricordi('Human', 0)).toBe(0);
});

it('portata piccolissima e Parare da Dedizione compongono i tratti del Colpo', () => {
    const lancia = armaDaiDati('longspear');
    expect(trattiAttesi(lancia, 0, true)).toBe('parry reach-5');
    expect(trattiAttesi(lancia, 5, false)).toBe('reach-10');
    expect(trattiAttesi(armaDaiDati('mace'), 0, true)).toBe('reach-0 shove');
    expect(trattiAttesi(armaDaiDati('shortbow'), 0, true)).not.toContain('reach');
});

it('titolo nel richiamo bibliografico e campagna organizzata conservano il controllo del testo circostante', () => {
    expect(senzaTitoli('Afferrare (Monster Core 359) Jaws')).toContain('Jaws');
    expect(senzaTitoli('Afferrare (Monster Core 359)')).not.toContain('Monster Core');
    expect(senzaTitoli('Monster Core e Pathfinder Society')).toBe('Monster Core e Pathfinder Society');
    expect(senzaTitoli('campagna organizzata Pathfinder Society')).toBe('campagna organizzata');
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
