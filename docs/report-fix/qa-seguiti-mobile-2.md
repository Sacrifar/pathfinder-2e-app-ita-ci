# QA-D seguiti (mobile 375x812) — report

> Cartella di lavoro QA-D (script, PG in `chars/`, screenshot in `shots/`): `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\ab3d139a-203d-4e2f-b16a-4f003bbfa27d\scratchpad\qa\`

- Sessione QA-D, brief di Coord-B (percorsi rimasti di QA-B: P6b, P7, P8). Base: punta 91acc66a del worktree del coordinatore (branch `lavoro/seguiti-registro`).
- Dev server: porta **5194** (avviato da QA-D; stato a fine lavoro in fondo). Playwright 1.64.1 (cartella `node_modules` copiata da QA-B), un solo Chromium.
- Viewport 375x812 (mobile), lingua IT salvo dove indicato.
- PG: derivati da `scripts/qa/fixtures/F-guerriero-monk-dedication-L16.json` (script `mk2.cjs`): `qa-sr17b` = Guerriero 12, retaggio versatile Naari, Blessed One Dedication (slot archetipo, lv 2) + Efreeti Magic (slot stirpe, lv 9). Nessun dato nuovo nel repo.

---

### P6b — sr17-ui-fonti (Guerriero 12 con Blessed One + Efreeti Magic, tab Incantesimi → Focus / Innati)
- Esito: **OK**
- Passi (mobile 375, IT): 1) PG `qa-sr17b` (Car 10): tab Incantesimi, sottotab «Incantesimi di focalizzazione / Rituali / Incantesimi innati». 2) Sottotab Focus: striscia «Incantesimi di focalizzazione (Divino) | Car +0 | Attacco incantesimo +14 | CD incantesimo 24 | Addestrato», sotto la riga «Imposizione delle Mani» (rango 1, tradizione non segnata). 3) Sottotab Innati: striscia «Incantesimi innati | Car +0 | Attacco +16 | CD 26 | Esperto», righe «Oggetto Illusorio» e «Ingrandire» (Efreeti Magic). 4) Rifatto con Car +2 (boost di creazione su Car): focus «Car +2, +16, CD 26, Addestrato»; innati «Car +2, +18, CD 28, Esperto». 5) «Lancia» su Imposizione delle Mani e clic sul nome (dettaglio): si apre il dettaglio (rango 1, Campione, Focalizzazione, Guarigione, Manipolare, Vitalità) senza avvisi.
- Atteso / osservato: come atteso. Differenza di 2 punti tra focus (divino, addestrato: livello 12 + 2 + Car) e innati (arcano, esperto: livello 12 + 4 + Car) = quella attesa dal report SR17; i valori «+17/CD 27» e «+19/CD 29» del brief corrispondono a Car +3, qui provato con Car +0 e +2 (stessa differenza). Nessun avviso di tradizione incompatibile in nessuna delle due sottotab.
- Nota: il «Lancia» dei focus non apre la finestra dadi su Imposizione delle Mani (nessun tiro: l'incantesimo non ha attacco né danno diretto; non è un difetto, il report SR17 parlava dei dadi solo per attacco/danno).
- Screenshot: shots/p6b-sub-Incantesimidifocalizzazione.png, shots/p6b-sub-Incantesimiinnati.png, shots/p6b2-dettaglio.png
- File sospetto: n.d.
- Gravità: —

### P7 — sr19b-editor-tradizione (select «Tradizione» nell'editor effetti custom)
- Esito: **KO parziale** (la select funziona; con «Nessuna» il salvataggio è bloccato)
- Passi (mobile 375, IT, Custom Pack → tab Talenti → «+ Nuovo» → nome → «Aggiungi effetto» = «Imposta competenza»): 1) Categoria di default «Abilità»: nessuna select «Tradizione». 2) Categoria «Attacco con incantesimo» e «CD degli incantesimi»: compare «Tradizione» con «Nessuna (il blocco di lancio) / Arcano / Divino / Occulto / Primordiale» (default «Nessuna»); categoria «Tiro salvezza»: la select sparisce. 3) Scelto «Occulto», cambio categoria attacco → CD: «Occulto» resta; verso «Tiro salvezza» la select sparisce e tornando ad «Attacco» riparte da «Nessuna» (corretto: il valore si azzera fuori dalle categorie incantesimo). 4) «Occulto» + Salva: talento nel pack con `{"kind":"set-proficiency","category":"spell-attack","rank":"trained","name":"occult"}`; «Modifica» riapre con «Occulto». 5) EN: etichetta «Tradition», opzioni «None (the spellcasting entry) / Arcane / Divine / Occult / Primal». 6) Nessun overflow orizzontale (select 46–329 px su 375), layout pulito.
- **KO**: con «Nessuna (il blocco di lancio)» — il valore di default, descritto in SR19b come «agisce sul blocco come prima» — il pulsante **Salva è disabilitato** e compare «Un campo obbligatorio è vuoto». Ripro: nuovo talento, effetto Imposta competenza, categoria «Attacco con incantesimo» (o CD), senza toccare la tradizione → Salva disabilitato; scegliendo una tradizione si riabilita. Idem riaprendo un talento salvato con «Occulto» e rimettendo «Nessuna». Quindi l'opzione «Nessuna» non è salvabile: l'effetto senza tradizione (comportamento di prima di SR19b) non si può più creare dall'editor.
- Atteso / osservato: «Nessuna» salvabile e `name` assente / Salva disabilitato.
- Screenshot: shots/p7f-nessuna.png, shots/p7d-riaperto.png
- File sospetto: `src/components/desktop/CustomEffectEditor.tsx:214-217` (`validate` di `set-proficiency`: `x.category === 'perception' || x.name` richiede `name` anche per `spell-attack`/`spell-dc`; va esentata la categoria incantesimo).
- Gravità: media (funzione dichiarata non utilizzabile, ma aggirabile scegliendo una tradizione)

### P8 — sr10-condizioni-custom (punti 1-3) + sr15-etichetta-lore
- Esito: **OK** (nessun KO; una nota cosmetica)
- Passi (mobile 375, IT salvo EN indicato; PG `qa-plain` Guerriero 8, background Guerriero → «Conoscenza (Guerra)» a +10): 1) Equipaggiamento → «+ Aggiungi equip.» → «+ Crea oggetto personalizzato» «Anello QA»: «Aggiungi modificatore» → Tipo «Bonus / penalità», «Si applica a» → ultima voce «Una Conoscenza specifica» → compare «Nome della Conoscenza» (placeholder «es. Arcana»); «Warfare», tipo «di oggetto», +1; «Aggiungi attivazione» «Scatto QA», 1 uso «Per» settimana (opzioni giorno/ora/incontro/settimana). Salvato: `selector: "skill-warfare-lore"`, `frequency {max:1, per:"week"}`. 2) **sr15, etichetta**: dettaglio oggetto, riga del bonus «+1 di oggetto - Conoscenza (Guerra)» (IT) e «+1 item - Warfare Lore» (EN), non lo slug; col messaggio «Inattivi: l'oggetto deve essere indossato…» finché non indossato. 3) **sr10 punto 2**: Abilità: «Conoscenza (Guerra) +10» con l'oggetto non indossato; dopo averlo messo su «Indossato» (select «Pronto» → «Indossato») «+11» con Ogg +1; EN «Lore +11 … Item +1». 4) **sr10 punto 1**: scheda Difesa → Riposo → tab «Riposo lungo»: senza usi spesi la casella NON compare; dopo «Usa» sull'attivazione settimanale (0/1) compare «È passata una settimana: ripristina anche le attivazioni settimanali (1 uso/i speso/i)»; «Esegui Riposo Lungo» SENZA spunta → `uses` resta `{act:1}` (uso speso), casella ancora presente; con la spunta → `uses: {}` (uso tornato); dopo il riposo la casella sparisce. 5) **sr10 punto 3**: secondo oggetto «Orologio QA» con attivazione 2 usi/ora: dopo 2 «Usa» «0/2 · ora» e compare «Ripristina usi»; il clic riporta a «2/2 · ora» e `uses` vuoto; con un uso ora speso, il Riposo lungo NON mostra la casella settimanale e dopo il riposo lungo l'uso ora resta speso (reset manuale, come previsto).
- Atteso / osservato: come atteso su tutti i punti.
- Nota cosmetica: nel dialogo Riposo lungo la casella settimanale sta subito sopra il pulsante verde «Esegui Riposo Lungo (8 ore)» con poco spazio (testo che va a capo su 3 righe a 375 px); leggibile e cliccabile, nessun overflow. SR10 stesso lo segnalava («etichetta non stilizzata»).
- Screenshot: shots/p8g-riposo-lungo.png, shots/p8j-det.png, shots/p8k-it-skills0.png
- File sospetto: n.d. (nota cosmetica: `src/components/desktop/RestModal.tsx`, casella `weekPassed`)
- Gravità: cosmetica (solo la nota)

## Stato a fine lavoro
- Fatti: P6b (OK), P7 (KO parziale: «Nessuna» non salvabile), P8 (OK).
- Console: nessun errore o warning rilevante in nessuno script (solo i `[proficiency]` e la meta apple-mobile-web-app, rumore noto).
- Anomalie fuori lista: (1) P7: il talento salvato col solo effetto «Imposta competenza» mostra in Anteprima «Imposta competenza: Addestrato», senza categoria né tradizione (informazione povera, cosmetica; non indagata).
- Non verificato: desktop 1440 (fuori lista); P8 punto 4 del report SR10 (Catfolk Nine Lives, non nella lista); la regola `getFocusSpellStats` con due fonti focus (solo test unitari, non in browser).
- Dev server 5194 avviato da QA-D: vedi messaggio a Coord-B per lo stato finale; Chromium chiuso da `done()` a fine di ogni script.

