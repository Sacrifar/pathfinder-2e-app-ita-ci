# Revisione #708: innati, terzo giro (claude/fix-innati-3, punta a12b00f81)

- **Base:** `lavoro/migliorie-6`, ultima unione cd7aa28f4.
- **Come:** revisione in sola lettura (diff, `--remerge-diff` delle due unioni, description JSON, War of Immortals). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 0 basse. Approvabile.

## `innateSlugResolution.test.ts`: era sbagliato il test, non il codice
- **Chi l'ha rotto:** il commit 68de20749, «incantesimi del drago del benefattore (Dracomancer) e del peccato (Avenging Runelord)…», del branch `claude/fix-innati-limiti`, cioè la **#704**. È entrato nella base con fa21c0bd4.
- **Cosa fa il codice:** in `getInnateSpellsFromSource`, nel ramo a scelta singola, ora accetta `singleId` solo se è un incantesimo (`getSpellById ?? getSpellBySlug`). Il motivo è scritto nel commento: «`choices[0]` may belong to another question of the feat (the Runelord's skill)».
  - È un controllo voluto e giusto. Altrimenti la risposta di un'altra domanda del talento, per esempio l'abilità del Runelord, diventerebbe un incantesimo innato fantasma.
- **Perché il test era sbagliato:** usava la scelta finta `'bless-id-placeholder'`, che non è un incantesimo. Il suo scopo è un altro: controllare che il registro risolva il talento salvato per `rawId` o per slug. La scelta di prova era solo un riempitivo.
  - V l'ha sostituita con Bless vero (`XSujb7EsSwKl19Uu`, nella lista di Extraplanar Supplication, come in `innateSpellSourcesAncestry.test.ts` con Bane). Ora il test prova di nuovo ciò che deve provare, e il codice non cambia.
- **Le schede salvate non ne risentono:** contengono `_id` o slug veri, che si risolvono come prima.
- **Da sapere:** la base è rossa da quando è stata unita la #704. Il test è nella suite principale: né i controlli dell'unione della #704 né la mia revisione della #704 l'hanno visto.

## Conflitti con la base: risolti bene
- **`qaFixtures.ts`**, in tutte e due le unioni (d0b4d1654 e cd7aa28f4): `BASE_SPECS` contiene `QA_SPECS_OGGETTI_ALTRI`, `QA_SPECS_SCUDI` e `QA_SPECS_INNATI3`, ognuna una volta sola.
- **`itemSpellFrequency.dom.test.tsx`:** sono rimasti tutti e due i casi nuovi, uno per lato:
  - l'oggetto creato dal giocatore con frequenza oraria, cioè «Disponibile di nuovo» sulla riga innata (#708);
  - la Verga della Negazione con `recharge` (#706).
  - Le chiusure `});` sono a posto e non c'è nessun caso doppio.

## Gli 8 punti
1. **Oggetti creati, frequenza oraria:** `restoreCustomItemSpell` e il riposo ridanno l'uso, come per gli oggetti ufficiali. Il test lo prova sulla riga innata.
2. **Form of the Beloved Mother:**
   - il testo dice «spend an additional action casting animal form to also cast 5th-rank Slither … you're unaffected … If you Dismiss animal form, the effects of slither end as well»;
   - la riga Strisciare di 5° rango ha la condizione scritta, e la linguetta Forma offre solo il serpente;
   - l'uso proprio di Strisciare, non bloccato, va bene per una scheda da tavolo: si può lanciare solo con la forma, che è comunque una volta al giorno.
3. **Shape of the Cloud Dragon:**
   - le statistiche del talento corrispondono: jaws 2d10 perforanti + 1d12 elettricità, claw 3d10, tail 3d10 (portata 3 m), horn 3d8 perforanti (portata 3 m), soffio cono 9 m 6d12 elettricità;
   - a rango 8 si aggiungono i «+4d6» della Forma di Drago («Your Dragon Breath deals an additional 4d6 damage»), con attacco +28 e danni +12 dello stesso rango;
   - i ranghi 7, 8 e 9 ai livelli 14, 16 e 18 corrispondono al testo.
4. **Nomi dei draghi:** Nuvole, Raffica, Gioia e Runico sono i nomi approvati.
5. **Punti Mitici:** il PG conta come mitico se ha un talento effettivo col tratto `mythic`, letto da `getEffectiveFeats`, quindi rispetta il livello. Senza una scelta della Chiamata è il criterio più sicuro.
6. **Competenza mitica:**
   - War of Immortals, riga 3534: «Your proficiency bonus when using mythic proficiency is 10 plus your level»;
   - Advanced Runelord Magic: «Use mythic proficiency to determine any attack rolls or spell DCs»;
   - nel codice attacco = car. + 10 + livello e CD = 10 + attacco, in una striscia a parte che non viene fusa con quella degli innati a Carisma;
   - Advanced Runelord Magic (livello 18, «heightened to … half your level rounded up») e i ranghi 8° e 9° dei peccati sono aggiunti.
7. **Accidia:** Teleport al 6° (Rival Academies, «6th: collective transposition, teleport»), con errata EN e testo IT. Chiude il B1 della mia revisione della #704.
8. **Condizioni di lancio**, campione letto sulle description:
   - Glass Skin «on yourself», Pinch Time «you can target only yourself», Kaiju's Footfalls «targeting yourself»: tutte «solo su di te»;
   - Desperate Wish «only while in sentinel form» è legata all'effetto Starlit Transformation, che è in libreria;
   - Accursed Magic «only while within your curse maelstrom state» ha la spunta sulla riga (lo stato non è in libreria), e vale per tutte e tre le righe;
   - Fey Cantrips «You gain Figment and Light…», con Kirakor che aggiunge Individuare il Magico e Draxie Prestidigitazione;
   - blocco solo dove lo stato è verificabile, testo altrove: coerente con la scheda da tavolo e con la regola del pannello situazionale (le spunte stanno sulla riga e bloccano davvero il «Lancia»);
   - la guardia rilegge le description di tutte le fonti, e le 10 esclusioni hanno il motivo nel test.

## Nomi italiani nuovi (Decisioni di V), da far confermare
«competenza mitica», «Mitico», «gemma sulla fronte», «Sede del Potere», «verme purpureo», «identità da vigilante» / «identità sociale», «forma di falso sacerdote», «forma di sentinella», «Fray» lasciato in inglese. «Trance dei Sogni a Occhi Aperti» e «Vortice della Maledizione» sono già nell'app.
- Consiglio: «Fray» in inglese è coerente con gli altri nomi propri di luoghi e cose non tradotti; tutto il resto è descrittivo e non ha problemi.

## Fuori lista (di V, preesistenti)
- `StatsHeader.tsx` non è usato e scrive ancora «Punti Eroe»: da togliere.
- Le attivazioni orarie degli oggetti creati e dei materiali non hanno «Disponibile di nuovo».
- Pest Form di Cat Sith e Cursed Bluebird, e Form of the Dragon: la forma ammessa è solo scritta e non è bloccata nella linguetta Forma.
- Kitsune Spell Familiarity offre ancora Suono Fantasma invece di Figment.
