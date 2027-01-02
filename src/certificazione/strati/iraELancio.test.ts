// Solo menu e lettori su oggetti minimi, senza costruzione né ricalcolo di PG.
import { expect, it } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter } from '../../types/character';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { ensureFuryBonusFeat } from '../../utils/barbarianFuryFeat';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getSorcererGiftSpells, getSorcererBloodlineFocusSpells } from '../../utils/sorcererBloodlineSpells';
import { caricaAtteso } from '../atteso.schema';
import { sceltaIstinto } from '../banco/istinto';
import { enLabels } from './scelte';
import { Risultato } from './numeri';
import { verificaIra } from './iraELancio';

function menu(classe: string) {
    const base = { ...createEmptyCharacter(), classId: getClassIdByName(classe)! };
    const voci = getFeaturePlanChoices(base, enLabels).find(x => x.id === 'classSpecialization')!.options;
    return (nome: string) => ({ ...base, classSpecializationId: voci.find(o => o.label === nome)!.value });
}

it('30 combinazioni nel menu reale, doni per rango e focalizzati anche senza il talento intermedio', () => {
    const linea = menu('Sorcerer');
    const t = caricaAtteso().classi.sorcerer;
    const casi = new Set<string>();
    for (const s of t.subclasses) {
        const c = linea(s.name.replace(/^Bloodline: /, ''));
        const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === 'sorcerer-exemplar');
        const opzioni = s.tradition === 'exemplar' ? ['arcane', 'divine', 'occult', 'primal'] : Object.keys(s.variants ?? {});
        expect(box?.options.map(x => x.value).sort() ?? [], s.name).toEqual(opzioni.sort());
        for (const valore of opzioni.length ? opzioni : ['']) {
            const pg = valore ? box!.select(c, valore) : c;
            expect(pg.sorcererExemplar ?? '').toBe(valore);
            const caso = s.name + '/' + valore;
            casi.add(caso);
            const doni = s.grants.filter(g => g.type === 'repertoireSpell' && (!g.when || g.when === valore));
            for (let level = 1; level <= 20; level++) {
                const elenco = getSorcererGiftSpells({ ...pg, level }).map(x => x.rank + '/' + x.spellId);
                expect(elenco.sort(), caso + ' L' + level).toEqual(doni.filter(g => g.level <= level).map(g => g.rank + '/' + g.id).sort());
            }
        }
        const avanzato = 'advanced-bloodline', superiore = 'greater-bloodline';
        for (const presi of [[], [avanzato], [superiore], [avanzato, superiore]]) {
            const feats = presi.map(featId => ({ featId, source: 'class' as const, level: featId === avanzato ? 6 : 10 }));
            for (const level of [1, 5, 6, 9, 10, 20]) {
                const attesi = s.grants.filter(g => g.type === 'focusSpell' && g.level <= level && (!g.when || presi.includes(g.when)));
                expect(getSorcererBloodlineFocusSpells({ ...c, feats, level }).sort(), s.name + ' L' + level).toEqual(attesi.map(g => g.id).sort());
            }
        }
    }
    expect(casi.size).toBe(30);
});

it('Furia ha un solo bonus, la copia futura non toglie quella attuale e la collisione non duplica', () => {
    const base = menu('Barbarian')('Fury Instinct');
    expect(ensureFuryBonusFeat(base).feats).toEqual([]);
    const c = sceltaIstinto(base, 'furyFeat', 'sudden-charge')!;
    const manuale = { level: 2, featId: 'sudden-charge', source: 'class' as const, slotType: 'class' as const };
    const con = ensureFuryBonusFeat({ ...c, feats: [manuale] });
    expect(con.feats.filter(f => f.grantedBy === 'instinct:fury')).toHaveLength(1);
    const senza = ensureFuryBonusFeat({ ...con, level: 2 });
    // La scheda può conservare entrambe le righe. Una sola può dare effetti.
    expect(senza.feats).toContainEqual(manuale);
    expect(getEffectiveFeats(senza).filter(f => f.featId === manuale.featId)).toHaveLength(1);
    expect(ensureFuryBonusFeat({ ...senza, level: 1 }).feats).toEqual(con.feats);
    expect(ensureFuryBonusFeat({ ...con, classSpecializationId: undefined }).feats).toEqual([manuale]);
});

it('Ira prima, alla soglia e al ritorno, danno ordinario e potenziato e mutazione della tabella', () => {
    const istinto = menu('Barbarian');
    const t = caricaAtteso().classi.barbarian;
    for (const s of t.subclasses) {
        const base = istinto(s.name);
        const c = s.slug === 'elemental-instinct' ? sceltaIstinto(base, 'elementalElement', 'water/cold')!
            : s.slug === 'dragon-instinct' ? sceltaIstinto(base, 'dragonType', 'diabolic')! : base;
        const livelli = [1, 6, 7, 8, 9, 14, 15, 16, 17, 20, 1];
        if (s.slug === 'bloodrager') {
            c.feats = [{ featId: 'bloodrager-dedication', source: 'class', level: 2 }];
            c.spellcasting = { archetypeCasting: 'Bloodrager Archetype', knownSpells: [getSpells().find(x => x.name === 'Ignition')!.id] } as typeof c.spellcasting;
        }
        for (const level of livelli) {
            const r = new Risultato();
            verificaIra({ ...c, level }, s, t, r);
            expect(r.rossi, s.name + ' L' + level).toEqual([]);
        }
        const errata = { ...s, rage: { ...s.rage!, damage: { ...s.rage!.damage, 7: 100 } } };
        const r = new Risultato();
        verificaIra({ ...c, level: 7 }, errata, t, r);
        expect(r.rossi.some(x => x.includes('mischia')), s.name).toBe(true);
    }
});
