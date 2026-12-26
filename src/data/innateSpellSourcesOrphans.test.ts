import { describe, it, expect } from 'vitest';
import { getSpells } from './pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createEmptyCharacter } from '../types';
import { CARAVAN_SIGNS } from './backgroundSigns';
import {
    INNATE_SPELL_SOURCES,
    ZODIAC_SPELLS,
    getInnateSpellSources,
    getInnateSpellsFromSource,
    type InnateSpellGrant,
} from './innateSpellSources';

/**
 * Ogni spellId dei registri innati (innateSpellSources*.ts, registrati nel registro unico) deve puntare a un
 * incantesimo caricato: un id sbagliato fa sparire l'incantesimo dalla sottotab "Incantesimi innati" senza errori.
 */
// LoadedSpell.id è già l'`_id` Foundry (pf2e-loader: transformSpell → id: raw._id); gli incantesimi non hanno rawId.
const knownSpellIds = new Set(getSpells().map(s => s.id));

/** Valori di scelta con cui provare le sorgenti il cui elenco di incantesimi è una funzione */
const FUNCTION_SOURCE_CHOICES = [...Object.keys(ZODIAC_SPELLS), ...Object.keys(CARAVAN_SIGNS), 'arcane-eye'];

function collectSpellIds(): Array<{ source: string; where: string; id: string }> {
    const out: Array<{ source: string; where: string; id: string }> = [];
    const push = (source: string, where: string, ids: Iterable<string | undefined>) => {
        for (const id of ids) if (id) out.push({ source, where, id });
    };
    const sources = { ...getInnateSpellSources(), ...INNATE_SPELL_SOURCES };
    for (const src of Object.values(sources)) {
        const label = `${src.name} (${src.id})`;
        const grants: InnateSpellGrant[] = [...(src.fixedSpells ?? [])];
        if (Array.isArray(src.spells)) {
            grants.push(...src.spells);
        } else if (typeof src.spells === 'function') {
            for (const choice of FUNCTION_SOURCE_CHOICES) grants.push(...src.spells(choice));
        }
        push(label, 'spells', grants.map(g => g.spellId));
        const selections = [
            ...(src.spellSelection ? [src.spellSelection] : []),
            ...(src.spellSelections ?? []),
        ];
        for (const sel of selections) {
            push(label, 'filter.spellIds', sel.filter?.spellIds ?? []);
            push(label, 'filter.excludeSpellIds', sel.filter?.excludeSpellIds ?? []);
        }
    }
    for (const [sign, grants] of Object.entries(ZODIAC_SPELLS)) {
        push(`ZODIAC_SPELLS.${sign}`, 'spells', grants.map(g => g.spellId));
    }
    return out;
}

describe('registri degli incantesimi innati: nessun spellId orfano', () => {
    it('ogni spellId / spellIds / excludeSpellIds esiste tra gli incantesimi caricati', () => {
        const entries = collectSpellIds();
        expect(entries.length).toBeGreaterThan(300);
        const orphans = entries.filter(e => !knownSpellIds.has(e.id));
        expect(orphans.map(o => `${o.source} [${o.where}]: ${o.id}`)).toEqual([]);
    });

    it('Elfo Veggente (seer-elf) e Felino Liminale ottengono Detect Magic (id reale gpzpAAAJ1Lza2JVl)', () => {
        for (const heritageId of ['jEtVesbqYcWGbBYk', '3F5ffk7cmnrBhPcT']) {
            const spells = getInnateSpellsFromSource(heritageId, 'heritage');
            expect(spells.map(s => s.spellId)).toEqual(['gpzpAAAJ1Lza2JVl']);
        }
    });

    it('Talos, Homing Drake e Ghost Bull Minotaur puntano a Detect Metal / Know the Way reali', () => {
        expect(getInnateSpellsFromSource('Ga7UEU186pjq7LBD', 'heritage').map(s => s.spellId)).toEqual(['vJZ83ehQiM906lea']);
        expect(getInnateSpellsFromSource('EG0zqAipDIMGBAKz', 'heritage').map(s => s.spellId)).toEqual(['tXa5vOu5giBNCjdR']);
        expect(getInnateSpellsFromSource('bHgGh3vtXL7fkhIy', 'heritage').map(s => s.spellId)).toEqual(['tXa5vOu5giBNCjdR']);
    });

    it('un Elfo Veggente appena creato ha Detect Magic tra gli incantesimi innati dopo il ricalcolo', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 1, heritageId: 'jEtVesbqYcWGbBYk' });
        const sp = c.spellcasting?.innateSpells?.filter(s => s.sourceType === 'heritage') ?? [];
        expect(sp.map(s => s.spellId)).toEqual(['gpzpAAAJ1Lza2JVl']);
        expect(sp[0]).toMatchObject({ tradition: 'arcane', maxUses: 999 });
    });

    it('un PG salvato con il vecchio id orfano si sistema da solo al ricalcolo (nessuna migrazione)', () => {
        const base = createEmptyCharacter();
        const c = recalculateCharacter({
            ...base, level: 1, heritageId: 'jEtVesbqYcWGbBYk',
            spellcasting: {
                ...(base.spellcasting ?? {}),
                innateSpells: [{ spellId: 'VnDI3pTCx6eS8o6c', uses: 0, maxUses: 0, source: 'Seer Elf', sourceType: 'heritage', tradition: 'arcane' }],
            } as typeof base.spellcasting,
        });
        const ids = (c.spellcasting?.innateSpells ?? []).map(s => s.spellId);
        expect(ids).toContain('gpzpAAAJ1Lza2JVl');
        expect(ids).not.toContain('VnDI3pTCx6eS8o6c');
    });

    it('Makari Lizardfolk offre Divine Lance e Forbidding Ward', () => {
        const sel = INNATE_SPELL_SOURCES['e6ykfotynKPzR2PT'].spellSelection;
        expect(sel?.filter?.spellIds).toEqual(['qwZBXN6zBoB9BHXE', 'RA7VKcen3p56rVyZ']);
    });
});
