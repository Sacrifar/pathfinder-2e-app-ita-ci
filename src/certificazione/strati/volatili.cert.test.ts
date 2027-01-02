import { expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getPsychicArchetype } from '../../utils/psychicArchetype';
import { senzaVolatili, VOLATILI } from './volatili';
import { perApertura } from './volatiliJson';

function esempio(n: number) {
    const pg = createEmptyCharacter();
    pg.feats = [
        { featId: 'prima', source: 'class', level: 2, planChoiceId: 'prima:class:2:' + n },
        { featId: 'seconda', source: 'class', level: 4, planChoiceId: 'seconda:class:4:' + (n + 1) },
        { featId: 'figlia', source: 'bonus', level: 2, choiceParentId: 'prima:class:2:' + n, grantedBy: 'prima', choices: ['a','b'] },
    ];
    pg.equipment = [{ id: 'armor', instanceId: 'a' + n }, { id: 'armor', instanceId: 'b' + n }] as Character['equipment'];
    pg.equippedArmorInstanceId = 'a' + n;
    pg.grantedItemLedger = { prima: 'a' + n };
    pg.pets = [{ id: 'pet' + n, name: 'Fido' }] as Character['pets'];
    return pg;
}

it('riconosce istanze diverse senza mutare i dati o perdere i riferimenti', () => {
    const a = esempio(0), b = esempio(3);
    const prima = JSON.stringify(a);
    expect(Object.keys(VOLATILI)).toHaveLength(18);
    expect(senzaVolatili(a)).toEqual(senzaVolatili(b));
    expect(JSON.stringify(a)).toBe(prima);
    b.feats[2].choiceParentId = b.feats[1].planChoiceId;
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
});

it('attraverso l’apertura l’id del talento dentro un bonus o una difesa vale quanto il suo slug, il resto no', () => {
    const con = (id: string, altro: object = {}) => perApertura({ ...createEmptyCharacter(), id: 'x',
        buffs: [{ id: `feat:${id}:initiative`, name: 'A', bonus: 1, type: 'status', selector: 'initiative' }],
        resistances: [{ id: `derived:feat:${id}:Resistance:fire`, type: 'fire', value: 3, origin: 'derived' }], ...altro } as unknown as Character,
    x => x === '3fLf' ? 'blast-resistance' : x);
    expect(con('3fLf')).toEqual(con('blast-resistance'));
    expect(con('3fLf')).not.toEqual(con('altro-talento'));
    // Tipo, valore e fonti che non sono talenti restano nel confronto
    const difesa = (id: string, value = 3) => ({ resistances: [{ id, type: 'fire', value, origin: 'derived' }] });
    expect(con('3fLf', difesa('derived:feat:3fLf:Resistance:fire', 4))).not.toEqual(con('3fLf'));
    expect(con('3fLf', difesa('derived:heritage:3fLf:Resistance:fire'))).not.toEqual(con('3fLf', difesa('derived:heritage:blast-resistance:Resistance:fire')));
});

it('due costruzioni dello Psichico differiscono solo per l’orario ISO della dedizione', () => {
    function costruisci(ora: string) {
        vi.setSystemTime(new Date(ora));
        const pg = esempio(0);
        pg.psychicArchetype = getPsychicArchetype(pg);
        expect(pg.psychicArchetype.lastUpdated).toBe(ora);
        return pg;
    }
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
        const a = costruisci('2026-12-18T16:11:42.494Z');
        const b = costruisci('2026-12-18T16:13:37.375Z');
        const atteso = senzaVolatili(a);
        expect(senzaVolatili(b)).toEqual(atteso);
        expect(b.psychicArchetype!.lastUpdated).toBe('2026-12-18T16:13:37.375Z');
        b.psychicArchetype!.selectedPsiCantrips.push('altro');
        expect(senzaVolatili(b)).not.toEqual(atteso);
        b.psychicArchetype!.selectedPsiCantrips.pop();
        const altroA = { ...a, altro: { lastUpdated: a.psychicArchetype!.lastUpdated } };
        const altroB = { ...b, altro: { lastUpdated: b.psychicArchetype!.lastUpdated } };
        expect(senzaVolatili(altroB)).not.toEqual(senzaVolatili(altroA));
        delete b.psychicArchetype!.lastUpdated;
        expect(() => senzaVolatili(b)).toThrow('psychicArchetype.lastUpdated');
        for (const data of ['ieri', '2026-02-30T00:00:00.000Z', '2026-12-18']) {
            b.psychicArchetype!.lastUpdated = data;
            expect(() => senzaVolatili(b)).toThrow('psychicArchetype.lastUpdated');
        }
    } finally { vi.useRealTimers(); }
});

it('la flessibilità conserva data, ordine, talenti e livelli ma non gli istanti di scrittura', () => {
    const prepara = (ora: string) => ({ ...esempio(1), fighterFlexibility: {
        lastUpdateDate: ora, temporaryFeats: ['a', 'b'].map(featId => ({ featId, level: 2, sourceDate: ora })),
    } });
    const prima = senzaVolatili(prepara('2026-12-30T01:00:00.000Z'));
    const pg = prepara('2026-12-30T23:59:59.999Z');
    expect(senzaVolatili(pg)).toEqual(prima);
    expect(pg.fighterFlexibility.lastUpdateDate).toContain('23:59');
    expect(senzaVolatili(prepara('2026-12-31T01:00:00.000Z'))).not.toEqual(prima);
    const giornaliera = (ora: string) => ({ ...esempio(1),
        wizardDailySpellshape: { selectedFeatId: 'reach-spell', maxFeatLevel: 2, lastPreparation: ora },
        wizardSpellbook: { spells: [{ spellId: 'fireball', rank: 3, source: 'learned' as const, dateAdded: ora }] },
    });
    const stesso = giornaliera('2026-12-30T01:00:00.000Z');
    const piuTardi = giornaliera('2026-12-30T23:59:59.999Z');
    expect(senzaVolatili(stesso)).toEqual(senzaVolatili(piuTardi));
    expect(senzaVolatili(stesso)).not.toEqual(senzaVolatili(giornaliera('2026-12-31T01:00:00.000Z')));
    piuTardi.wizardDailySpellshape.selectedFeatId = 'widen-spell';
    expect(senzaVolatili(stesso)).not.toEqual(senzaVolatili(piuTardi));
    const voci = pg.fighterFlexibility.temporaryFeats;
    voci.reverse();
    expect(senzaVolatili(pg)).not.toEqual(prima);
    voci.reverse();
    voci[0].level++;
    expect(senzaVolatili(pg)).not.toEqual(prima);
    voci[0].sourceDate = 'oggi';
    expect(() => senzaVolatili(pg)).toThrow('sourceDate');
});

it('conserva identificativi di gioco, ordine delle risposte, copie equipaggiate e campi nuovi', () => {
    const a = esempio(0);
    for (const cambia of [
        (c: Character) => c.feats[2].choices!.reverse(),
        (c: Character) => { c.equipment[0].id = 'altro'; },
        (c: Character) => { c.equippedArmorInstanceId = 'b0'; },
        (c: Character) => { c.grantedItemLedger!.prima = 'b0'; },
        (c: Character) => { c.pets![0].name = 'Altro'; },
        (c: Character) => Object.assign(c, { futuro: { id: 'presente' } }),
    ]) {
        const b = esempio(0);
        cambia(b);
        expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
    }
});

it('rifiuta due istanze con lo stesso identificativo', () => {
    const a = esempio(0);
    a.equipment[1].instanceId = a.equipment[0].instanceId;
    expect(() => senzaVolatili(a)).toThrow('duplicato');
});

it('23 collega le applicazioni e le armi designate alla copia esatta', () => {
    const conArma = (n: number) => {
        const c = esempio(n);
        c.equipment[1].affixedTo = 'a' + n;
        c.feats.push({ featId: 'signature-weapon', source: 'class', level: 2,
            choices: ['a' + n], choiceMap: { weapon: 'a' + n } });
        return c;
    };
    const a = conArma(0), b = conArma(1);
    expect(senzaVolatili(a)).toEqual(senzaVolatili(b));
    b.equipment[1].affixedTo = 'orfano';
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
    b.equipment[1].affixedTo = 'a1';
    b.feats[3].choiceMap!.weapon = 'b1';
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
});
