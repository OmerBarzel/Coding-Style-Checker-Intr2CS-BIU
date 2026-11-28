import { RULES } from '../catalog';
import { AnalysisContext } from '../context';
import { isPunct } from '../tokenUtils';

/** Rule 6.0.1: one statement per line (a `;` inside `for (...)` does not count). */
export function checkOneStatementPerLine(ctx: AnalysisContext): void {
    const { tokens } = ctx;
    let parenDepth = 0;
    tokens.forEach((token, i) => {
        if (isPunct(token, '(', '[')) { parenDepth++; }
        else if (isPunct(token, ')', ']')) { parenDepth = Math.max(0, parenDepth - 1); }
        else if (isPunct(token, ';') && parenDepth === 0) {
            const next = tokens[i + 1];
            if (next && next.line === token.line && !isPunct(next, '}')) {
                ctx.reporter.atToken(next, RULES.multipleStatementsPerLine);
            }
        }
    });
}
