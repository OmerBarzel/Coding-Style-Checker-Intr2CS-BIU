import { RULES } from '../catalog';
import { AnalysisContext } from '../context';

/**
 * Rule 6.0.4: both brace styles are allowed, but not a mix of them in the same file.
 * The first brace in the file decides the style; every brace that differs is reported.
 */
export function checkBraceStyle(ctx: AnalysisContext): void {
    const { braces } = ctx.facts;
    if (braces.length < 2) { return; }

    const firstOnOwnLine = braces[0].onOwnLine;
    for (const brace of braces.slice(1)) {
        if (brace.onOwnLine !== firstOnOwnLine) {
            ctx.reporter.atToken(ctx.tokens[brace.tokenIndex], RULES.inconsistentBraceStyle, firstOnOwnLine);
        }
    }
}
