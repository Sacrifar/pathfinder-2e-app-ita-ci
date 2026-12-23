import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Cleric (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const CLERIC_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Cleric Spellcasting': `<p>La tua divinità ti concede il potere di lanciare incantesimi divini. Sei un incantatore e puoi lanciare incantesimi della tradizione divina usando l'attività Lanciare un Incantesimo. Come chierico, le tue litanie in genere invocano la tua divinità e i suoi potenti servitori per nome o titolo, mentre i tuoi gesti sono accompagnati da simboli sacri o altre rappresentazioni della tua divinità.</p>
<p>Al 1° livello, ogni mattina puoi preparare due incantesimi di 1° rango e cinque trucchetti scegliendoli fra gli incantesimi comuni della lista degli incantesimi divini o fra altri incantesimi divini a cui ottieni accesso e che impari tramite Imparare un Incantesimo. Gli incantesimi preparati restano a tua disposizione finché non li lanci o finché non prepari di nuovo i tuoi incantesimi. Il numero di incantesimi che puoi preparare ogni giorno è detto i tuoi slot incantesimo.</p>
<p>Man mano che sali di livello come chierico, il numero di incantesimi che puoi preparare ogni giorno aumenta, così come il rango più alto di incantesimo che puoi lanciare, come mostrato nella tabella Incantesimi al Giorno del Chierico qui sopra.</p>
<p>Alcuni dei tuoi incantesimi richiedono un tiro per colpire con incantesimo per determinarne l'efficacia, oppure fanno tirare ai tuoi nemici contro la tua CD degli incantesimi (di solito tramite un tiro salvezza). Poiché la tua caratteristica chiave è la Saggezza, il tuo modificatore di attacco con incantesimo e la tua CD degli incantesimi usano il tuo modificatore di Saggezza.</p>
<h2>Intensificare gli Incantesimi</h2>
<p>Quando ottieni slot incantesimo di 2° rango e superiori, puoi riempire quegli slot con versioni più potenti di incantesimi di rango inferiore. Questo aumenta il rango dell'incantesimo, intensificandolo per farlo corrispondere allo slot incantesimo. Molti incantesimi hanno miglioramenti specifici quando vengono intensificati a determinati ranghi.</p>
<h2>Trucchetti</h2>
<p>Alcuni dei tuoi incantesimi sono trucchetti. Un trucchetto è un tipo speciale di incantesimo che non usa slot incantesimo. Puoi lanciare un trucchetto a volontà, quante volte vuoi al giorno. Un trucchetto è sempre intensificato automaticamente a metà del tuo livello arrotondato per eccesso: di solito è pari al rango più alto di slot incantesimo da chierico che hai. Ad esempio, come chierico di 1° livello, i tuoi trucchetti sono incantesimi di 1° rango, e come chierico di 5° livello, i tuoi trucchetti sono incantesimi di 3° rango.</p>`,

    'Doctrine': `<p>Anche tra i seguaci della stessa divinità, gli approcci variano. Al 1° livello scegli ecclesiastico o soldato della fede e ottieni i benefici della sua prima dottrina. Al 3° livello e ogni quattro livelli successivi, ottieni un altro beneficio dalla tua dottrina.</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Cloistered Cleric]{Ecclesiastico}: sei un chierico di chiesa, concentrato sulla magia divina e sul legame con i domini della tua divinità.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Warpriest]{Soldato della Fede}: ti sei addestrato nella dottrina più militante della tua chiesa, concentrandoti sia sugli incantesimi sia sul combattimento.</li>
</ul>`,

    'First Doctrine': `<p>Ottieni il primo beneficio della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.First Doctrine (Cloistered Cleric)]{Ecclesiastico}: ottieni il talento da chierico <em>Iniziato del Dominio</em>.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.First Doctrine (Warpriest)]{Soldato della Fede}: sei addestrato nelle armature leggere e medie e hai competenza da esperto nei tiri salvezza su Tempra. Ottieni il talento generale <em>Parare con lo Scudo</em>, una reazione per ridurre i danni con uno scudo. Se l'arma preferita della tua divinità è un'arma semplice o un attacco senz'armi, ottieni il talento da chierico <em>Semplicità Letale</em>. Al 13° livello, se ottieni il privilegio di classe <em>Difesa Divina</em>, ottieni anche competenza da esperto nelle armature leggere e medie.</li>
</ul>`,

    'Divine Font': `<p>Grazie alla benedizione della tua divinità, ottieni incantesimi aggiuntivi che incanalano la forza vitale chiamata vitalità o la sua forza opposta, il vuoto. Quando prepari i tuoi incantesimi ogni giorno, puoi preparare incantesimi aggiuntivi di @UUID[Compendium.pf2e.spells-srd.Item.Heal] o @UUID[Compendium.pf2e.spells-srd.Item.Harm], a seconda della tua divinità. L'incantesimo di sorgente divina fornito dalla tua divinità è elencato nella voce Sorgente Divina della tua divinità; se sono elencati entrambi, puoi scegliere fra <em>Guarigione</em> o <em>Danno</em>. Una volta scelto, non puoi cambiare la tua scelta se non per intervento divino.</p>
<p><strong>Sorgente Curativa:</strong> Ottieni 4 slot incantesimo aggiuntivi al giorno al rango più alto dei tuoi slot incantesimo da chierico. In questi slot puoi preparare solo incantesimi di <em>Guarigione</em>. Al 5° livello il numero di slot aggiuntivi aumenta a 5, e al 15° livello il totale di slot aggiuntivi aumenta a 6.</p>
<p><strong>Sorgente Dannosa:</strong> Ottieni 4 slot incantesimo aggiuntivi al giorno al rango più alto dei tuoi slot incantesimo da chierico. In questi slot puoi preparare solo incantesimi di <em>Danno</em>. Al 5° livello il numero di slot aggiuntivi aumenta a 5, e al 15° livello il totale di slot aggiuntivi aumenta a 6.</p>`,

    'Second Doctrine': `<p>Ottieni il secondo beneficio della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Second Doctrine (Cloistered Cleric)]{Ecclesiastico}: il tuo grado di competenza nei tiri salvezza su Tempra aumenta a esperto.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Second Doctrine (Warpriest)]{Soldato della Fede}: sei addestrato nelle armi marziali.</li>
</ul>`,

    'Third Doctrine': `<p>Ottieni il terzo beneficio della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Third Doctrine (Cloistered Cleric)]{Ecclesiastico}: i tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Third Doctrine (Warpriest)]{Soldato della Fede}: ottieni competenza da esperto con l'arma preferita della tua divinità, le armi marziali, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</li>
</ul>`,

    'Resolute Faith': `<p>La fede offre un baluardo contro i pensieri insidiosi. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Volontà, ottieni invece un successo critico.</p>`,

    'Fourth Doctrine': `<p>Ottieni il quarto beneficio della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Fourth Doctrine (Cloistered Cleric)]{Ecclesiastico}: ottieni competenza da esperto con l'arma preferita della tua divinità, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Fourth Doctrine (Warpriest)]{Soldato della Fede}: i tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</li>
</ul>`,

    'Divine Defense': `<p>Il tuo addestramento e la tua divinità ti proteggono dai danni. Il tuo grado di competenza nella difesa senza armatura aumenta a esperto.</p>`,

    'Fifth Doctrine': `<p>Ottieni il quinto beneficio della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Fifth Doctrine (Cloistered Cleric)]{Ecclesiastico}: i tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a maestro.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Fifth Doctrine (Warpriest)]{Soldato della Fede}: il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</li>
</ul>`,

    'Final Doctrine': `<p>Ottieni il beneficio finale della tua dottrina:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Final Doctrine (Cloistered Cleric)]{Ecclesiastico}: i tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a leggendario.</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Final Doctrine (Warpriest)]{Soldato della Fede}: ottieni competenza da maestro con l'arma preferita della tua divinità, il modificatore di attacco degli incantesimi e la CD degli incantesimi.</li>
</ul>`,

    'Miraculous Spell': `<p>Sei esaltato dalla tua divinità e ottieni incantesimi davvero incredibili. Ottieni un singolo slot incantesimo di 10° rango e puoi preparare un incantesimo in quello slot usando il lancio di incantesimi da chierico. A differenza degli altri slot incantesimo, non puoi usare gli slot di 10° rango con capacità che ti danno più slot incantesimo o che ti permettono di lanciare incantesimi senza consumare slot incantesimo. Non ottieni altri incantesimi di 10° rango salendo di livello, ma puoi prendere il talento @UUID[Compendium.pf2e.feats-srd.Item.Maker of Miracles] per ottenere un secondo slot.</p>`,

    'Battle Creed': `<p>Hai seguito un addestramento speciale per orientare il tuo corpo verso il combattimento. Pur continuando ad aderire agli insegnamenti della tua fede, sai anche di essere uno strumento della tua chiesa. Più di qualsiasi soldato della fede, i rigori fisici della battaglia sono fondamentali per il tuo addestramento. Ti sei dedicato al credo della battaglia, un approccio specifico che mette al primo posto la potenza in combattimento, anche a scapito del tipico lancio di incantesimi e delle capacità di guarigione di un chierico. Sconfiggere i propri nemici è più importante che curare un alleato nel fervore dello scontro; il momento di guarire viene dopo. Mentre rispetti il credo della battaglia, le tue capacità fisiche e marziali diventano più forti. Devi scegliere @UUID[Compendium.pf2e.feats-srd.Item.Battle Harbinger Dedication] come tuo talento di classe di 2° livello.</p>
<p><strong>Prerequisiti:</strong></p><ul><li><p>Devi essere un chierico.</p></li><li><p>Non ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Resolute Faith].</p></li><li><p>Non ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Miraculous Spell].</p></li></ul><p><strong>Adattamento del lancio di incantesimi</strong>: Le tue capacità di lancio di incantesimi sono più limitate. Al 1° livello puoi preparare un incantesimo di 1° rango e cinque trucchetti. Man mano che sali di livello, il numero dei tuoi slot incantesimo e il rango più alto degli incantesimi che puoi lanciare dagli slot incantesimo aumentano, come mostrato in Incantesimi al Giorno del Presagio di Battaglia. Poiché ti concentri sull'addestramento fisico a scapito dell'attitudine magica, non hai più di due slot incantesimo del tuo rango più alto e, se puoi lanciare incantesimi di 2° rango o superiore, due slot incantesimo di 1 rango inferiore al tuo rango di incantesimo più alto. Per qualsiasi cosa richieda la capacità di lanciare incantesimi di un certo rango inferiore ai tuoi slot più alti, soddisfi comunque il requisito anche se non hai più slot incantesimo a quei ranghi.</p><table class="pf2e lost-omens"><thead><tr><th>Il Tuo Livello</th><th>Trucchetti</th><th>1°</th><th>2°</th><th>3°</th><th>4°</th><th>5°</th><th>6°</th><th>7°</th><th>8°</th><th>9°</th></tr></thead><tbody><tr><td>1</td><td>5</td><td>1</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>2</td><td>5</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>3</td><td>5</td><td>2</td><td>1</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>4</td><td>5</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>5</td><td>5</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>6</td><td>5</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>7</td><td>5</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>8</td><td>5</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>9</td><td>5</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>10</td><td>5</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td><td>-</td></tr><tr><td>11</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td></tr><tr><td>12</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td><td>-</td></tr><tr><td>13</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td></tr><tr><td>14</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td><td>-</td></tr><tr><td>15</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td></tr><tr><td>16</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td><td>-</td></tr><tr><td>17</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td></tr><tr><td>18</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td></tr><tr><td>19</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td></tr><tr><td>20</td><td>5</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td><td>2</td><td>2</td></tr></tbody></table><p><strong>Adattamento della sorgente divina:</strong> Invece di preparare incantesimi @UUID[Compendium.pf2e.spells-srd.Item.Heal] o @UUID[Compendium.pf2e.spells-srd.Item.Harm] con la tua sorgente divina, ottieni invece la sorgente di battaglia, che ti permette di preparare incantesimi aura di battaglia. Ottieni 4 slot incantesimo aggiuntivi al giorno al rango più alto dei tuoi slot incantesimo da chierico. In questi slot puoi preparare solo @UUID[Compendium.pf2e.spells-srd.Item.Bane] o @UUID[Compendium.pf2e.spells-srd.Item.Bless]. Tutti i talenti e gli effetti che si riferiscono a un'aura di battaglia si riferiscono a questi incantesimi, indipendentemente dal fatto che siano stati lanciati con i tuoi slot incantesimo standard o con quelli della tua sorgente divina. Al 5° livello il numero di slot aggiuntivi aumenta a 5, e al 15° livello il totale degli slot aggiuntivi aumenta a 6. Le tue aure di battaglia usano la tua CD di classe invece della tua CD degli incantesimi.</p>
<p><strong>Adattamento della dottrina:</strong> Invece di scegliere una dottrina, segui il credo della battaglia. Al 1° livello ottieni i benefici del credo iniziale. Ottieni ulteriori benefici dal tuo credo ai livelli indicati.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Initial Creed] (1°): Sei addestrato nelle armature leggere e medie e hai competenza da esperto nei tiri salvezza su Tempra. Sei addestrato nelle armi marziali. Se l'arma preferita della tua divinità è un'arma semplice o un attacco senz'armi, ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Deadly Simplicity]. Al 13° livello, quando ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Divine Defense], ottieni anche competenza da esperto nelle armature leggere e medie.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Lesser Creed] (5°): Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi marziali, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico in un tiro per colpire con l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma. Il tuo grado di competenza per la tua CD di classe aumenta a esperto.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Moderate Creed] (9°): Ottieni @UUID[Compendium.pf2e.feats-srd.Item.Reactive Strike] come talento da chierico.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Greater Creed] (11°): I tuoi gradi di competenza per le statistiche modificatore per colpire con incantesimo e CD degli incantesimi aumentano a esperto.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Major Creed] (13°): Ottieni competenza da maestro con l'arma preferita della tua divinità. Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.True Creed] (15°): Il tuo grado di competenza per la tua CD di classe aumenta a maestro. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a maestro.</p>
<p>@UUID[Compendium.pf2e.classfeatures.Item.Final Creed] (19°): I tuoi gradi di competenza nelle armature leggere e medie, oltre che nella difesa senza armatura, aumentano a maestro. Il tuo grado di competenza per la tua CD di classe aumenta a leggendario.</p>`,

    'Anathema (Cleric)': `<p>Gli atti fondamentalmente opposti all'allineamento o agli ideali della tua divinità sono anatema per la tua fede. Imparare o lanciare incantesimi, compiere atti e usare oggetti che sono anatema per la tua divinità ti allontanano dalle grazie della tua divinità.</p>
<p>Lanciare incantesimi con il tratto malvagio è quasi sempre anatema per le divinità buone, e allo stesso modo lanciare incantesimi buoni è anatema per le divinità malvagie; analogamente, lanciare incantesimi caotici è anatema per le divinità legali, e lanciare incantesimi legali è anatema per le divinità caotiche. Un chierico neutrale che venera una divinità neutrale non ha questa limitazione, ma il suo allineamento potrebbe cambiare nel tempo se lancia spesso incantesimi o usa capacità di un certo allineamento. Allo stesso modo, lanciare incantesimi anatema per i precetti o gli scopi della tua fede potrebbe interferire con il tuo legame con la tua divinità. Ad esempio, lanciare un incantesimo per creare non morti sarebbe anatema per @UUID[Compendium.pf2e.deities.Item.Pharasma], la dea della morte. Nei casi dubbi, tu e il tuo GM stabilite quali atti sono anatema.</p>
<p>Se compi abbastanza atti anatema per la tua divinità, o se il tuo allineamento cambia in uno non consentito dalla tua divinità, perdi le capacità magiche derivanti dal tuo legame con la divinità. I privilegi di classe che perdi sono stabiliti dal GM, ma probabilmente includono la tua sorgente divina e tutto il tuo lancio di incantesimi divini. Puoi riottenere queste capacità solo se dimostri il tuo pentimento con un rituale @UUID[Compendium.pf2e.spells-srd.Item.Atone].</p>`,

    'Cloistered Cleric': `<p>Sei un chierico di chiesa, concentrato sulla magia divina e sul legame con i domini della tua divinità.</p>
<p><strong>Prima Dottrina (1°):</strong> Ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Domain Initiate].</p>
<p><strong>Seconda Dottrina (3°):</strong> Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a esperto.</p>
<p><strong>Terza Dottrina (7°):</strong> I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</p>
<p><strong>Quarta Dottrina (11°):</strong> Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</p>
<p><strong>Quinta Dottrina (15°):</strong> I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a maestro.</p>
<p><strong>Dottrina Finale (19°):</strong> I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a leggendario.</p>`,

    'Fifth Doctrine (Cloistered Cleric)': `<p>I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a maestro.</p>`,

    'Fifth Doctrine (Warpriest)': `<p>Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>`,

    'Final Creed': `<p>I tuoi gradi di competenza nelle armature leggere e medie, oltre che nella difesa senza armatura, aumentano a maestro. Il tuo grado di competenza per la tua CD di classe aumenta a leggendario.</p>`,

    'Final Doctrine (Cloistered Cleric)': `<p>I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a leggendario.</p>`,

    'Final Doctrine (Warpriest)': `<p>Ottieni competenza da maestro con l'arma preferita della tua divinità, il modificatore di attacco degli incantesimi e la CD degli incantesimi.</p>`,

    'First Doctrine (Cloistered Cleric)': `<p>Ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Domain Initiate].</p>`,

    'First Doctrine (Warpriest)': `<p>Sei addestrato nelle armature leggere e medie e hai competenza da esperto nei tiri salvezza su Tempra. Ottieni il talento generale @UUID[Compendium.pf2e.feats-srd.Item.Shield Block], una reazione per ridurre i danni con uno scudo. Se l'arma preferita della tua divinità è un'arma semplice o un attacco senz'armi, ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Deadly Simplicity]. Al 13° livello, se ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Divine Defense], ottieni anche competenza da esperto nelle armature leggere e medie.</p>`,

    'Fourth Doctrine (Cloistered Cleric)': `<p>Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</p>`,

    'Fourth Doctrine (Warpriest)': `<p>I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</p>`,

    'Greater Creed': `<p>I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</p>`,

    'Initial Creed': `<p>Sei addestrato nelle armature leggere e medie e hai competenza da esperto nei tiri salvezza su Tempra. Sei addestrato nelle armi marziali. Se l'arma preferita della tua divinità è un'arma semplice o un attacco senz'armi, ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Deadly Simplicity]. Al 13° livello, quando ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Divine Defense], ottieni anche competenza da esperto nelle armature leggere e medie.</p>`,

    'Lesser Creed': `<p>Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi marziali, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma. Il tuo grado di competenza per la tua CD di classe aumenta a esperto.</p>`,

    'Major Creed': `<p>Ottieni competenza da maestro con l'arma preferita della tua divinità. Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>`,

    'Moderate Creed': `<p>Ottieni @UUID[Compendium.pf2e.feats-srd.Item.Reactive Strike] come talento da chierico.</p>`,

    'Second Doctrine (Cloistered Cleric)': `<p>Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a esperto.</p>`,

    'Second Doctrine (Warpriest)': `<p>Sei addestrato nelle armi marziali.</p>`,

    'Third Doctrine (Cloistered Cleric)': `<p>I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</p>`,

    'Third Doctrine (Warpriest)': `<p>Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi marziali, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</p>`,

    'True Creed': `<p>Il tuo grado di competenza per la tua CD di classe aumenta a maestro. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a maestro.</p>`,
    'Warpriest': `<p>Ti sei addestrato nella dottrina più militante della tua chiesa, concentrandoti sia sugli incantesimi sia sul combattimento.</p>
<p><strong>Prima Dottrina (1°):</strong> Sei addestrato nelle armature leggere e medie e hai competenza da esperto nei tiri salvezza su Tempra. Ottieni il talento generale @UUID[Compendium.pf2e.feats-srd.Item.Shield Block]{Parare con lo Scudo}, una reazione per ridurre i danni con uno scudo. Se l'arma preferita della tua divinità è un'arma semplice o un attacco senz'armi, ottieni il talento da chierico @UUID[Compendium.pf2e.feats-srd.Item.Deadly Simplicity]{Semplicità Letale}. Al 13° livello, se ottieni il privilegio di classe @UUID[Compendium.pf2e.classfeatures.Item.Divine Defense]{Difesa Divina}, ottieni anche competenza da esperto nelle armature leggere e medie.</p>
<p><strong>Seconda Dottrina (3°):</strong> Sei addestrato nelle armi marziali.</p>
<p><strong>Terza Dottrina (7°):</strong> Ottieni competenza da esperto con l'arma preferita della tua divinità, le armi marziali, le armi semplici e gli attacchi senz'armi. Quando ottieni un successo critico con un tiro per colpire usando l'arma preferita della tua divinità, applichi l'effetto di specializzazione critica dell'arma; puoi usare la tua CD degli incantesimi al posto della tua CD di classe.</p>
<p><strong>Quarta Dottrina (11°):</strong> I tuoi gradi di competenza per il modificatore di attacco degli incantesimi e la CD degli incantesimi aumentano a esperto.</p>
<p><strong>Quinta Dottrina (15°):</strong> Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>
<p><strong>Dottrina Finale (19°):</strong> Ottieni competenza da maestro con l'arma preferita della tua divinità, il modificatore di attacco degli incantesimi e la CD degli incantesimi.</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const CLERIC_PENDING_IT: readonly string[] = [];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const CLERIC_TEST_EXCEPTIONS: FeatureTestExceptions = {
    'Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'First Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'Second Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'Third Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'Fourth Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'Fifth Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
    'Final Doctrine': { reason: "Il testo EN e' solo un elenco di rimandi alle schede 'Ecclesiastico' / 'Soldato della Fede': l'IT ne riporta i benefici (UI IT).", numbers: true, length: true },
};
