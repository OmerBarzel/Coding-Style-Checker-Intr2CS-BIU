import { RULES } from '../catalog';
import { INDENT_SIZE } from '../config';
import { AnalysisContext } from '../context';
import { isPunct } from '../tokenUtils';

/** Rules 6.0.2 (indentation) and 6.0.3 (line length). */
export function checkWhitespace(ctx: AnalysisContext): void {
    checkLineLength(ctx);
    checkIndentation(ctx);
}

/** Rule 6.0.3: no line longer than the limit (a tab counts as `tabWidth` characters). */
function checkLineLength(ctx: AnalysisContext): void {
    ctx.lines.forEach((text, line) => {
        let width = 0;
        let firstTooFar = -1;
        for (let col = 0; col < text.length; col++) {
            width += text[col] === '\t' ? ctx.tabWidth : 1;
            if (width > ctx.maxLineLength && firstTooFar < 0) { firstTooFar = col; }
        }
        if (firstTooFar >= 0) {
            ctx.reporter.atPosition(line, firstTooFar, line, text.length, RULES.lineTooLong, width, ctx.maxLineLength);
        }
    });
}

/**
 * Rule 6.0.2: indent with one tab or 4 spaces, and never mix them.
 *  - a line indented with both tabs and spaces is reported;
 *  - in a file that uses both styles, the less common style is reported;
 *  - in a file that only uses spaces, indentation must be a multiple of 4.
 * Lines inside block comments, continued preprocessor lines and continued parentheses are ignored.
 */
function checkIndentation(ctx: AnalysisContext): void {
    const ignored = linesToIgnoreForIndentation(ctx);
    const tabLines: number[] = [];
    const spaceLines: number[] = [];

    ctx.lines.forEach((text, line) => {
        if (ignored.has(line) || !text.trim()) { return; }
        const indentation = ctx.indentationOf(line);
        if (!indentation) { return; }

        const hasTab = indentation.includes('\t');
        const hasSpace = indentation.includes(' ');
        if (hasTab && hasSpace) { ctx.reporter.atPosition(line, 0, line, indentation.length, RULES.mixedIndentationInLine); }
        else if (hasTab) { tabLines.push(line); }
        else { spaceLines.push(line); }
    });

    if (tabLines.length && spaceLines.length) {
        const lessCommon = tabLines.length <= spaceLines.length ? tabLines : spaceLines;
        for (const line of lessCommon) {
            ctx.reporter.atPosition(line, 0, line, ctx.indentationOf(line).length, RULES.mixedIndentationInFile);
        }
    } else if (!tabLines.length) {
        for (const line of spaceLines) {
            const width = ctx.indentationOf(line).length;
            if (width % INDENT_SIZE !== 0) { ctx.reporter.atPosition(line, 0, line, width, RULES.badSpaceIndentation); }
        }
    }
}

function linesToIgnoreForIndentation(ctx: AnalysisContext): Set<number> {
    const ignored = new Set<number>();

    for (const comment of ctx.comments) {
        if (!comment.isBlock) { continue; }
        for (let line = comment.line + 1; line <= comment.endLine; line++) { ignored.add(line); }
    }
    for (const directive of ctx.directives) {
        for (let line = directive.line + 1; line <= directive.endLine; line++) { ignored.add(line); }
    }

    // lines that start inside an open ( or [ are continuations, aligned however the student likes
    const seenLines = new Set<number>();
    let depth = 0;
    for (const token of ctx.tokens) {
        if (!seenLines.has(token.line)) {
            seenLines.add(token.line);
            if (depth > 0) { ignored.add(token.line); }
        }
        if (isPunct(token, '(', '[')) { depth++; }
        else if (isPunct(token, ')', ']')) { depth = Math.max(0, depth - 1); }
    }
    return ignored;
}
