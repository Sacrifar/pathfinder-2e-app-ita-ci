import { fontiEffetti } from './fontiEffetti';
import { expect, it, vi } from 'vitest';
import { getConditions } from '../../data/pf2e-loader';
import * as archivio from '../../data/gameDataStore';
import { getEffectLibrary, type EffectRule } from '../../data/effectLibrary';
import { esitiEffetti } from './esitiEffetti';
import { grezzi, type Grezzo } from '../dati/grezzi';
import { verifica } from './noti';

// Estende conditionRules.test.ts al multinsieme esatto. hp e str-damage hanno lettori
// dedicati (PF e danno di Forza), non sono penalità generali alle prove.
const alias = new Map(Object.entries({
    'all-speeds': 'speed', 'attack-roll': 'attack', 'skill-check': 'skill',
}));
const domini = new Set(`ac all all-speeds attack attack-roll perception saving-throw skill-check reflex
    dex-based str-based con-based int-based wis-based cha-based hp str-damage
    acrobatics arcana athletics crafting deception diplomacy intimidation medicine nature occultism
    performance religion society stealth survival thievery burrow climb damage damage-received darkvision
    dex-attack echolocation fly fly-speed fortitude fortitude-dc greater-darkvision horns-damage initiative
    int-skill-check land-speed lore-skill-check low-light-vision melee-damage melee-strike-damage motion-sense
    inline-damage attack-damage spell-damage pd-recovery-check ranged-attack-roll reflex-dc scent speed spell-dc spiritsense strike-attack-roll
    strike-damage swim tremorsense unarmed-attack-roll will wis-skill-check`.split(/\s+/));

function selettori(r: EffectRule, fonte: boolean, id: string, scarti: string[]): string[] {
    const plurale = r.selectors !== undefined;
    if (plurale && r.selector !== undefined) {
        scarti.push(id + ' ' + r.key + ' ambiguo, presenti sia selector sia selectors');
        return [];
    }
    const campo = plurale ? r.selectors : r.selector;
    if (campo === undefined && r.key !== 'FlatModifier') {
        return ['TempHP', 'Resistance', 'Weakness', 'FastHealing', 'LoseHitPoints', 'DexterityModifierCap',
            'ActiveEffectLike', 'ItemAlteration'].includes(String(r.key)) ? [JSON.stringify(r.path ?? '-')] : [];
    }
    // Anche selectors può contenere una stringa singola (Disarm, Prey Mutagen).
    const valori: unknown[] = Array.isArray(campo) ? campo : [campo];
    if (!valori.length || !valori.every((s): s is string => typeof s === 'string' && s.trim().length > 0)) {
        scarti.push(id + ' selettore assente o non valido per ' + r.key);
        return [];
    }
    if (fonte) for (const s of valori) {
        if (!domini.has(s) && !/^\{item\|(?:id|flags\.pf2e\.rulesSelections\.\w+)\}(?:-attack(?:-roll)?|-damage)?$/.test(s))
            scarti.push(id + ' selettore sconosciuto ' + s);
    }
    // Le alterazioni con selectors hanno una sola firma per l'intero gruppo.
    return plurale && r.key !== 'FlatModifier' ? [JSON.stringify(valori)] : valori;
}

function confronto(voce: Grezzo, ottenute: EffectRule[], id = voce.file) {
    const scarti: string[] = [];
    const condizioni = voce.type === 'condition';
    const attese = (voce.system.rules ?? []) as EffectRule[];
    function firma(regole: EffectRule[], fonte: boolean) {
        return regole.flatMap(r => {
            if (r.key === 'Note' || r.key === 'StrikeNote') return [];
            if (condizioni && fonte && r.key !== 'FlatModifier') return [];
            const tipo = JSON.stringify(r.type ?? 'untyped');
            return selettori(r, fonte, id, scarti).map(s => {
                const nome = condizioni && fonte ? alias.get(s) ?? s : s;
                return (condizioni ? 'FlatModifier' : r.key) + ' ' + tipo + ' ' + nome;
            });
        });
    }
    const lette = firma(ottenute, false);
    for (const regola of firma(attese, true)) {
        const i = lette.indexOf(regola);
        if (i < 0) scarti.push(id + ' manca ' + regola);
        else lette.splice(i, 1);
    }
    return [...scarti, ...lette.map(r => id + ' in più ' + r)];
}

it('conserva tipo e destinazioni dei modificatori delle condizioni e della libreria', async () => {
    const condizioni = getConditions();
    const effetti = getEffectLibrary();
    const scarti: string[] = [];
    for (const voce of grezzi('conditions')) {
        const c = condizioni.find(c => c.name === voce.name);
        if (!c) throw new Error(voce.file);
        scarti.push(...confronto(voce, c.rules.map(r => ({ ...r, key: 'FlatModifier' }))));
    }
    const fonti = fontiEffetti();
    const mancanti = fonti.map(f => f.id + ' ' + f.titolo);
    const modifiche: string[] = [];
    const visti = new Set<string>();
    for (const { id, name } of effetti) {
        const voce = id + ' ' + name;
        const i = mancanti.indexOf(voce);
        if (i < 0) modifiche.push('Aggiunto ' + voce);
        else mancanti.splice(i, 1);
        if (visti.has(id)) modifiche.push('ID duplicato ' + voce);
        visti.add(id);
    }
    for (const voce of mancanti) modifiche.push('Rimosso ' + voce);
    if (modifiche.length) throw new Error([...modifiche.sort(),
        'Verificare la fonte grezza e poi aggiornare fontiEffetti.ts se il cambiamento è voluto.'].join('\n'));
    for (const { voce, id } of fonti) {
        const effetto = effetti.find(e => e.id === id)!;
        const differenze = confronto(voce, effetto.rules, id).map(d => d.slice(id.length + 1));
        if (differenze.length) scarti.push(id + ' ' + differenze.sort().join(' | '));
    }

    // Il selettore ignoto deve emergere nel confronto e non trasformarsi in tutti i TS nel loader.
    const base = grezzi('conditions').find(v => v.file === 'encumbered')!;
    const falso = { ...base, system: { ...base.system, rules: [
        { key: 'FlatModifier', selector: ['fake-save-check', 'all-speeds'], value: -10 },
    ] } };
    // Un'istanza del solo loader con la propria cache. Nessun reset dei moduli
    // del worker e nessuna scrittura nello store condiviso.
    const copia = await vi.importActual<typeof import('../../data/pf2e-loader')>('../../data/pf2e-loader.ts?selettore');
    const dati = archivio.getGameData('prova');
    const spia = vi.spyOn(archivio, 'getGameData').mockReturnValue({ ...dati, conditions: { prova: { default: falso } } });
    try {
        expect(copia.getConditions().map(c => c.rules)).toEqual([[{ type: 'untyped', selector: 'speed', value: -10 }]]);
    } finally { spia.mockRestore(); }
    const guasto = confronto(falso, [{ key: 'FlatModifier', type: 'status', selector: 'saving-throw' }]);
    expect(guasto).toContain('encumbered manca FlatModifier "untyped" speed');
    const bless = fonti.find(f => f.titolo === 'Bless')!;
    const regole = bless.voce.system.rules as EffectRule[];
    const extra = { key: 'FlatModifier', type: 'item', value: 2, selectors: ['ac'] };
    expect(confronto(bless.voce, [...regole, extra], bless.id)).toEqual([bless.id + ' in più FlatModifier "item" ac']);
    expect(confronto(bless.voce, [...regole, { ...extra, selector: [] }], bless.id)).toEqual([
        bless.id + ' FlatModifier ambiguo, presenti sia selector sia selectors',
    ]);
    expect(() => verifica('regole', [...scarti, ...guasto])).toThrow('selettore sconosciuto fake-save-check');
    verifica('regole', scarti);
    verifica('esiti', esitiEffetti());
}, 60_000);
