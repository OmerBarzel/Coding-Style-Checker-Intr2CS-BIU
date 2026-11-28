import { RULES } from '../catalog';
import { BOOLEAN_NAME } from '../config';
import { AnalysisContext } from '../context';
import { isCamelCase } from '../naming';
import { endOfExpression, isIdentifier, isPunct, numericValue } from '../tokenUtils';

/**
 * Rule 2.0.4 for code that does not use <stdbool.h>: booleans are `int`s holding 0 or 1.
 * We cannot know the intent, so we guess:
 *   - an int function whose every `return` is 0, 1 or a comparison is probably boolean;
 *   - an int variable that is only ever set to 0 / 1 (or to a comparison) is probably boolean.
 * Anything else (counters, sums, scanf targets, status codes) is left alone.
 */
export function checkIntBooleans(ctx: AnalysisContext): void {
    checkFunctions(ctx);
    checkVariables(ctx);
}

type ValueKind = 'zero' | 'one' | 'comparison' | 'other';

const COMPARISON_OPERATORS = ['==', '!=', '<', '>', '<=', '>=', '&&', '||'];
const COMPOUND_ASSIGNMENTS = ['+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='];

/** What kind of value is the expression in tokens [from, to)? */
function classify(ctx: AnalysisContext, from: number, to: number): ValueKind {
    const part = ctx.tokens.slice(from, to);
    if (part.length === 1 && part[0].kind === 'number') {
        const value = numericValue(part[0].text);
        return value === 0 ? 'zero' : value === 1 ? 'one' : 'other';
    }
    if (part.some(t => isPunct(t, '?'))) { return 'other'; }          // a ? b : c can return anything
    return part.some(t => isPunct(t, ...COMPARISON_OPERATORS)) ? 'comparison' : 'other';
}

/** Collects what has been seen: which of 0, 1, comparison, or something else. */
class ValueEvidence {
    zero = false;
    one = false;
    comparison = false;
    other = false;

    add(kind: ValueKind): void {
        if (kind === 'zero') { this.zero = true; }
        else if (kind === 'one') { this.one = true; }
        else if (kind === 'comparison') { this.comparison = true; }
        else { this.other = true; }
    }

    get looksBoolean(): boolean {
        return !this.other && ((this.zero && this.one) || this.comparison);
    }
}

function checkFunctions(ctx: AnalysisContext): void {
    const { tokens, facts, reporter } = ctx;
    for (const fn of facts.functions) {
        const alreadyNamedLikeBoolean = BOOLEAN_NAME.test(fn.name);
        if (fn.isMain || !fn.returnsPlainInt || alreadyNamedLikeBoolean || !isCamelCase(fn.name)) { continue; }

        const evidence = new ValueEvidence();
        let returns = 0;
        for (let i = fn.bodyOpen + 1; i < fn.bodyClose; i++) {
            if (!isIdentifier(tokens[i], 'return')) { continue; }
            returns++;
            evidence.add(classify(ctx, i + 1, endOfExpression(tokens, i + 1)));
        }
        if (returns > 0 && evidence.looksBoolean) {
            reporter.atToken(fn.nameToken, RULES.intBooleanFunction, fn.name);
        }
    }
}

function checkVariables(ctx: AnalysisContext): void {
    const { tokens, facts, reporter } = ctx;
    for (const variable of facts.intVariables) {
        const name = variable.nameToken.text;
        if (name.length < 2 || BOOLEAN_NAME.test(name) || !isCamelCase(name)) { continue; }

        const evidence = new ValueEvidence();
        if (variable.initializer) { evidence.add(classify(ctx, variable.initializer[0], variable.initializer[1])); }

        const { bodyOpen, bodyClose } = variable.owner;
        for (let i = bodyOpen + 1; i < bodyClose && !evidence.other; i++) {
            if (i === variable.nameIndex || !isIdentifier(tokens[i], name)) { continue; }
            const previous = tokens[i - 1];
            const next = tokens[i + 1];

            if (isPunct(previous, '.', '->')) { continue; }                                   // a member with the same name
            if (isPunct(previous, '&', '++', '--')) { evidence.add('other'); break; }        // &x, ++x, --x
            if (isPunct(next, '++', '--', ...COMPOUND_ASSIGNMENTS)) { evidence.add('other'); break; }
            if (isPunct(next, '=')) { evidence.add(classify(ctx, i + 2, endOfExpression(tokens, i + 2))); }
        }

        if (evidence.looksBoolean) {
            reporter.atToken(variable.nameToken, RULES.intBooleanVariable, name);
        }
    }
}
