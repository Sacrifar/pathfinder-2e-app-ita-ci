// Class activities often have neither the attack nor the move trait themselves.
// Read the original instructions, before translation and before adding reminders.
function instructions(html: string): string {
    return html
        .replace(/<p>\s*<strong>(?:Trigger|Requirements?|Prerequisites?|Frequency|Cost|Access)<\/strong>.*?<\/p>/gs, ' ')
        .replace(/@UUID\[[^\]]+\.Item\.([^\]]+)\](?:\{([^}]+)\})?/g, (_, name, label) => label || name)
        .replace(/<[^>]+>/g, ' ')
        // Shield Wallop lists three weapons inside a single Strike instruction.
        .replace(/shield bash, Shield Boss, or Shield Spikes Strike/g, 'shield Strike')
        .replace(/\s+/g, ' ').trim();
}

// Imperatives and clauses in the second person. In particular, "when you make
// a Strike", "your next Strike" and "an ally can Strike" are not instructions.
const lead = /^(?:[Tt]hen |or (?=you |Strike with ))?(?:[Yy]ou )?(?:(?:can|may|also|immediately|[Ee]ither|then|choose (?:whether )?to|each use a single action to) )*/;
const strike = /^(?:Strike\b(?! has)|(?:[Mm]ake|[Aa]ttempt|making) (?:(?:unarmed )?Strikes|(?:a|an|another|your own|one|two|three|four|six|up to \w+) (?:[\w'-]+ ){0,6}(?:[Ss]trikes?|Spellstrike))\b)/;
const movement = /^(?:(?:(?:[Mm]ake|[Aa]ttempt) a )?(?:Leap|High Jump|Long Jump)|Fly|Swim|Climb|Burrow|Sneak|Tumble Through|Crawl)\b(?! (?:[Ss]peed|DC|spells?|actions?|attempts?)\b)/;

// Keep lists together: "if you Swim, Sneak, or Crawl" and "your mount can
// Burrow, Climb, Fly" have no new subject after the comma.
function directsMovement(line: string): boolean {
    // Permission on a later action (including Sustain) is not part of this one.
    if (/\b(?:next action|[Ss]ustain the impulse|you can then)\b/.test(line)) return false;
    return line.split(/, (?=you |then )|\b(?:Success|Failure) /).some(part => {
        if (movement.test(part.replace(lead, ''))) return true;
        if (!/^(?:[Yy]ou |[Ii]nteract |Strike |[Tt]hen )/.test(part) || /\b(?:to|against) Hide\b/.test(part)) return false;
        // A coordinated instruction ("You shift ... and Tumble Through") or
        // a choice ("then either Hide, Sneak, or Take Cover").
        return part.split(/ and |(?:then )?either Hide, /).slice(1)
            .some(step => movement.test(step.replace(lead, '')));
    });
}

export function subordinateActions(rawDescription: string, traits: string[]) {
    // Stances change what later actions do. Extra actions from quickened are
    // also spent separately, even when the rules list Step, Stride or Strike.
    const lines = traits.includes('stance') ? [] : instructions(rawDescription)
        .split(/[.!?;] /)
        .map(line => line.replace(/^Effect:? /, ''))
        .filter(line => !/\b(?:extra action|additional action|actions .* can take are|[Tt]he only actions|[Ff]or example)\b/.test(line))
        // Do not turn another creature's action list into imperatives for the character.
        .filter(line => !/\b(?:perform any of the following basic actions|[Yy]ou make one of your \w+ Crawl|[Tt]he (?:animal|ally|creature) assisting you)\b/.test(line))
        .map(line => line.split('their reaction to')[0])
        .map(line => line.replace(/\b([Yy]ou) and your animal companion (?:each|both) /g, '$1 '));
    const clauses = lines
        .flatMap(line => line.split(/[:,] |\b(?:and|then|Success|Failure) | or (?=Stride up)|(?<=during this movement) /))
        .map(part => part.replace(lead, ''));
    return {
        performsStrike: traits.includes('finisher') || clauses.some(part => strike.test(part)),
        performsMove: clauses.some(part => /^(?:Stride|Step)\b/.test(part)) || lines.some(directsMovement),
    };
}
