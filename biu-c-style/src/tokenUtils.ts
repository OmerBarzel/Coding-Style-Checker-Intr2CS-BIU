import { Token } from './types';

/** True when the token is punctuation equal to one of `texts`. */
export function isPunct(token: Token | undefined, ...texts: string[]): boolean {
    return token !== undefined && token.kind === 'punct' && texts.includes(token.text);
}

/** True when the token is an identifier (optionally one of the given names). */
export function isIdentifier(token: Token | undefined, ...names: string[]): boolean {
    return token !== undefined && token.kind === 'identifier' && (names.length === 0 || names.includes(token.text));
}

export function isNumber(token: Token | undefined): boolean {
    return token !== undefined && token.kind === 'number';
}

const CLOSER_OF: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** Index of the bracket that closes the one at `openIndex`, or -1. */
export function findMatchingClose(tokens: Token[], openIndex: number): number {
    const open = tokens[openIndex].text;
    const close = CLOSER_OF[open];
    let depth = 0;
    for (let i = openIndex; i < tokens.length; i++) {
        if (tokens[i].kind !== 'punct') { continue; }
        if (tokens[i].text === open) { depth++; }
        else if (tokens[i].text === close) {
            depth--;
            if (depth === 0) { return i; }
        }
    }
    return -1;
}

/** Index of the `(` that matches the `)` at `closeIndex`, or -1. */
export function findMatchingOpen(tokens: Token[], closeIndex: number): number {
    let depth = 0;
    for (let i = closeIndex; i >= 0; i--) {
        if (tokens[i].kind !== 'punct') { continue; }
        if (tokens[i].text === ')') { depth++; }
        else if (tokens[i].text === '(') {
            depth--;
            if (depth === 0) { return i; }
        }
    }
    return -1;
}

/**
 * Index of the token that ends the expression starting at `from`:
 * the next `;` or `,` at the same nesting level, or an unmatched closing bracket.
 */
export function endOfExpression(tokens: Token[], from: number): number {
    let depth = 0;
    for (let i = from; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.kind !== 'punct') { continue; }
        if (isPunct(token, '(', '[', '{')) { depth++; }
        else if (isPunct(token, ')', ']', '}')) {
            if (depth === 0) { return i; }
            depth--;
        } else if (depth === 0 && isPunct(token, ';', ',')) { return i; }
    }
    return tokens.length;
}

/** Numeric value of a C number literal such as `10`, `0x1F`, `3.5f` or `100UL`. */
export function numericValue(text: string): number {
    const isHex = /^0[xX]/.test(text);
    let digits = text.replace(/[uUlL]+$/, '');
    if (!isHex) { digits = digits.replace(/[fF]$/, ''); }
    return Number(digits);
}
