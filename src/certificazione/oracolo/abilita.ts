/** Abilità e loro caratteristica (Player Core, capitolo 4 «Skills», tabella di p. 233; Lore usa Intelligenza). */
import type { Caratteristica } from './tipi';

export const ABILITA: Record<string, Caratteristica> = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha',
    intimidation: 'cha', medicine: 'wis', nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis',
    society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
};

export const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const eConoscenza = (abilita: string) => /-lore$/.test(abilita);

/** Caratteristica di un'abilità; `undefined` se il nome non è un'abilità */
export function caratteristicaAbilita(abilita: string): Caratteristica | undefined {
    return ABILITA[abilita] ?? (eConoscenza(abilita) ? 'int' : undefined);
}
