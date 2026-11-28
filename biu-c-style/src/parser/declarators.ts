import { QUALIFIERS, KEYWORDS } from '../config';
import { AnalysisContext } from '../context';
import { isPunct } from '../tokenUtils';
import { Token } from '../types';

export type DeclarationScope = 'global' | 'local' | 'member';

/** One declared name: `*next`, `values[SIZE] = {...}`, `add(int a, int b)`... */
export interface Declarator {
    nameToken: Token;
    nameIndex: number;
    isPointer: boolean;
    isFunction: boolean;
    /** Token indexes of `(` and `)` around the parameters of a function declarator. */
    params: [number, number] | null;
    /** Token indexes of `[` and `]` of every array dimension. */
    dims: [number, number][];
    /** Token range [from, to) of the initializer after `=`, or null. */
    initializer: [number, number] | null;
}

export interface DeclaratorList {
    declarators: Declarator[];
    /** Index after the final `;` (or the `{` index for a function definition). */
    end: number;
    /** Token index of `{` when this is a function definition, otherwise -1. */
    bodyOpen: number;
}

/** Reads `name1, *name2[3] = 5, ...;` starting at `start`. Returns null when it is not a valid declarator list. */
export function readDeclarators(ctx: AnalysisContext, start: number, scope: DeclarationScope): DeclaratorList | null {
    const tokens = ctx.tokens;
    if (isPunct(tokens[start], ';')) { return { declarators: [], end: start + 1, bodyOpen: -1 }; }

    const declarators: Declarator[] = [];
    let i = start;

    for (;;) {
        let isPointer = false;
        while (tokens[i] && (isPunct(tokens[i], '*') || (tokens[i].kind === 'identifier' && QUALIFIERS.has(tokens[i].text)))) {
            if (tokens[i].text === '*') { isPointer = true; }
            i++;
        }

        let nameToken: Token;
        let nameIndex: number;
        let isFunctionPointer = false;
        if (isPunct(tokens[i], '(') && isPunct(tokens[i + 1], '*')) {
            // function pointer:  int (*callback)(int, int)
            i += 2;
            while (isPunct(tokens[i], '*')) { i++; }
            if (tokens[i]?.kind !== 'identifier') { return null; }
            nameToken = tokens[i];
            nameIndex = i;
            isPointer = true;
            isFunctionPointer = true;
            i++;
            while (isPunct(tokens[i], '[')) {
                const close = ctx.closeOf(i);
                if (close < 0) { return null; }
                i = close + 1;
            }
            if (!isPunct(tokens[i], ')')) { return null; }
            i++;
            if (isPunct(tokens[i], '(')) {
                const close = ctx.closeOf(i);
                if (close < 0) { return null; }
                i = close + 1;
            }
        } else if (tokens[i]?.kind === 'identifier' && !KEYWORDS.has(tokens[i].text)) {
            nameToken = tokens[i];
            nameIndex = i;
            i++;
        } else {
            return null;
        }
        const declarator: Declarator = {
            nameToken, nameIndex, isPointer, isFunction: false, params: null, dims: [], initializer: null,
        };

        // function declarator:  name(parameters)
        if (!isFunctionPointer && isPunct(tokens[i], '(')) {
            const close = ctx.closeOf(i);
            if (close < 0) { return null; }
            declarator.isFunction = true;
            declarator.params = [i, close];
            i = close + 1;
            declarators.push(declarator);
            if (isPunct(tokens[i], '{') && scope === 'global' && declarators.length === 1) {
                return { declarators, end: i, bodyOpen: i };
            }
            if (isPunct(tokens[i], ';')) { return { declarators, end: i + 1, bodyOpen: -1 }; }
            return null;
        }

        while (isPunct(tokens[i], '[')) {
            const close = ctx.closeOf(i);
            if (close < 0) { return null; }
            declarator.dims.push([i, close]);
            i = close + 1;
        }
        if (isPunct(tokens[i], ':')) {                      // bit field: int flag : 1;
            while (i < tokens.length && !isPunct(tokens[i], ',', ';')) { i++; }
        }
        if (isPunct(tokens[i], '=')) {
            const end = findInitializerEnd(ctx, i + 1);
            if (end < 0) { return null; }
            declarator.initializer = [i + 1, end];
            i = end;
        }

        declarators.push(declarator);
        if (isPunct(tokens[i], ',')) { i++; continue; }
        if (isPunct(tokens[i], ';')) { return { declarators, end: i + 1, bodyOpen: -1 }; }
        return null;
    }
}

/** Index of the `,` or `;` that ends the initializer starting at `from`, or -1. */
function findInitializerEnd(ctx: AnalysisContext, from: number): number {
    let depth = 0;
    for (let i = from; i < ctx.tokens.length; i++) {
        const token = ctx.tokens[i];
        if (token.kind !== 'punct') { continue; }
        if (isPunct(token, '(', '[', '{')) { depth++; }
        else if (isPunct(token, ')', ']', '}')) {
            depth--;
            if (depth < 0) { return -1; }
        } else if (depth === 0 && isPunct(token, ',', ';')) { return i; }
    }
    return -1;
}
