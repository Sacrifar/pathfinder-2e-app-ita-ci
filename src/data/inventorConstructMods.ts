/**
 * Construct modifications of the Inventor (Guns & Gears): unlike the armor and weapon ones they have no class-feature file, they are only
 * listed in the text of Construct Innovation (initial), Breakthrough Innovation and Revolutionary Innovation. The numbers are applied by
 * utils/inventorConstruct.ts; `summary` / `summaryIt` are the short text shown in the Inventor window and on the printed card.
 */
export interface ConstructModification {
    name: string;
    /** Slot level it needs: 1 initial, 7 breakthrough, 15 revolutionary */
    level: 1 | 7 | 15;
    /** «You must have the … modification to select this modification» (slugs) */
    requires?: string[];
    summary: string;
    summaryIt: string;
}

export const CONSTRUCT_MODIFICATION_LIST: ConstructModification[] = [
    {
        name: 'Accelerated Mobility', level: 1,
        summary: "The construct's Speed increases to 40 feet.",
        summaryIt: 'La Velocità del costrutto aumenta a 12 m.',
    },
    {
        name: 'Amphibious Construction', level: 1,
        summary: 'The construct gains a swim Speed of 25 feet.',
        summaryIt: 'Il costrutto ottiene una Velocità di nuoto di 7,5 m.',
    },
    {
        name: 'Increased Size', level: 1,
        summary: 'The construct is Large.',
        summaryIt: 'Il costrutto è di taglia Grande.',
    },
    {
        name: 'Manual Dexterity', level: 1,
        summary: "The construct has hands or similar appendages: it can perform manipulate actions with up to two of its limbs. It still can't wield weapons or held items without the companion trait, or activate items.",
        summaryIt: 'Il costrutto ha mani o appendici simili: può compiere azioni con il tratto Maneggiare con due dei suoi arti. Non può impugnare armi o oggetti privi del tratto compagno né attivare oggetti.',
    },
    {
        name: 'Projectile Launcher', level: 1,
        summary: 'Ranged unarmed attack: 1d4 bludgeoning or piercing, propulsive, range increment 30 feet.',
        summaryIt: "Attacco senz'armi a distanza: 1d4 contundente o perforante, propulsiva, incremento di gittata 9 m.",
    },
    {
        name: 'Sensory Array', level: 1,
        summary: 'The construct gains low-light vision, darkvision and imprecise tremorsense 30 feet.',
        summaryIt: 'Il costrutto ottiene visione crepuscolare, scurovisione e percezione tellurica imprecisa 9 m.',
    },
    {
        name: 'Wonder Gears', level: 1,
        summary: 'The construct is trained in Intimidation, Stealth and Survival.',
        summaryIt: 'Il costrutto è addestrato in Intimidazione, Furtività e Sopravvivenza.',
    },
    {
        name: 'Advanced Weaponry', level: 7,
        summary: "One of the construct's unarmed attacks gains an initial weapon modification, meeting its requirements (never Complex Simplicity).",
        summaryIt: "Un attacco senz'armi del costrutto ottiene una modifica iniziale d'arma, rispettandone i requisiti (mai Semplicità Complessa).",
    },
    {
        name: 'Antimagic Construction', level: 7,
        summary: '+2 circumstance bonus to all saving throws and AC against spells.',
        summaryIt: 'Bonus di circostanza +2 a tutti i tiri salvezza e alla CA contro gli incantesimi.',
    },
    {
        name: 'Climbing Limbs', level: 7,
        summary: 'The construct gains a climb Speed equal to half its land Speed (rounded down to 5 feet).',
        summaryIt: 'Il costrutto ottiene una Velocità di scalata pari a metà della Velocità sul terreno (arrotondata per difetto a multipli di 1,5 m).',
    },
    {
        name: 'Durable Construction', level: 7,
        summary: "The construct's maximum HP increase by your level.",
        summaryIt: 'I PF massimi del costrutto aumentano di un valore pari al tuo livello.',
    },
    {
        name: 'Marvelous Gears', level: 7, requires: ['wonder-gears'],
        summary: 'The construct is expert in Intimidation, Stealth and Survival, or master where it was already expert. With Revolutionary Innovation: master, or legendary.',
        summaryIt: "Il costrutto diventa esperto in Intimidazione, Furtività e Sopravvivenza, o maestro dove era già esperto. Con l'Innovazione Rivoluzionaria diventa maestro, o leggendario.",
    },
    {
        name: 'Turret Configuration', level: 7, requires: ['projectile-launcher'],
        summary: 'With 1 action (manipulate) the construct turns into a turret or back: as a turret it is immobilized, the Projectile Launcher deals d6 and its range increment is 60 feet.',
        summaryIt: 'Con 1 azione (tratto Maneggiare) il costrutto si trasforma in torretta o torna normale: da torretta è Immobilizzato, il Lanciaproiettili infligge d6 e ha un incremento di gittata di 18 m.',
    },
    {
        name: 'Flight Chassis', level: 15,
        summary: 'The construct gains a fly Speed of 25 feet.',
        summaryIt: 'Il costrutto ottiene una Velocità di volo di 7,5 m.',
    },
    {
        name: 'Miracle Gears', level: 15, requires: ['marvelous-gears'],
        summary: 'Intelligence modifier +2, a language among those you know, actions that need greater Intelligence (Coerce, Decipher Writing), legendary in two Intelligence- or Charisma-based skills.',
        summaryIt: 'Modificatore di Intelligenza +2, una lingua tra quelle che conosci, azioni che richiedono più Intelligenza (come Costringere e Decifrare Scritti), leggendario in due abilità basate su Intelligenza o Carisma.',
    },
    {
        name: 'Resistant Coating', level: 15,
        summary: 'Resistance 5 to all damage (except adamantine).',
        summaryIt: "Resistenza 5 a tutti i danni (tranne l'adamantio).",
    },
    {
        name: 'Runic Keystone', level: 15,
        summary: "The construct holds a property rune: an armor rune affects the construct, a weapon rune its unarmed attacks, following the rune's requirements. Runes that change shape or appearance have no effect.",
        summaryIt: "Il costrutto ospita una runa di proprietà: una runa d'armatura ha effetto sul costrutto, una runa d'arma sui suoi attacchi senz'armi, rispettandone i requisiti. Le rune che modificano forma o aspetto non hanno effetto.",
    },
    {
        name: 'Wall Configuration', level: 15,
        summary: "2-action activity (manipulate): the construct becomes a thin wall up to 10 feet tall and 30 feet long through its space. As a wall it can only transform back, is off-guard and takes a further -2 status penalty to AC; the wall blocks line of sight and effect unless the construct has half its maximum HP or fewer.",
        summaryIt: 'Attività da 2 azioni (tratto Maneggiare): il costrutto diventa un muro sottile alto fino a 3 m e lungo 9 m che passa per il suo spazio. Finché è un muro può solo tornare normale, è Impreparato e subisce un’ulteriore penalità di status −2 alla CA; il muro blocca la linea di vista e di effetto, a meno che il costrutto abbia metà dei PF massimi o meno.',
    },
];
