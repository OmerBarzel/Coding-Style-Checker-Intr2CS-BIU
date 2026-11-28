import { RULES } from '../catalog';
import { AnalysisContext } from '../context';

/**
 * Rule 4.0.5: every function except main needs a prototype, and all prototypes
 * must appear above the first function implementation.
 */
export function checkPrototypes(ctx: AnalysisContext): void {
    const { facts, tokens, reporter } = ctx;
    if (ctx.isHeader || facts.functions.length === 0) { return; }

    const firstImplementation = Math.min(...facts.functions.map(f => f.declStart));
    for (const fn of facts.functions) {
        if (fn.isMain) { continue; }
        const prototype = facts.prototypes.find(p => p.name === fn.name);
        if (!prototype) {
            reporter.atToken(fn.nameToken, RULES.missingPrototype, fn.name);
        } else if (prototype.nameIndex > firstImplementation) {
            reporter.atToken(tokens[prototype.nameIndex], RULES.prototypeNotAtTop);
        }
    }
}
