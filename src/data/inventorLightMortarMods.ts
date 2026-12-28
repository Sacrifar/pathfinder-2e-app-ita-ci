/** Le modifiche del mortaio leggero (Munitions Master). Qui, senza dipendenze: le legge anche chi decide quali modifiche sono attive. */
export interface LightMortarModification {
    name: string;
    nameIt: string;
    level: 1 | 7 | 15;
    /** Short rules summary (own wording) */
    summary: string;
    summaryIt: string;
}

export const LIGHT_MORTAR_MODIFICATIONS: LightMortarModification[] = [
    { name: 'Contained Shrapnel', nameIt: 'Schegge Contenute', level: 1, summary: 'The innovation gains the nonlethal trait; choose on each Launch whether it applies.', summaryIt: "L'innovazione ottiene il tratto non letale; scegli a ogni Lancio se applicarlo." },
    { name: 'Enhanced Shrapnel', nameIt: 'Schegge Potenziate', level: 1, summary: 'Gains versatile P and versatile S; choose one on each Launch.', summaryIt: "Ottiene versatile P e versatile S; ne scegli uno a ogni Lancio." },
    { name: 'Spring-Loaded', nameIt: 'A Molla', level: 1, summary: 'You can deploy the light mortar as a free action.', summaryIt: 'Puoi schierare il mortaio leggero come azione gratuita.' },
    { name: 'Blanching Chamber', nameIt: 'Camera Sbiancante', level: 7, summary: 'The ammunition counts as cold iron and silver.', summaryIt: 'Le munizioni contano come ferro freddo e argento.' },
    { name: 'Earthbreaker', nameIt: 'Spaccaterra', level: 7, summary: 'On a Launch you can deal half damage but leave difficult terrain in the blast area.', summaryIt: "A ogni Lancio puoi infliggere metà danno ma creare terreno difficile nell'area." },
    { name: 'Narrow Blast', nameIt: 'Esplosione Stretta', level: 7, summary: 'On a Launch the explosion can be a 20-foot cone instead of a 10-foot burst (from the point of impact, away from you or 45 degrees to either side).', summaryIt: "A ogni Lancio l'esplosione può essere un cono di 6 m invece di un'esplosione di 3 m (dal punto d'impatto, in direzione opposta a te o a 45 gradi)." },
    { name: 'Enhanced Damage', nameIt: 'Danno Potenziato', level: 15, summary: 'As the revolutionary weapon modification of the same name.', summaryIt: 'Come la modifica arma rivoluzionaria omonima.' },
    { name: 'Impossible Alloy', nameIt: 'Lega Impossibile', level: 15, summary: 'As the revolutionary weapon modification, with the alloy embedded in the ammunition on Launch.', summaryIt: "Come la modifica arma rivoluzionaria, con la lega incorporata nelle munizioni al Lancio." },
    { name: 'Precise Blast', nameIt: 'Esplosione Precisa', level: 15, summary: 'On a Launch you can exclude up to your Intelligence modifier squares from the blast area.', summaryIt: "A ogni Lancio puoi escludere dall'area fino a un numero di quadretti pari al tuo modificatore di Intelligenza." },
];
