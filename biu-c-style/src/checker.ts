/**
 * The checker's entry point. It has no dependency on VS Code, so it can also be run from Node (see /test).
 *
 *   1. Break the file into tokens and comments            (lexer.ts)
 *   2. Parse declarations and scopes, applying the rules
 *      that need to know what a declaration is             (parser/)
 *   3. Run the remaining rules over the tokens             (rules/)
 *   4. Apply NOLINT comments, sort and return              (suppressions.ts)
 *
 * All rule messages live in catalog.ts.
 */
import { AnalysisContext } from './context';
import { DeclarationParser } from './parser/declarationParser';
import { ScopeWalker } from './parser/scopeWalker';
import { checkAllocationSizes } from './rules/allocationSize';
import { checkArraySizeInHelpers } from './rules/arraySizeInHelpers';
import { checkBraceStyle } from './rules/braceStyle';
import { checkComments } from './rules/comments';
import { checkDefineNames } from './rules/defineNames';
import { checkIntBooleans } from './rules/intBooleans';
import { checkMagicNumbers } from './rules/magicNumbers';
import { checkNullPointers } from './rules/nullPointers';
import { checkOneStatementPerLine } from './rules/oneStatementPerLine';
import { checkPrototypes } from './rules/prototypes';
import { checkWhitespace } from './rules/whitespace';
import { finalizeIssues } from './suppressions';
import { Issue, Options } from './types';

export { Issue, Options, Severity } from './types';

export function checkC(source: string, options: Options = {}): Issue[] {
    const ctx = new AnalysisContext(source, options);

    // Step 2: naming, globals, array sizes, nesting, switch/default (these need the parsed structure)
    new ScopeWalker(ctx, new DeclarationParser(ctx)).run();

    // Step 3: everything else. Order matters only for checkAllocationSizes, which must run before checkMagicNumbers.
    checkDefineNames(ctx);
    checkPrototypes(ctx);
    checkBraceStyle(ctx);
    checkAllocationSizes(ctx);
    checkMagicNumbers(ctx);
    checkNullPointers(ctx);
    checkOneStatementPerLine(ctx);
    checkArraySizeInHelpers(ctx);
    checkIntBooleans(ctx);
    checkComments(ctx);
    checkWhitespace(ctx);

    return finalizeIssues(ctx);
}
