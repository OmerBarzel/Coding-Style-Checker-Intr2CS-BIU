import { RULES } from '../catalog';
import { AnalysisContext } from '../context';
import { isIdentifier, isPunct } from '../tokenUtils';

/**
 * Rule 3.0.4: pointers are compared with and set to NULL, not 0.
 * Only pointers we saw being declared in the file are recognised.
 * (`int *p = 0;` is handled while parsing declarations.)
 */
export function checkNullPointers(ctx: AnalysisContext): void {
    ctx.tokens.forEach((token, i) => {
        if (token.kind === 'number' && /^0[uUlL]*$/.test(token.text) && isZeroUsedAsNull(ctx, i)) {
            ctx.reporter.atToken(token, RULES.zeroInsteadOfNull);
        }
    });
}

function isZeroUsedAsNull(ctx: AnalysisContext, i: number): boolean {
    const { tokens, facts } = ctx;
    const previous = tokens[i - 1];
    const next = tokens[i + 1];

    if (isPunct(previous, '==', '!=') && endsWithPointer(ctx, i - 2)) { return true; }      // ptr == 0
    if (isPunct(next, '==', '!=') && startsWithPointer(ctx, i + 2)) { return true; }        // 0 == ptr
    if (isPunct(previous, '=') && endsWithPointer(ctx, i - 2) && isPunct(next, ';', ',', ')')) { return true; }  // ptr = 0
    return isIdentifier(previous, 'return') && isPunct(next, ';') && !!facts.functionAt(i)?.returnsPointer;
}

/** Is the operand that ends at token `p` a pointer variable or pointer member? */
function endsWithPointer(ctx: AnalysisContext, p: number): boolean {
    const token = ctx.tokens[p];
    if (!token || token.kind !== 'identifier') { return false; }
    const before = ctx.tokens[p - 1];
    if (isPunct(before, '.', '->')) { return ctx.facts.memberPointers.has(token.text); }
    if (isPunct(before, '*')) { return false; }        // *ptr is the value, not the pointer
    return ctx.facts.isPointerVariable(token.text, p);
}

/** Is the operand that starts at token `p` a plain pointer variable? */
function startsWithPointer(ctx: AnalysisContext, p: number): boolean {
    const token = ctx.tokens[p];
    if (!token || token.kind !== 'identifier') { return false; }
    if (isPunct(ctx.tokens[p + 1], '[', '(', '.', '->')) { return false; }
    return ctx.facts.isPointerVariable(token.text, p);
}
