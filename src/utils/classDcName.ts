import { classes } from '../data';

/**
 * `classDC.classType` reaches the GM stored as the roller's class name (English: "Animist"; some sources lowercase it).
 * The GM sees it translated: matched case-insensitively against the class list; an unknown name stays as it is.
 */
export function localizedClassDcName(
    classType: string,
    language: string,
    list: readonly { name: string; nameIt?: string }[] = classes,
): string {
    if (language !== 'it') return classType;
    const wanted = classType.trim().toLowerCase();
    const match = list.find(c => c.name.toLowerCase() === wanted);
    return match?.nameIt || classType;
}
