import { RULES } from '../catalog';
import { AnalysisContext } from '../context';
import { isMacroName } from '../naming';

/**
 * Rule 3.0.6: the size of an array must be a single #define constant, e.g. `int a[SIZE]`.
 * Empty brackets (`int a[]`, parameters) are fine. Also records which macros are used as sizes.
 */
export function checkArrayDimensions(ctx: AnalysisContext, dims: [number, number][]): void {
    const { facts, tokens } = ctx;
    for (const [open, close] of dims) {
        for (let i = open + 1; i < close; i++) {
            facts.arraySizeTokens.add(i);
            facts.exemptNumbers.add(i);   // a bad size is already reported by 3.0.6, not as a magic number
        }
        const inner = tokens.slice(open + 1, close);
        if (inner.length === 0) { continue; }

        const isMacro = inner.length === 1 && inner[0].kind === 'identifier' && isMacroName(inner[0].text);
        if (isMacro) {
            facts.arraySizeMacros.add(inner[0].text);
            facts.currentFunction?.localArraySizeMacros.add(inner[0].text);
        } else {
            ctx.reporter.atTokens(inner[0], inner[inner.length - 1], RULES.arraySize);
        }
    }
}
