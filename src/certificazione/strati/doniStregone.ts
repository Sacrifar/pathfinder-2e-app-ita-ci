import type { Character } from '../../types/character';
import { getFeatById } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getSpellByStoredId } from '../../utils/spellSlug';
import type { SpellRollContext } from '../../components/desktop/spells/buildSpellRollData';
import linee from '../atteso/sorcerer.json';

export function diStirpe(riga: NonNullable<SpellRollContext['innateEntry']>) {
    return !riga.itemGrantKey && (riga.sourceType === 'heritage'
        || riga.sourceType === 'feat' && getFeatById(riga.sourceKey ?? riga.source)?.category === 'ancestry');
}

// PC2, Stregone. Usiamo solo le risposte e la progressione attesa. Il grado
// di un dono può differire sia dal grado base sia da una versione già nota.
export function doniStregone(c: Character) {
    const linea = linee.subclasses.find(s => s.slug.replace('-', '_') === c.classSpecializationId);
    const primari = new Set(linea?.grants.filter(g => g.type === 'repertoireSpell' && g.level <= c.level
        && (!g.when || g.when === c.sorcererExemplar)).map(g => g.id));
    const secondari = new Map<string, number>();
    const extra = new Map<string, number>();
    if (c.classId === getClassIdByName('Sorcerer')) {
        const attivi = getEffectiveFeats(c).filter(f => f.level <= c.level);
        const talento = (slug: string) => attivi.find(f => (getFeatById(f.featId)?.id ?? f.featId) === slug);
        const scelte = talento('greater-crossblooded-evolution')?.choiceMap;
        const origine = talento('crossblooded-evolution')?.choiceMap ?? {};
        if (scelte && Object.entries(origine).some(([k, v]) => v && /(^|_)bloodline(_\d+)?$/.test(k))) {
            const massimo = linee.levels[c.level - 1].state.slots.reduce((n, q, i) => q ? i + 1 : n, 0);
            for (const i of [0, 1, 2]) {
                const id = scelte['crossGift' + i];
                if (id) secondari.set(id, getSpellByStoredId(id)!.rank ? massimo : 0);
            }
        }
        // Un prestito o un innato coincidente con un dono non dà un altro posto.
        const aggiungi = (id: string) => {
            if (!primari.has(id)) extra.set(id, getSpellByStoredId(id)!.rank);
        };
        const prestito = talento('occult-evolution')?.choiceMap?.dailySpell;
        if (prestito) aggiungi(prestito);
        if (talento('ancestral-mage')) {
            for (const riga of c.spellcasting?.innateSpells ?? []) if (diStirpe(riga)) aggiungi(riga.spellId);
        }
        for (const [id, grado] of secondari) extra.set(id, grado);
    }
    return { linea, primari, secondari, extra };
}
