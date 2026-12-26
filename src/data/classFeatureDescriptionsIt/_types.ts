/** Eccezione motivata ai controlli automatici del test di parita' (src/data/classFeatureDescriptionsIt.test.ts). */
export interface FeatureTestException {
    /** Perche' la traduzione legittimamente non rispetta il controllo (obbligatorio). */
    reason: string;
    /** Salta il confronto dei token numerici EN/IT (es. numeri scritti in lettere in uno dei due testi). */
    numbers?: boolean;
    /** Salta il controllo delle parole inglesi residue (es. nome proprio o citazione in originale). */
    english?: boolean;
    /** Salta il controllo del rapporto di lunghezza IT/EN. */
    length?: boolean;
    /**
     * L'EN contiene solo segnaposto `@Localize[...]` (il testo reale sta nelle chiavi di localizzazione Foundry, non nel JSON):
     * l'IT ne contiene il testo espanso, quindi salta il confronto delle annotazioni (e dei numeri/lunghezza, da dichiarare a parte).
     */
    localize?: boolean;
}

/** Chiave = nome EN del privilegio. */
export type FeatureTestExceptions = Record<string, FeatureTestException>;
