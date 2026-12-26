/**
 * Aiuto per le prove su condizioni, bonus ed effetti: un guerriero con la spada in mano, i suoi numeri letti dalla scheda vera come li vede il
 * giocatore, e i pulsanti «+Condiz.» e «+Bonus». I `vi.mock` della rete restano nel file di prova, come per schedaVeraTestUtils.
 *
 * `BASE` e' calcolata a mano (Player Core). Guerriero umano di 1° livello, For +4, Des +1, Cos +1, senza armatura: CA 10 + 1 + 3 = 14; Tempra e
 * Riflessi esperti 1 + 5 = +6, Volonta' 0 + 3 = +3, Percezione +5; Acrobazia +1 e Atletica +4 senza addestramento; CD di classe 10 + 4 + 3 = 17;
 * Spada d'Arme 4 + 5 = +9, 1d8+4; PF 8 + 10 + 1 = 19; Velocita' 7,5 m.
 */
import { expect, vi } from 'vitest';

import { ancestries } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import type { EquippedItem } from '../types/character';
import { resetCustomPackCache } from '../utils/customPack';
import { clearArmedModifiers } from '../utils/optionalRollStore';
import { apriScheda, conTesto, guerriero, premi, preparaPagina, pulsante, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

/** Da chiamare in `beforeEach`: pagina pulita, senza la libreria dei bonus e le spunte lasciate da un'altra prova. */
export function preparaNumeri() {
    preparaPagina();
    resetCustomPackCache();
    clearArmedModifiers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
}

export const pulito = (nodo: HTMLElement) => nodo.textContent!.replace(/\s+/g, ' ').trim();
const abilita = (nome: string) => pulito(uno('.skill-modifier', conTesto('.skill-item', nome)));
const spada = () => conTesto('.weapon-card', "Spada d'Arme");
const cifre = (selettore: string) => pulito(uno(selettore)).replace(/\D/g, '');

/** I numeri della scheda come li legge il giocatore, con la scheda Armi aperta. */
export function numeri() {
    const [tempra, riflessi, volonta] = tutti('.survival-saves .save-value').map(pulito);
    const temporanei = document.querySelector('.survival-hp .hp-temporary')?.textContent!.replace(/\D/g, '');
    return {
        ca: pulito(uno('.survival-ac .ac-value')), tempra, riflessi, volonta, percezione: pulito(uno('.perception-value')), acrobazia: abilita('Acrobazia'),
        atletica: abilita('Atletica'), cd: pulito(uno('.class-dc-display .dc-value')), attacco: pulito(uno('.attack-bonus-value', spada())),
        danni: pulito(uno('.damage-row', spada())).replace('Danni:', ''), velocita: pulito(conTesto('.physical-stat', 'Velocità')).match(/[\d,]+ m/)![0],
        pf: `${cifre('.survival-hp .hp-current')}/${cifre('.survival-hp .hp-max')}${temporanei ? ` +${temporanei}` : ''}`,
    };
}
export type Numeri = ReturnType<typeof numeri>;
export const BASE: Numeri = {
    ca: '14', tempra: '+6', riflessi: '+6', volonta: '+3', percezione: '+5', acrobazia: '+1', atletica: '+4', cd: '17', attacco: '+9/+4/-1', danni: '1d8+4',
    velocita: '7,5 m', pf: '19/19',
};

/** Apre il guerriero e controlla che i numeri di partenza siano quelli delle regole. */
export async function apriNumeri() {
    const arma = getWeapons().find(w => w.name === 'Longsword')!;
    await apriScheda(guerriero({
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        equipment: [{ id: arma.id, name: arma.name, bulk: arma.bulk, quantity: 1, wielded: { hands: 1 }, instanceId: 'spada' } as EquippedItem],
    }));
    await scheda('weapons');
    expect(numeri(), 'prima di tutto').toEqual(BASE);
}
/** Ricarica la pagina, rileggendo dal disco anche la libreria dei bonus. */
export async function ricaricaNumeri() {
    resetCustomPackCache();
    await riapri();
    await scheda('weapons');
}

/** I nomi delle carte attive, comprese le condizioni concesse da un'altra («Impreparato (da Prono)»). */
export const carte = () => tutti('.active-effect-card').map(c => pulito(uno('.effect-name', c)));
export function carta(nome: string): HTMLElement {
    const trovata = tutti('.active-effect-card').find(c => pulito(uno('.effect-name', c)) === nome);
    if (!trovata) throw new Error(`Nessuna carta «${nome}»: ${carte().join(', ')}`);
    return trovata;
}
export const togli = (nome: string) => premi('.remove-effect-btn', carta(nome));

export async function condizione(nome: string, valore?: number) {
    await premi(pulsante('+Condiz.'));
    await premi(tutti('.condition-browser-modal .feat-list-item').find(r => pulito(uno('.feat-name', r)) === nome)!);
    if (valore !== undefined) await scrivi(uno<HTMLInputElement>('.condition-browser-modal input[type="number"]'), String(valore));
    await premi('.condition-browser-modal .add-btn');
    expect(document.querySelector('.condition-browser-modal'), 'la finestra si chiude').toBeNull();
}

export async function finestraBonus(linguetta: string) {
    await premi(pulsante('+Bonus'));
    await premi(conTesto('.buff-tab', linguetta));
}
export async function preimpostato(nome: string) {
    await finestraBonus('Preimpostazioni');
    await premi(tutti('.buff-preset-card').find(c => pulito(uno('.preset-name', c)) === nome)!);
}
