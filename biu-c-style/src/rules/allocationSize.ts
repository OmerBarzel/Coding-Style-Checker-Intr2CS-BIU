import { RULES } from '../catalog';
import { ALLOCATION_FUNCTIONS } from '../config';
import { AnalysisContext } from '../context';
import { isIdentifier, isNumber, isPunct, numericValue } from '../tokenUtils';

/**
 * Rule 3.0.2: sizes are computed with sizeof, never written by hand.
 * Reports malloc / calloc / realloc calls that contain a number (other than 0 or 1) but no sizeof.
 * Must run before the magic number rule, because it marks those numbers as already reported.
 */
export function checkAllocationSizes(ctx: AnalysisContext): void {
    const { tokens, facts, reporter } = ctx;
    for (let i = 0; i < tokens.length; i++) {
        if (!isIdentifier(tokens[i], ...ALLOCATION_FUNCTIONS) || !isPunct(tokens[i + 1], '(')) { continue; }
        const close = ctx.closeOf(i + 1);
        if (close < 0) { continue; }

        const argument = tokens.slice(i + 2, close);
        const usesSizeof = argument.some(t => isIdentifier(t, 'sizeof'));
        const hasHandWrittenNumber = argument.some(t => isNumber(t) && numericValue(t.text) > 1);
        if (!usesSizeof && hasHandWrittenNumber) {
            reporter.atToken(tokens[i], RULES.allocationSize);
            facts.exemptRange(i + 2, close);
        }
    }
}
