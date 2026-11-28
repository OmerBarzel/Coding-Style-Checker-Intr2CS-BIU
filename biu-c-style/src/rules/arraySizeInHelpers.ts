import { RULES } from '../catalog';
import { AnalysisContext } from '../context';

/**
 * Rule 4.0.3: in a function other than main, the size of an array is not taken from the #define
 * used to declare it. It is passed in as a parameter instead.
 * (Arrays declared inside that function itself may use the macro.)
 */
export function checkArraySizeInHelpers(ctx: AnalysisContext): void {
    const { tokens, facts, reporter } = ctx;
    tokens.forEach((token, i) => {
        if (token.kind !== 'identifier' || !facts.arraySizeMacros.has(token.text) || facts.arraySizeTokens.has(i)) { return; }
        const fn = facts.functionAt(i);
        if (fn && !fn.isMain && !fn.localArraySizeMacros.has(token.text)) {
            reporter.atToken(token, RULES.arraySizeMacroInHelper, token.text);
        }
    });
}
