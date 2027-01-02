import type { Character } from '../../types';

// §2.5. Solo per il confronto attraverso l'apertura. La migrazione passa
// dagli _id Foundry agli slug e inizializza queste quattro liste facoltative.
// Una lista valorizzata, anche con una sola scelta, resta sempre nel confronto.
export function perApertura(pg: Character, slug: (id: string) => string) {
    // Anche il bonus o la difesa di un talento porta l'id nel proprio («feat:<id>:initiative», «derived:feat:<id>:Resistance:fire»): alla
    // riapertura passa allo slug col talento
    const conSlug = <T extends { id?: string }>(voci: T[] | undefined) =>
        voci?.map(v => v.id ? { ...v, id: v.id.replace(/^((?:derived:)?feat:)([^:]+)/, (_, capo: string, id: string) => capo + slug(id)) } : v);
    const copia = { ...pg, feats: pg.feats.map(f => ({ ...f, featId: slug(f.featId) })) };
    if (pg.buffs) copia.buffs = conSlug(pg.buffs)!;
    if (pg.resistances) copia.resistances = conSlug(pg.resistances)!;
    if (pg.immunities) copia.immunities = conSlug(pg.immunities)!;
    if (pg.weaknesses) copia.weaknesses = conSlug(pg.weaknesses);
    if (pg.fastHealing) copia.fastHealing = conSlug(pg.fastHealing);
    const dato = normalizzaArchivio(copia, slug);
    const magia = dato.spellcasting;
    if (magia) for (const k of ['focusSpells', 'rituals', 'signatureSpells', 'heightenedSpells'] as const) {
        if (Array.isArray(magia[k]) && magia[k].length === 0) delete magia[k];
    }
    return dato;
}

/** Chiamare su ciascun PG dopo prepareStoredCharacter. Restituisce una copia JSON senza cambiare l’ordine
 * delle liste. Gli ID di catalogo, i campi ignoti e i collegamenti orfani restano visibili nel confronto. */
export function normalizzaArchivio(personaggio: Character, slug: (id: string) => string) {
    const { id, createdAt, updatedAt, ...pg } = JSON.parse(JSON.stringify(personaggio)) as Character;
    void id;
    void createdAt;
    void updatedAt;
    function giorno(valore: string | undefined, chiave: string) {
        if (typeof valore !== 'string' || !Number.isFinite(Date.parse(valore)) || new Date(valore).toISOString() !== valore) {
            throw new Error(chiave + ' assente o non in formato ISO UTC');
        }
        return valore.slice(0, 10) + 'T00:00:00.000Z';
    }
    if (pg.psychicArchetype) {
        giorno(pg.psychicArchetype.lastUpdated, 'psychicArchetype.lastUpdated');
        pg.psychicArchetype.lastUpdated = new Date(0).toISOString();
    }
    if (pg.wizardDailySpellshape) {
        pg.wizardDailySpellshape.lastPreparation = giorno(pg.wizardDailySpellshape.lastPreparation, 'wizardDailySpellshape.lastPreparation');
    }
    for (const voce of pg.wizardSpellbook?.spells ?? []) {
        if (voce.dateAdded !== undefined) voce.dateAdded = giorno(voce.dateAdded, 'wizardSpellbook.spells[].dateAdded');
    }
    const flessibile = pg.fighterFlexibility;
    if (flessibile) {
        flessibile.lastUpdateDate = giorno(flessibile.lastUpdateDate, 'fighterFlexibility.lastUpdateDate');
        for (const f of flessibile.temporaryFeats) f.sourceDate = giorno(f.sourceDate, 'fighterFlexibility.temporaryFeats[].sourceDate');
    }
    const copie = new Map<string, string>();
    const numeri = new Map<string, number>();
    function registra(valore: string, base: string) {
        if (copie.has(valore)) throw new Error('Identificativo di istanza duplicato: ' + valore);
        const numero = (numeri.get(base) ?? 0) + 1;
        numeri.set(base, numero);
        copie.set(valore, base + '#' + numero);
    }
    for (const f of pg.feats) {
        if (f.planChoiceId) registra(f.planChoiceId, f.planChoiceId.replace(/:\d+$/, '') + '/' + f.featId + '/' + f.level + '/' + f.source);
    }
    for (const f of pg.feats) {
        if (f.planChoiceId) f.planChoiceId = copie.get(f.planChoiceId)!;
        if (f.choiceParentId) f.choiceParentId = copie.get(f.choiceParentId) ?? f.choiceParentId;
    }
    copie.clear();
    pg.equipment.forEach((e, i) => {
        if (e.instanceId) {
            registra(e.instanceId, 'item/' + i);
            e.instanceId = copie.get(e.instanceId)!;
        }
    });
    const riferimento = (v: string) => copie.get(v) ?? v;
    for (const e of pg.equipment) if (e.affixedTo) e.affixedTo = riferimento(e.affixedTo);
    for (const f of pg.feats) {
        const tipo = slug(f.featId);
        if (tipo === 'signature-weapon' || tipo === 'aristocratic-arms') {
            if (f.choices) f.choices = f.choices.map(riferimento);
            if (f.choiceMap) for (const [k,v] of Object.entries(f.choiceMap)) f.choiceMap[k] = riferimento(v);
        } else if (tipo === 'tengu-weapon-familiarity' && f.choiceMap?.tenguFamiliarSword) {
            f.choiceMap.tenguFamiliarSword = riferimento(f.choiceMap.tenguFamiliarSword);
        }
    }
    for (const k of ['equippedArmorInstanceId', 'equippedShieldInstanceId'] as const) {
        const valore = pg[k];
        if (valore) pg[k] = copie.get(valore) ?? valore;
    }
    for (const [k, valore] of Object.entries(pg.grantedItemLedger ?? {})) {
        pg.grantedItemLedger![k] = copie.get(valore) ?? valore;
    }
    copie.clear();
    pg.pets?.forEach((p, i) => {
        if (p.id) {
            registra(p.id, 'pet/' + i);
            p.id = copie.get(p.id)!;
        }
    });
    return pg;
}
