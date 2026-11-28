import { RULES } from '../catalog';
import { AnalysisContext } from '../context';

/** Rule 2.0.5: `#define` constants are written in UPPER_CASE. */
export function checkDefineNames(ctx: AnalysisContext): void {
    for (const directive of ctx.directives) {
        const match = /^#\s*define\s+([A-Za-z_]\w*)(\(?)/.exec(directive.text);
        if (!match) { continue; }
        const [, name, openParen] = match;
        const isFunctionLikeMacro = openParen === '(';
        if (isFunctionLikeMacro || name.startsWith('_') || !/[a-z]/.test(name)) { continue; }

        const lineText = ctx.lines[directive.line] ?? '';
        const col = Math.max(0, lineText.indexOf(name, Math.max(0, lineText.indexOf('define'))));
        ctx.reporter.atPosition(directive.line, col, directive.line, col + name.length, RULES.defineCase, name);
    }
}
