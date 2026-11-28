import { AnalysisContext } from './context';
import { Issue } from './types';

/**
 * Applies `// NOLINT` comments and the disabledRules setting, removes duplicates and sorts.
 *
 *   code; // NOLINT            skips that line
 *   // NOLINTNEXTLINE          skips the next line
 *   // NOLINTBEGIN ... // NOLINTEND   skips everything in between
 */
export function finalizeIssues(ctx: AnalysisContext): Issue[] {
    const suppressed = suppressedLines(ctx);
    const seen = new Set<string>();

    return ctx.reporter.issues
        .filter(issue => !suppressed.has(issue.line) && !ctx.disabledRules.has(issue.code))
        .filter(issue => {
            const key = `${issue.line}:${issue.col}:${issue.code}:${issue.message}`;
            if (seen.has(key)) { return false; }
            seen.add(key);
            return true;
        })
        .sort((a, b) => a.line - b.line || a.col - b.col);
}

function suppressedLines(ctx: AnalysisContext): Set<number> {
    const lines = new Set<number>();
    let rangeStart = -1;
    for (const comment of ctx.comments) {
        if (comment.text.includes('NOLINTNEXTLINE')) {
            lines.add(comment.endLine + 1);
        } else if (comment.text.includes('NOLINTBEGIN')) {
            rangeStart = comment.line;
        } else if (comment.text.includes('NOLINTEND') && rangeStart >= 0) {
            for (let line = rangeStart; line <= comment.line; line++) { lines.add(line); }
            rangeStart = -1;
        } else if (comment.text.includes('NOLINT')) {
            for (let line = comment.line; line <= comment.endLine; line++) { lines.add(line); }
        }
    }
    return lines;
}
