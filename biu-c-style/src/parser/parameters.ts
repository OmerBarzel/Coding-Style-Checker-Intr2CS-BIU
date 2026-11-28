import { BASE_TYPES, QUALIFIERS } from '../config';
import { AnalysisContext } from '../context';
import { isIdentifier, isPunct } from '../tokenUtils';
import { FunctionInfo, Token } from '../types';
import { checkArrayDimensions } from './arrayDimensions';
import { checkVariableName } from './nameChecks';

/** Checks every parameter in the parentheses of a function definition (tokens `open` and `close`). */
export function checkParameters(ctx: AnalysisContext, open: number, close: number, fn: FunctionInfo): void {
    let start = open + 1;
    let depth = 0;
    for (let i = open + 1; i <= close; i++) {
        const token = ctx.tokens[i];
        if (i < close && token.kind === 'punct') {
            if (isPunct(token, '(', '[', '{')) { depth++; }
            else if (isPunct(token, ')', ']', '}')) { depth--; }
        }
        const endsParameter = i === close || (depth === 0 && isPunct(token, ','));
        if (endsParameter) {
            checkParameter(ctx, start, i, fn);
            start = i + 1;
        }
    }
}

/** One parameter, tokens [start, end):  `const int *values`, `char name[]`, `int (*callback)(int)`... */
function checkParameter(ctx: AnalysisContext, start: number, end: number, fn: FunctionInfo): void {
    const tokens = ctx.tokens;
    if (end - start <= 0) { return; }
    if (end - start === 1 && (tokens[start].text === 'void' || tokens[start].text === '...')) { return; }

    // the type
    let i = start;
    let sawType = false;
    let isBool = false;
    while (i < end && tokens[i].kind === 'identifier') {
        const word = tokens[i].text;
        if (isIdentifier(tokens[i], 'struct', 'union', 'enum')) { sawType = true; i += 2; continue; }
        if (QUALIFIERS.has(word)) { i++; continue; }
        const isBase = BASE_TYPES.has(word);
        if (isBase || (ctx.typedefNames.has(word) && !sawType)) {
            if (sawType && !isBase) { break; }
            if (word === 'bool' || word === '_Bool') { isBool = true; }
            sawType = true;
            i++;
            continue;
        }
        break;
    }
    if (!sawType) { return; }

    // the name
    let isPointer = false;
    while (i < end && (isPunct(tokens[i], '*') || (tokens[i].kind === 'identifier' && QUALIFIERS.has(tokens[i].text)))) {
        if (tokens[i].text === '*') { isPointer = true; }
        i++;
    }
    let nameToken: Token | undefined;
    if (isPunct(tokens[i], '(') && isPunct(tokens[i + 1], '*')) {
        i += 2;
        while (i < end && isPunct(tokens[i], '*')) { i++; }
        if (tokens[i]?.kind === 'identifier') { nameToken = tokens[i]; }
        isPointer = true;
    } else if (i < end && tokens[i].kind === 'identifier') {
        nameToken = tokens[i];
        i++;
    }

    // array dimensions
    const dims: [number, number][] = [];
    while (i < end && isPunct(tokens[i], '[')) {
        const close = ctx.closeOf(i);
        if (close < 0 || close > end) { break; }
        dims.push([i, close]);
        i = close + 1;
    }

    if (nameToken) {
        checkVariableName(ctx, nameToken, isBool && !isPointer && dims.length === 0);
        // an array parameter is really a pointer
        if (isPointer || dims.length > 0) { fn.pointerNames.add(nameToken.text); }
    }
    checkArrayDimensions(ctx, dims);
}
