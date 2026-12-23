/**
 * Helper unico per i talenti che una fonte (talento, privilegio di classe, implemento...) concede a un personaggio.
 * Raccoglie la regola che L-k, L-m e L-p hanno dovuto correggere a mano, una concessione alla volta:
 *   (a) un talento si riconosce per slug O per Foundry _id (una scheda salvata con l'_id non deve ricevere un secondo talento);
 *   (b) una copia PROPRIA (senza grantedBy) rende la concessione ridondante solo se e' gia' attiva al livello della
 *       concessione (copia.level <= livello della concessione); una copia presa piu' in alto non la copre;
 *   (c) le voci concesse dalla stessa fonte (stesso `grantedBy`) si ricostruiscono a ogni ricalcolo; le voci manuali non
 *       si cancellano MAI (builder-mode: il livello si puo' abbassare e rialzare, niente si perde per il livello).
 * Puro e immutabile: restituisce lo STESSO array se non cambia nulla, altrimenti un array nuovo (le voci invariate
 * restano lo stesso oggetto); l'input non viene mai modificato.
 */
import type { Character, CharacterFeat } from '../types/character';
import { isInactiveArchetypeFeat } from './featSlotUsage';

export interface GrantedFeatSpec {
    /** slug del talento (e' lo featId con cui si scrive la voce concessa) */
    slug: string;
    /** altri id con cui lo stesso talento puo' comparire nella scheda (Foundry _id); lo slug e' sempre incluso */
    rawIds?: string[];
    /** livello della concessione: il livello della voce concessa e la soglia per considerare ridondante una copia propria */
    level: number;
    slotType: CharacterFeat['slotType'];
}

const idsOf = (spec: GrantedFeatSpec): string[] => [spec.slug, ...(spec.rawIds ?? [])];

/**
 * Allinea `feats` alle concessioni volute dalla fonte `grantedBy`.
 * `wanted` = i talenti che la fonte deve concedere ORA (array vuoto se la fonte non e' attiva: le voci concesse spariscono).
 *
 * `owner` (`{ variantRules, feats }` del personaggio): serve a riconoscere le copie proprie INATTIVE (talento a mano in slot
 * 'archetype' con Archetipo Gratuito spento): una copia inattiva non rende ridondante la concessione. Ogni chiamante di
 * produzione lo passa; omesso = nessun filtro (compatibilita' dei test di logica pura).
 */
export function ensureGrantedFeats(
    feats: CharacterFeat[],
    grantedBy: string,
    wanted: GrantedFeatSpec[],
    owner?: Pick<Character, 'variantRules'> & { feats?: Character['feats'] },
): CharacterFeat[] {
    // (b) concessioni ridondanti: copia propria (slug o _id) gia' attiva al livello della concessione
    const effective = wanted.filter(spec => {
        const ids = idsOf(spec);
        return !feats.some(f => f.grantedBy !== grantedBy && ids.includes(f.featId) && (f.level ?? 1) <= spec.level
            && !(owner && isInactiveArchetypeFeat(owner, f)));
    });

    const kept = new Set<GrantedFeatSpec>();
    let changed = false;
    const next: CharacterFeat[] = [];
    for (const f of feats) {
        if (f.grantedBy !== grantedBy) { next.push(f); continue; } // (c) le voci di altre fonti e quelle manuali non si toccano
        // (a) la voce concessa corrisponde a una concessione voluta per slug o _id, e non e' un doppione di una gia' tenuta
        const spec = effective.find(s => !kept.has(s) && idsOf(s).includes(f.featId));
        if (!spec) { changed = true; continue; } // non piu' voluta (fonte spenta, talento cambiato, ridondante, doppione)
        kept.add(spec);
        if (f.level === spec.level) next.push(f);
        else { changed = true; next.push({ ...f, level: spec.level }); } // livello della fonte cambiato o salvataggio vecchio
    }
    for (const spec of effective) {
        if (kept.has(spec)) continue;
        changed = true;
        next.push({ featId: spec.slug, level: spec.level, source: 'bonus', slotType: spec.slotType, grantedBy });
    }
    return changed ? next : feats;
}
