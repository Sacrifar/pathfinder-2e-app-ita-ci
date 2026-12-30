import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { getConditions } from '../../data/pf2e-loader';
import * as archivio from '../../data/gameDataStore';
import { getEffectLibrary, type EffectRule } from '../../data/effectLibrary';
import indice from '../../data/effect-library.json';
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

function selettori(r: EffectRule) {
    return (Array.isArray(r.selector) ? r.selector : [r.selector]).map(String);
}

function confronto(voce: Grezzo, ottenute: EffectRule[], id = voce.file) {
    const scarti: string[] = [];
    const condizioni = voce.type === 'condition';
    const attese = (voce.system.rules ?? []) as EffectRule[];
    function firma(regole: EffectRule[], fonte: boolean) {
        return regole.flatMap(r => {
            if (r.key === 'Note' || r.key === 'StrikeNote') return [];
            if (fonte && Array.isArray(r.selectors)) {
                for (const s of r.selectors) if (!domini.has(s) && !/^\{item\|flags\.pf2e\.rulesSelections\.\w+\}-damage$/.test(s))
                    scarti.push(id + ' selettore sconosciuto ' + s);
            }
            if (condizioni && fonte && r.key !== 'FlatModifier') return [];
            if (!condizioni && !r.selector && !r.selectors && !['TempHP', 'Resistance', 'Weakness',
                'FastHealing', 'LoseHitPoints', 'DexterityModifierCap', 'ActiveEffectLike', 'ItemAlteration'].includes(String(r.key))) return [];
            const tipo = JSON.stringify(r.type ?? 'untyped');
            if (r.key === 'FlatModifier' && !r.selector && !r.selectors) scarti.push(id + ' selettore assente');
            return selettori(r).flatMap(s => {
                if (fonte && s !== 'undefined' && !domini.has(s)
                    && !/^\{item\|(?:id|flags\.pf2e\.rulesSelections\.\w+)\}(?:-attack(?:-roll)?|-damage)?$/.test(s))
                    scarti.push(id + ' selettore sconosciuto ' + s);
                const nome = condizioni && fonte ? alias.get(s) ?? s : s;
                return [(condizioni ? 'FlatModifier' : r.key) + ' ' + tipo + ' ' + (nome === 'undefined' ? JSON.stringify(r.selectors ?? r.path ?? '-') : nome)];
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
    for (const { path, variant } of indice) {
        const voce: Grezzo = JSON.parse(readFileSync('src/data/pf2e/' + path, 'utf8'));
        const id = voce._id + (variant?.idSuffix ? ':' + variant.idSuffix : '');
        const effetto = effetti.find(e => e.id === id);
        if (!effetto) throw new Error(path);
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
    expect(() => verifica('regole', [...scarti, ...guasto])).toThrow('selettore sconosciuto fake-save-check');
    verifica('regole', scarti);
}, 60_000);
