/**
 * Testi in italiano (non ufficiali) delle voci a regole di `allyBuffCatalog.ts`: la `description` inglese sta nella voce,
 * questa mappa (per `key`) diventa `descriptionIt` dell'effetto (`buildAllyRulesEffectDef`). Voce nuova con `description`
 * = riga nuova qui (guardia: allyBuffDescriptionsIt.test.ts). Le voci di libreria usano il testo Foundry e non stanno qui.
 */
const blazingBanner =(die: string): string =>
    `Ogni volta che tu o un alleato nell'aura dello stendardo ottenete un successo critico con un Colpo, il Colpo infligge 1${die} danni persistenti da fuoco aggiuntivi.`;
const knavesStandard = (die: string): string =>
    `Ogni volta che tu o un alleato nell'aura dello stendardo ottenete un successo critico con un Colpo contro un bersaglio Impreparato, il Colpo infligge 1${die} danni di precisione aggiuntivi.`;
const restfulBanner = (bonus: number): string =>
    `Promemoria (la scheda non mostra la CD di Percezione): finché sei nell'aura dello stendardo ottieni un bonus di oggetto di +${bonus} alla CD di Percezione e protezione da freddo e caldo intensi. Aggiungilo a mano.`;
const sharedHuntPrey =
    'Benefici di Cacciare la Preda: bonus di circostanza di +2 a Percezione per Individuare e a Sopravvivenza per Seguire Tracce della preda, e ignori la penalità del secondo incremento di gittata. ';

export const ALLY_BUFF_DESCRIPTIONS_IT: Readonly<Record<string, string>> = {
    // ── Aure del Campione e di classe ──
    'aura:champion:aura-of-determination':
        'Tu e tutti gli alleati nella tua aura del campione ottenete un bonus di status di +1 ai tiri salvezza contro effetti mentali, di morfosi e di metamorfosi.',
    'aura:champion:divine-health':
        "Ottieni un bonus di status di +1 ai tiri salvezza contro malattie e veleni (l'aura del campione lo concede agli alleati nell'aura). Si applica anche alle prove semplici per riprendersi dai danni persistenti da veleno: la scheda non ha un tiro per queste prove, quindi aggiungilo a mano.",
    'aura:champion:oath-of-the-defender':
        "Gli alleati nella tua aura del campione (tu escluso) ottengono resistenza ai danni inflitti dalle creature con il tratto del giuramento: 2, 3 al 7° livello, 4 al 12°, 5 al 17° (il livello del Campione). Se una creatura con quel tratto innesca la reazione del Campione e la reazione concede resistenza contro i danni che l'hanno innescata, la resistenza aumenta di 5. Se la creatura infligge più tipi di danno insieme, applicala solo alla quantità più alta.",
    'aura:champion:aura-of-faith':
        "Aggiungi il tratto sacro ai tuoi Colpi (il tratto sacrilego, se il Campione è sacrilego) finché sei nell'aura del campione.",
    'aura:eagle-knight:aura-of-confidence': 'Ottieni un bonus di status di +2 ai tiri salvezza contro effetti mentali.',
    'aura:monk:enlightened-presence':
        'Tu e gli alleati entro 4,5 m da te ottenete un bonus di status di +2 ai tiri salvezza su Volontà contro effetti mentali.',
    'aura:overwatch:overwatch-field':
        "Campo di sorveglianza: quando tiri la Percezione per l'iniziativa mentre sei nel campo di sorveglianza, ottieni un bonus di circostanza di +2 al tiro di iniziativa.",
    'aura:ascended-celestial:nimbus':
        'Nimbo del celeste asceso: ottieni un bonus di status di +1 ai tiri salvezza contro la paura finché sei nel nimbo di luce intensa.',
    'aura:champion:blessed-swiftness':
        "Quando il tuo movimento innesca la reazione di un nemico mentre sei nell'aura del campione, ottieni un bonus di status di +2 a tutte le difese (CA e tiri salvezza) contro quella reazione.",
    'aura:heritage:hopeful-athamaru':
        "Ogni alleato nell'aura di 3 m ottiene un bonus di circostanza di +1 ai tiri salvezza contro la paura (un effetto di emozione e mentale).",
    'aura:druid:primal-aegis':
        "Ottieni resistenza ai danni da acido, freddo, elettricità, fuoco, vitalità e vuoto pari al modificatore di Saggezza del Druido (il grado di questo effetto è quel valore).",
    'aura:guardian:area-armor':
        "Gli alleati adiacenti a te ottengono un bonus di circostanza di +1 ai tiri salvezza su Riflessi contro effetti ad area (+2 se sei maestro nella tua armatura; il grado di questo effetto è il bonus).",

    // ── Aure di oggetto: scudi ──
    'aura:item:forge-warden': 'Tu e gli alleati adiacenti avete resistenza al fuoco 5 finché chi porta lo scudo lo tiene alzato.',
    'aura:item:shield-of-the-unified-legion':
        'Ottieni un bonus di circostanza di +2 alla CA finché sei entro 9 m da chi impugna lo scudo e lo tiene alzato.',

    // ── Scudi e difese concessi ──
    'ability:guardian:blanket-defense':
        'Se hai terminato il turno adiacente al Guardiano, ottieni il bonus di circostanza alla CA del suo scudo alzato. Il Guardiano può usare Parare con lo Scudo contro un colpo diretto a te.',
    'ability:guardian:shield-from-arrows': "Ottieni un bonus di circostanza di +4 alla CA contro l'attacco a distanza che l'ha innescato.",
    'ability:commander:shielded-recovery':
        'Ottieni un bonus di circostanza di +1 alla CA e ai tiri salvezza su Riflessi finché sei adiacente al Comandante.',
    'spell:shields-of-the-spirit':
        "Ottieni un bonus di status di +1 alla CA finché sei nell'aura del campione. Ogni volta che un nemico ti attacca, subisce danni spirituali.",
    'ability:champion:security':
        'Uno scudo spirituale ti accompagna per 1 minuto: bonus di status di +1 alla CA e, ogni volta che un nemico ti attacca, quel nemico subisce danni spirituali.',
    'ability:champion:greater-security':
        'Finché lo scudo del Campione è alzato, ottieni lo stesso bonus alla CA che concede, e il Campione può usare Parare con lo Scudo per te.',
    'aura:thaumaturge:shield-paragon':
        'Ottieni il bonus dello scudo del Taumaturgo alla CA e, contro incantesimi e altri effetti magici, ai tiri salvezza. Il Taumaturgo può usare Parare con lo Scudo per te.',

    // ── Aure di oggetto: stendardi e altri ──
    'aura:item:shadowpiercer': 'Ottieni un bonus di status di +2 ai tiri salvezza contro effetti di oscurità e ombra.',
    'aura:item:standard-of-the-primeval-howl': "Le creature in un'emanazione di 6 m ottengono un bonus di oggetto di +1 alle prove di iniziativa.",
    'aura:item:the-hollow-star':
        'Ogni creatura nella luce intensa della Stella Cava ottiene un bonus di oggetto di +1 alle prove di Occultismo.',
    'aura:item:demons-knot': 'Le creature entro 9 m dal Nodo del Demone subiscono una penalità di status di -1 ai tiri salvezza su Volontà.',
    'aura:item:dawnfire-beacon-major':
        "Un bonus di status di +1 ai tiri salvezza contro effetti sacrileghi a tutte le creature nell'aura dello stendardo.",
    'aura:item:hexwise-banner':
        "Tu e gli alleati nell'aura dello stendardo ottenete resistenza 5 ai danni degli incantesimi; per gli incantesimi che infliggono danni più volte vale solo per la prima.",
    'aura:item:hexwise-banner-major':
        "Tu e gli alleati nell'aura dello stendardo ottenete resistenza 10 ai danni degli incantesimi; per gli incantesimi che infliggono danni più volte vale solo per la prima.",
    'aura:item:blazing-banner': blazingBanner('d4'),
    'aura:item:blazing-banner-greater': blazingBanner('d6'),
    'aura:item:blazing-banner-major': blazingBanner('d8'),
    'aura:item:knaves-standard': knavesStandard('d4'),
    'aura:item:knaves-standard-greater': knavesStandard('d6'),
    'aura:item:knaves-standard-major': knavesStandard('d8'),
    'aura:item:banner-of-the-restful': restfulBanner(1),
    'aura:item:banner-of-the-restful-greater': restfulBanner(2),
    'aura:item:banner-of-the-restful-major': restfulBanner(3),
    'aura:commander:commanders-banner':
        'Bonus di status di +1 ai tiri salvezza su Volontà e alle CD contro effetti di paura, finché lo stendardo del Comandante è visibile e in suo possesso (o piantato).',
    'aura:commander:glorious-banner':
        'Bonus di status di +2 ai tiri salvezza su Volontà e alle CD contro effetti di paura, e bonus di status di +1 alla CA e ai tiri salvezza su Tempra e su Riflessi.',

    // ── Composizioni e incantesimi ──
    'composition:rallying-anthem':
        "Tu e tutti gli alleati nell'area ottenete un bonus di status di +1 alla CA e ai tiri salvezza, e resistenza ai danni fisici pari a metà del grado dell'incantesimo.",
    'composition:song-of-strength':
        'Tu e i tuoi alleati ottenete un bonus di status di +1 alle prove di Atletica e alle vostre CD contro le azioni di Atletica come Disarmare, Riposizionare, Spingere e Sbilanciare.',
    'composition:triple-time': "Tu e tutti gli alleati nell'area ottenete un bonus di status di +3 m a tutte le Velocità per 1 round.",
    'spell:valiant-anthem': "I tuoi alleati nell'area ottengono un bonus di status di +3 m a tutte le Velocità e un bonus di status di +1 ai tiri per colpire.",
    'spell:benediction': "Tu e i tuoi alleati ottenete un bonus di status di +1 alla CA finché siete nell'emanazione.",
    'spell:entwined-roots':
        'Ogni creatura influenzata ottiene resistenza 5 ai danni contundenti e perforanti (10 al 7° grado, 15 al 9°).',

    // ── Cineticista ──
    'aura:kineticist:air-aura-junction':
        "Tu e ogni alleato che inizia il turno nell'aura cinetica ottenete un bonus di status di +3 m alla Velocità sul terreno fino alla fine di quel turno, e alla Velocità di volo se applicabile.",
    'aura:kineticist:water-aura-junction':
        "Le creature nell'aura cinetica ottengono resistenza al fuoco pari a metà del livello del Cineticista (il grado di questo effetto è quel valore). I fuochi non magici nell'aura si estinguono.",
    'aura:kineticist:wood-aura-junction':
        "Un alleato che inizia il turno nell'aura cinetica ottiene Punti Ferita temporanei fino all'inizio del suo turno successivo: 1, oppure 2 se il Cineticista è di livello 10 o superiore, oppure 3 al livello 15 o superiore (il grado di questo effetto è quel numero). La scheda li imposta quando l'effetto viene accettato e li rinnova all'inizio di ogni tuo turno (non si sommano: vale il valore più alto).",

    // ── Capacità ──
    'ability:commander:mountaineering-training': 'Hai una Velocità di scalata di 6 m fino alla fine del prossimo turno del Comandante.',
    'ability:commander:naval-training': 'Hai una Velocità di nuoto di 6 m fino alla fine del prossimo turno del Comandante.',
    'ability:commander:shadows-in-the-moonlight':
        "Stai Seguendo l'Esperto nelle prove per Nascondersi e Muoversi Furtivamente fino alla fine del prossimo turno del Comandante: aggiungi il bonus al tiro (se sei senza addestramento in Furtività, aggiungi anche il tuo livello) e ignora il tratto Rumorosa della tua armatura.",
    'ability:commander:wait-for-it':
        "Finché stai Ritardando o hai un'azione Preparata, ottieni un bonus di circostanza di +1 alla CA e ai tiri salvezza. Rimuovi questo effetto quando smetti di Ritardare o usi l'azione Preparata.",
    'ability:commander:the-bigger-they-are':
        'Un bonus di circostanza alla tua prova per Riposizionare, Spingere o Sbilanciare, pari al numero di compagni di squadra che aiutano (massimo +4).',
    'ability:commander:seek-and-destroy':
        'Danni di precisione pari a metà del livello del Comandante al tuo prossimo Colpo riuscito contro una creatura appena osservata con Cercare e Distruggere.',
    'ability:necromancer:ectoplasmic-aura':
        "Per i prossimi 10 minuti, tu e tutti gli alleati in un'emanazione di 9 m intorno a te ottenete un bonus di circostanza di +1 alla CA.",
    'ability:ranger:shared-hunters-edge:flurry': `${sharedHuntPrey}Raffica: la penalità per attacchi multipli contro la preda è -3 (-2 con un attacco agile) al secondo attacco del turno invece di -5, e -6 (-4 con un attacco agile) dal terzo attacco in poi invece di -10.`,
    'ability:ranger:shared-hunters-edge:outwit': `${sharedHuntPrey}Astuzia Superiore: bonus di circostanza di +2 alle prove di Inganno, Intimidazione e Furtività e alle prove per Ricordare Conoscenze sulla preda, e bonus di circostanza di +1 alla CA contro i suoi attacchi.`,
    'ability:ranger:shared-hunters-edge:precision': `${sharedHuntPrey}Precisione: la prima volta che colpisci la creatura designata in un round, infliggi 1d8 danni di precisione aggiuntivi alla preda (2d8 all'11° livello del Ranger, 3d8 al 19°).`,
    'ability:ranger:shared-hunters-edge:vindication': `${sharedHuntPrey}Giustiziere: bonus di status di +1 ai tuoi tiri per colpire con incantesimo contro la preda; la preda subisce una penalità di status di -1 ai tiri salvezza contro gli incantesimi divini che lanci.`,
};
