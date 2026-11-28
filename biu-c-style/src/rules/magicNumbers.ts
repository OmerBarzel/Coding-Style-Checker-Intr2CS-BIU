import { RULES } from '../catalog';
import { ALLOWED_MAGIC_NUMBERS } from '../config';
import { AnalysisContext } from '../context';
import { isIdentifier, isPunct, numericValue } from '../tokenUtils';

/**
 * Rule 3.0.5: no magic numbers.
 *
 * Allowed: 0, 1, 2 (see config.ts), `case` labels, array sizes, enum values, initial values of variables
 * (`int toBase = 12;`), and a lone number assigned to a variable (`toBase = 12;`).
 */
export function checkMagicNumbers(ctx: AnalysisContext): void {
    const { tokens, facts, reporter } = ctx;
    let insideCaseLabel = false;

    tokens.forEach((token, i) => {
        if (isIdentifier(token, 'case')) { insideCaseLabel = true; }
        else if (insideCaseLabel && isPunct(token, ':')) { insideCaseLabel = false; }

        if (token.kind !== 'number' || insideCaseLabel || facts.exemptNumbers.has(i)) { return; }

        const value = numericValue(token.text);
        if (ALLOWED_MAGIC_NUMBERS.has(value) || isLoneNumberAssignment(ctx, i)) { return; }
        reporter.atToken(token, RULES.magicNumber, token.text, value);
    });
}

/** `name = 12;`  or  `name = -12;` */
function isLoneNumberAssignment(ctx: AnalysisContext, i: number): boolean {
    const { tokens } = ctx;
    const previous = tokens[i - 1];
    const next = tokens[i + 1];
    if (isPunct(previous, '=') && isPunct(next, ';', ',')) { return true; }
    return isPunct(previous, '-') && isPunct(tokens[i - 2], '=') && isPunct(next, ';');
}
