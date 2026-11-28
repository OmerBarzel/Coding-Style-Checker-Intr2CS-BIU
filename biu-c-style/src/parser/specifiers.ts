import { BASE_TYPES, QUALIFIERS } from '../config';
import { AnalysisContext } from '../context';
import { isPunct } from '../tokenUtils';
import { Token } from '../types';

export type RecordKind = 'struct' | 'union' | 'enum';

/** The part of a declaration before the names: `static const unsigned int`, `struct Node`, `typedef enum {...}`... */
export interface Specifiers {
    isTypedef: boolean;
    isStatic: boolean;
    isExtern: boolean;
    isBool: boolean;
    /** The type is exactly `int` (not long, not a typedef, not a pointer yet). */
    isPlainInt: boolean;
    staticToken?: Token;
    recordKind?: RecordKind;
    tagToken?: Token;
    /** Token index of the `{` of an inline struct/union/enum body, or -1. */
    recordBodyOpen: number;
    /** Index of the first token after the specifiers. */
    next: number;
}

/** Reads the specifiers that start at `start`. Returns null when the tokens do not begin a declaration. */
export function readSpecifiers(ctx: AnalysisContext, start: number): Specifiers | null {
    const tokens = ctx.tokens;
    const specs: Specifiers = {
        isTypedef: false, isStatic: false, isExtern: false, isBool: false, isPlainInt: false,
        recordBodyOpen: -1, next: start,
    };
    const baseWords: string[] = [];
    let sawType = false;
    let usedTypedefName = false;
    let i = start;

    while (i < tokens.length && tokens[i].kind === 'identifier') {
        const word = tokens[i].text;

        if (word === 'typedef') { specs.isTypedef = true; i++; continue; }
        if (word === 'static') { specs.isStatic = true; specs.staticToken = tokens[i]; i++; continue; }
        if (word === 'extern') { specs.isExtern = true; i++; continue; }
        if (QUALIFIERS.has(word)) { i++; continue; }

        if (word === 'struct' || word === 'union' || word === 'enum') {
            if (sawType) { break; }
            specs.recordKind = word;
            sawType = true;
            i++;
            if (tokens[i]?.kind === 'identifier') { specs.tagToken = tokens[i]; i++; }
            if (isPunct(tokens[i], '{')) {
                const close = ctx.closeOf(i);
                if (close < 0) { return null; }
                specs.recordBodyOpen = i;
                i = close + 1;
            } else if (!specs.tagToken) {
                return null;
            }
            continue;
        }

        const isBase = BASE_TYPES.has(word);
        if (isBase || (ctx.typedefNames.has(word) && !sawType)) {
            if (sawType && !isBase) { break; }  // a typedef name after a type is the variable name
            if (word === 'bool' || word === '_Bool') { specs.isBool = true; }
            if (isBase) { baseWords.push(word); } else { usedTypedefName = true; }
            sawType = true;
            i++;
            continue;
        }
        break;
    }

    if (!sawType) { return null; }
    specs.isPlainInt = baseWords.length === 1 && baseWords[0] === 'int' && !specs.recordKind && !usedTypedefName;
    specs.next = i;
    return specs;
}
