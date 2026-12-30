/**
 * Predicati «la carta lo dice?» dell'audit «compagni»: ogni regola si riconosce dal VALORE atteso (numero, portata, effetto) accanto alla sua
 * etichetta, mai dal solo nome. Le carte finte che li provano stanno in compagniCarte.audit.test.ts.
 * `text` e' il testo visibile della carta. Le forme accettate sono «Etichetta: valore» / «Etichetta +valore»: una correzione dell'app scritta in un
 * altro modo lascia la riga del difetto, e allora si adegua il predicato.
 */

/** Il numero finisce li': ne' altre cifre ne' decimali («7» non e' «70» ne' «7,5») */
const END = '(?!\\d|[,.]\\d)';
const matches = (pattern: string, text: string) => new RegExp(pattern, 'i').test(text);
/** «Etichetta 8», «Etichetta: +8», «Etichetta (+8)» */
const labelled = (label: string, value: number, text: string) => matches(`\\b${label}\\s*:?\\s*\\(?\\+?${value}${END}`, text);

export const familiarSenses = (text: string) => matches('\\b(?:senses|sensi)\\b[^.]{0,80}?(?:low-light vision|visione crepuscolare)', text);

export const familiarSkill = (text: string, skill: string, value: number) => labelled(skill, value, text);

/** L'etichetta («Other skills» / «Altre abilità») e subito dopo il livello del padrone, senza altri numeri in mezzo */
export const statesOtherSkills = (text: string, level: number) => matches(`(?:other skills|altre abilit(?:à|a'))[^+\\d]{0,40}\\+?${level}${END}`, text);

/** PF correnti sul massimo («30 / 35», anche con il corrente in un campo) e un comando (pulsante o campo) per cambiarli */
export const familiarCurrentHp = (viewMarkup: string, max: number) =>
    /<button|<input/.test(viewMarkup) && new RegExp(`/\\s*${max}${END}`).test(viewMarkup.replace(/<[^>]+>/g, ' '));

/** Olfatto tra i sensi, con la portata */
export const familiarScent = (text: string) => matches('\\b(?:senses|sensi)\\b[^.]{0,120}?\\b(?:scent|olfatto)\\b[^.;]{0,30}?(?:30 ft|9 m)\\b', text);

const SKILLS_FOR_SKILLED = 'Arcana|Athletics|Crafting|Deception|Diplomacy|Intimidation|Medicine|Nature|Occultism|Performance|Religion|Society|Survival|Thievery';

/** Abile: un'abilita' (non Acrobazia ne' Furtivita') col modificatore livello + caratteristica degli incantesimi */
export const familiarSkilled = (text: string, value: number) => labelled(`(?:${SKILLS_FOR_SKILLED})`, value, text);

export const companionSenses = (text: string) => matches('\\bScent \\(imprecise, 30 ft\\)', text);

/** Beneficio di Supporto del lupo: l'etichetta e il suo effetto, -5 piedi alla Velocita' */
export const companionSupport = (text: string) => matches('support benefit[\\s\\S]{0,400}?[-–−]5[- ]f(?:oo|ee)?t', text);

export const companionSkill = (text: string, skill: string, value: number) => matches(`\\b${skill}\\s*:?\\s*\\+${value}${END}`, text);

export const companionSpeed = (text: string, feet: number) => matches(`\\bSpeed\\s*:?\\s*${feet} ft\\b`, text);

/** Il compagno di classe e' nella scheda Compagni se c'e' il suo Colpo con il suo bonus di attacco */
export const classCompanionShown = (text: string, attack: number) => matches(`\\bJaws\\b(?:\\s*\\[\\d\\])?\\s*\\+${attack}${END}`, text);

export const eidolonSkill = (text: string, skill: string, value: number) => matches(`\\b${skill}\\s*:?\\s*\\+${value}${END}`, text);

export const eidolonArmorClass = (text: string, value: number) => labelled('AC', value, text);

export const cardStat = (text: string, label: 'AC' | 'HP', value: number) => labelled(label, value, text);
