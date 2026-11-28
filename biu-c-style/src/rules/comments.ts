import { RULES } from '../catalog';
import { AnalysisContext } from '../context';
import { Comment } from '../types';

const HEBREW_LETTERS = /[\u0590-\u05FF]+/;

/** Comments containing NOLINT are instructions to this tool, not real comments, so rules skip them. */
const isSuppressionComment = (comment: Comment): boolean => comment.text.includes('NOLINT');

/** All the comment rules (section 5). */
export function checkComments(ctx: AnalysisContext): void {
    checkEnglishOnly(ctx);
    checkOpeningComment(ctx);
    checkTrailingComments(ctx);
    checkMultiLineLineComments(ctx);
    checkCommentIndentation(ctx);
    checkFunctionComments(ctx);
}

/** Rule 5.0.1: comments are written in English. Underlines the first Hebrew word. */
function checkEnglishOnly(ctx: AnalysisContext): void {
    for (const comment of ctx.comments) {
        const match = HEBREW_LETTERS.exec(comment.text);
        if (!match) { continue; }

        const textBefore = comment.text.slice(0, match.index);
        const newlinesBefore = (textBefore.match(/\n/g) || []).length;
        const line = comment.line + newlinesBefore;
        const col = newlinesBefore === 0
            ? comment.col + match.index
            : match.index - textBefore.lastIndexOf('\n') - 1;
        ctx.reporter.atPosition(line, col, line, col + match[0].length, RULES.commentNotEnglish);
    }
}

/** Rule 5.0.2: the file starts with a block comment holding Name, ID and Assignment. */
function checkOpeningComment(ctx: AnalysisContext): void {
    const { tokens, comments, directives, lines, reporter } = ctx;
    const first = comments[0];
    const firstToken = tokens[0];
    const firstDirective = directives[0];

    const commentComesFirst = first !== undefined && first.isBlock &&
        (!firstToken || first.line < firstToken.line || (first.line === firstToken.line && first.col < firstToken.col)) &&
        (!firstDirective || first.line < firstDirective.line);
    if (!commentComesFirst) {
        reporter.atPosition(0, 0, 0, 1, RULES.missingOpeningComment);
        return;
    }

    const firstLineEnd = Math.max(first.col + 2, (lines[first.line] ?? '').length);
    if (!/^\/\*{2,}/.test(first.text)) {
        reporter.atPosition(first.line, first.col, first.line, first.col + 2, RULES.openingCommentFormat);
    }

    // Each row of the comment without the `/***` and `***/` decoration
    const rows = first.text.split('\n').map(row =>
        row.replace(/^\s*(\/\*+|\*+\/?)?\s*/, '').replace(/\*+\/?\s*$/, '').trim());
    const requiredFields: [string, RegExp][] = [
        ['Name', /^name\b/i],
        ['ID', /^id\b/i],
        ['Assignment', /^assignment\b/i],
    ];
    const missing: string[] = [];
    const empty: string[] = [];
    for (const [label, pattern] of requiredFields) {
        const row = rows.find(r => pattern.test(r));
        if (row === undefined) { missing.push(label); }
        else if (row.replace(pattern, '').replace(/[:\-\s]/g, '') === '') { empty.push(label); }
    }
    if (missing.length) {
        reporter.atPosition(first.line, first.col, first.line, firstLineEnd, RULES.openingCommentMissingFields, missing);
    }
    if (empty.length) {
        reporter.atPosition(first.line, first.col, first.line, firstLineEnd, RULES.openingCommentEmptyFields, empty);
    }
}

/** Rule 5.0.4 (1): a comment goes before the code it describes, not at the end of a line. */
function checkTrailingComments(ctx: AnalysisContext): void {
    for (const comment of ctx.comments) {
        if (comment.isTrailing && !isSuppressionComment(comment)) {
            ctx.reporter.atPosition(comment.line, comment.col, comment.endLine, comment.endCol, RULES.trailingComment);
        }
    }
}

/** Rule 5.0.4 (2): a comment that continues on a second line must be a block comment. */
function checkMultiLineLineComments(ctx: AnalysisContext): void {
    const lineComments = ctx.comments.filter(c => !c.isBlock && !c.isTrailing && !isSuppressionComment(c));
    let groupStart = 0;
    while (groupStart < lineComments.length) {
        let groupEnd = groupStart;
        const continuesGroup = (c: Comment, previous: Comment) => c.line === previous.line + 1 && c.col === previous.col;
        while (groupEnd + 1 < lineComments.length && continuesGroup(lineComments[groupEnd + 1], lineComments[groupEnd])) { groupEnd++; }

        if (groupEnd > groupStart) {
            const first = lineComments[groupStart];
            const last = lineComments[groupEnd];
            ctx.reporter.atPosition(first.line, first.col, last.line, last.endCol, RULES.multiLineLineComment);
        }
        groupStart = groupEnd + 1;
    }
}

/** Rule 5.0.4 (1): a comment is indented like the code that follows it. */
function checkCommentIndentation(ctx: AnalysisContext): void {
    const { tokens, directives, lines, reporter } = ctx;
    for (const comment of ctx.comments) {
        if (comment.isTrailing || isSuppressionComment(comment)) { continue; }
        const startsItsLine = (lines[comment.line] ?? '').slice(0, comment.col).trim() === '';
        if (!startsItsLine) { continue; }

        // the next piece of code after the comment
        let nextLine = -1;
        let nextIsClosingBrace = false;
        for (const token of tokens) {
            const isAfter = token.line > comment.endLine || (token.line === comment.endLine && token.col >= comment.endCol);
            if (isAfter) { nextLine = token.line; nextIsClosingBrace = token.text === '}'; break; }
        }
        for (const directive of directives) {
            if (directive.line > comment.endLine && (nextLine < 0 || directive.line < nextLine)) {
                nextLine = directive.line;
                nextIsClosingBrace = false;
                break;
            }
        }
        if (nextLine < 0 || nextLine === comment.endLine || nextIsClosingBrace) { continue; }

        if (ctx.indentationOf(comment.line) !== ctx.indentationOf(nextLine)) {
            const endCol = Math.max(comment.col + 2, comment.isBlock ? (lines[comment.line] ?? '').length : comment.endCol);
            reporter.atPosition(comment.line, comment.col, comment.line, endCol, RULES.commentIndentation);
        }
    }
}

/**
 * Rule 5.0.3 (hint only): a function should have a comment. We accept a comment just above the
 * function, just above its prototype, or at the start of its body. `main` is not checked.
 */
function checkFunctionComments(ctx: AnalysisContext): void {
    const { facts, tokens, comments, reporter } = ctx;
    for (const fn of facts.functions) {
        if (fn.isMain) { continue; }
        const definitionLine = tokens[fn.declStart].line;
        const openBraceLine = tokens[fn.bodyOpen].line;
        const prototype = facts.prototypes.find(p => p.name === fn.name);
        const prototypeLine = prototype ? tokens[prototype.nameIndex].line : -10;

        const hasComment = comments.some(c =>
            (c.endLine < definitionLine && definitionLine - c.endLine <= 2) ||   // above the function
            (c.line > openBraceLine && c.line <= openBraceLine + 2) ||             // first lines of the body
            (prototypeLine - c.endLine === 1));                                    // directly above the prototype
        if (!hasComment) { reporter.atToken(fn.nameToken, RULES.functionWithoutComment, fn.name); }
    }
}
