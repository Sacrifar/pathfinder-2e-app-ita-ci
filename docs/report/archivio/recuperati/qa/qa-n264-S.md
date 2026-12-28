# QA n264-S: ricontrollo nel browser (porta 5191, 8d7ef78e0)

Fonti: `fix-stampa-seguiti.md` righe 1-16 (S1-S16); `fix-inventore-seguiti.md`, 4 righe a elenco (I1-I4).
Fixture delle righe Inventore: `DCP12-inventore-lanciatore-L3`, livelli 3, 7 e 15 cambiati dall'interfaccia, modifiche scelte dal menu. Nessun log di errore in console.
**Totale: 20 righe, 19 OK, 1 KO (bassa). Fuori lista: 1 media, 1 bassa.** Nessun NP.
Le righe di stampa hanno la stessa geometria a 1440 e a 375 (la pagina è A4): a 375 ho ripetuto i passi e i testi, non un'impaginazione diversa.

| n. | fonte | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | stampa-seguiti:1 | OK | OK | OK | OK | 1440 / 375 | OK | «Lanciatore +8 (Propulsiva, Incremento di gittata 9 m) 1d4+1»; menu con Lanciaproiettili scelto e le altre sei più «— Nessuna —»; nessuna spunta torretta a L3. |
| 2 | stampa-seguiti:2 | OK | OK | OK | OK | 1440 / 375 | OK | A L7 «Configurazione a Torretta (liv. 7)» si sceglie nel secondo posto; la spunta compare spenta. |
| 3 | stampa-seguiti:3 | OK | OK | OK | OK | 1440 / 375 | OK | 18 m, 1d6+1 (finestra dadi «Lanciatore: Danno»); Schianto e Lama invariati. La Velocità è «0 m (Immobilizzato)» come da inventore-seguiti:1 (la vecchia attesa «7,5 m (Immobilizzato)» è superata). |
| 4 | stampa-seguiti:4 | OK | OK | OK | OK | pagina A4 (stessa geometria a 1440 e 375) | OK | Lanciatore 1d4+1, 9 m, poi la torretta 1d6+1, 18 m. La frase della torretta sta nella riga piccola sotto il Colpo, unita ai tratti da una virgola. |
| 5 | stampa-seguiti:5 | OK | OK | OK | OK | 1440 / 375 | OK | «Range Increment 30/60 ft», «Turret form (1 action, manipulate trait)», «(Immobilized)». La riga chiede l'EN; l'IT corrispondente è quello delle righe 1-4. |
| 6 | stampa-seguiti:6 | OK | OK | KO | OK | 1440 / 375 | KO | Vedi KO-1: a 375 in italiano la casella sta sopra il suo testo. Nessun contenuto esce dalla finestra. |
| 7 | stampa-seguiti:7 | OK | OK | OK | OK | 1440 / 375 | OK | `DCP7-evocatore-bestia-L10`: «Sensi: Visione crepuscolare» / «Senses: Low-Light Vision» nella scheda Compagni e a pagina 5 della stampa. |
| 8 | stampa-seguiti:8 | OK | OK | OK | OK | 1440 / 375 | OK | `Q22e-elfo-antico-L1`: barra in alto (1440), linguetta Profilo (375, lì non c'è barra dei sensi) e pagina 1 della stampa. |
| 9 | stampa-seguiti:9 | OK | OK | OK | OK | 1440 / 375 | OK | «Velocità 7,5 m, scalata 3 m» / «Speed 25 ft, climb 10 ft»; testo di Arti da Scalata in fondo al blocco. |
| 10 | stampa-seguiti:10 | OK | OK | OK | OK | 1440 / 375 | OK | CA 30 → 26, torretta si spegne. Le due caselle a 375 IT: vedi KO-1. |
| 11 | stampa-seguiti:11 | OK | OK | OK | OK | 1440 / 375 | OK | Schianto «(Lotta, Sgambetto, Disarmo)» / «(Grapple, Trip, Disarm)». |
| 12 | stampa-seguiti:12 | OK | OK | OK | OK | 1440 / 375 | OK | Infuocata accesa: «+ 1d6» sui tre Colpi, pulsanti «1d4+1+1d6», finestra dadi con «+1d6 fuoco». |
| 13 | stampa-seguiti:13 | OK | OK | OK | OK | pagina A4 (stessa geometria a 1440 e 375) | OK | Numeri normali, righe a parte, testi delle modifiche. Scheda larga 344 px senza scorrimento, nessun testo troncato, finisce molto prima del fondo pagina. |
| 14 | stampa-seguiti:14 | OK | OK | OK | OK | 1440 / 375 | OK | Acrobazia +20 → +21; cambiando runa la spunta si spegne e resta spenta tornando. |
| 15 | stampa-seguiti:15 | OK | OK | OK | OK | 1440 / 375 | OK | «Tipo di energia della runa»; con Fuoco «Resistenza 5: Fuoco» / «Resistance 5: Fire». |
| 16 | stampa-seguiti:16 | OK | OK | OK | OK | pagina A4 | OK | Stampa: TS normali +19/+20/+18 e riga «Antimagia: …; Tempra +20, Riflessi +21, Volontà +19». EN: etichette da `en.ts` (il report non dà il testo inglese per le righe 9-16). |
| 17 | inventore-seguiti:1 | OK | OK | OK | OK | 1440 / 375 | OK | Accesa: 0 m (Immobilizzato), 18 m, 1d6+1. Spenta: 7,5 m, 9 m, 1d4+1. |
| 18 | inventore-seguiti:2 | OK | OK | OK | OK | pagina A4 | OK | «7,5 m (a torretta: 0 m, Immobilizzato)» con la spunta spenta e accesa; EN «25 ft (as a turret: 0 ft, Immobilized)». |
| 19 | inventore-seguiti:3 | OK | OK | OK | OK | 1440 / 375 | OK | «Velocità 0 m (forma a muro)», nessun pulsante di tiro (18 → 0 → 18); stampa «7,5 m (a muro: 0 m)», con la torretta scelta «(a torretta: 0 m, Immobilizzato; a muro: 0 m)». Casella a 375 IT: vedi KO-1. |
| 20 | inventore-seguiti:4 | OK | OK | OK | OK | 1440 / 375 | OK | `/browse/feats` e `/browse/backgrounds`: «Occhi del Jotun» ed «Esperimento Magico» dicono «scurovisione», zero «visione al buio»; EN «darkvision». |

## KO

**KO-1 (bassa), riga 6.** Passi: `DCP12-inventore-lanciatore-L3` a L7, 375 px, italiano, finestra Inventore → Innovazione → «Configurazione a Torretta». Si vede la casella da sola su una riga (y 319-341) e il testo «Forma a torretta (1 azione, tratto Manipolare)» sotto (y 349). Con il Muro a L15 le due caselle si alternano ai due testi e non si capisce quale casella va con quale scritta. Atteso: casella e testo sulla stessa riga (testo che va a capo accanto alla casella), come fa la spunta torretta a 1440. In inglese oggi stanno in riga per 1 px (etichetta 288 px su 289 disponibili): il rimedio non deve contare sulla lunghezza del testo. Regola coinvolta (grep): `src/styles/inventor-modal.css:363` (`.inventor-mod-slot` con `flex-wrap: wrap`) e `:365` (`.inventor-mod-slot-label`).

## Fuori lista

- **Media (arma del personaggio e costrutto).** Con la runa d'arma Infuocata il tiro del critico non tira né ricorda il danno persistente. Sul personaggio: `Q01-guerriero-arsenale-L12` con la runa sulla Spada Lunga accesa → Colpo → «Critico»: formula «(2d8+7+1d6) ×2», nessun 1d10. Sul costrutto con la Chiave di Volta (riga 12): «Danno critico (×2)» = «(1d4+1+1d6) ×2»; il testo della runa sotto il menu nomina l'1d10, il tiro no. Atteso: 1d10 danni persistenti da fuoco sul critico (2d10 per la Superiore), proposti o ricordati al momento del tiro. Regola: GM Core, «Flaming» (.txt riga 13757); anche `src/data/weaponRunes.ts:79`. Limiti della prova: runa seminata (non aggiunta da «Opzioni arma»), premuto solo il pulsante del danno critico, nessun tiro per colpire con la CA (le note di esito non sono state lette); non ho confrontato una base più vecchia e non ho provato le altre rune.
- **Bassa.** Carta del costrutto: «CA 22 ·Percezione +10» / «AC 22 ·Perception +10», manca lo spazio dopo il punto mediano (IT ed EN, tutte le larghezze). `src/components/desktop/InventorModal.tsx:586`.

## Fixture create

Nessuna nel repo: solo le fixture esistenti, in profili nello scratchpad. Le righe usano modifiche fatte dall'interfaccia. Unica semina, per il fuori lista: `Q01-guerriero-arsenale-L12` con `propertyRunes: ['flaming']` sulla Longsword e `activeConditionalDamage: ['flaming']`.

## Non verificato

- Nessun PDF generato: la stampa è controllata con la media `print` emulata e le misure del DOM.
- A 375 lo scatto della pagina di stampa è tagliato al bordo della finestra: la geometria è la stessa di 1440, ma non ho controllato se l'anteprima a schermo sul telefono si può scorrere.
- La riga 13 è stampata con le spunte di torretta, muro e rune, non con Armamento Avanzato.
