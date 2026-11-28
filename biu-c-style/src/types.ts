/** Shared data types used by every part of the checker. */

export type Severity = 'error' | 'warning' | 'info';

/** One problem found in the file. Lines and columns are 0-based, like VS Code ranges. */
export interface Issue {
    line: number;
    col: number;
    endLine: number;
    endCol: number;
    /** The section number in the course's coding style document, e.g. "2.0.2". */
    code: string;
    severity: Severity;
    message: string;
}

export interface Options {
    maxLineLength?: number;
    maxNesting?: number;
    tabWidth?: number;
    /** Header files (.h) are not required to have prototypes at the top. */
    isHeader?: boolean;
    /** Rule codes to turn off, e.g. ["3.0.5"]. */
    disabledRules?: string[];
}

// ------------------------------------------------------------------ lexer output

export type TokenKind = 'identifier' | 'number' | 'string' | 'char' | 'punct';

export interface Token {
    kind: TokenKind;
    text: string;
    line: number;
    col: number;
    endCol: number;
}

export interface Comment {
    isBlock: boolean;
    text: string;
    line: number;
    col: number;
    endLine: number;
    endCol: number;
    /** True when there is code before the comment on the same line. */
    isTrailing: boolean;
}

/** A preprocessor line such as `#define SIZE 10` (comments removed). */
export interface Directive {
    line: number;
    endLine: number;
    text: string;
}

// ------------------------------------------------------------------ facts gathered while parsing

export interface FunctionInfo {
    name: string;
    nameToken: Token;
    /** Token index of the first token of the declaration (the return type). */
    declStart: number;
    /** Token indexes of the `{` and `}` of the body. */
    bodyOpen: number;
    bodyClose: number;
    isMain: boolean;
    /** Names of pointer parameters and pointer locals. */
    pointerNames: Set<string>;
    returnsPointer: boolean;
    returnsPlainInt: boolean;
    /** Macros used as sizes of arrays declared inside this function. */
    localArraySizeMacros: Set<string>;
}

/** A local `int` variable; used to guess whether it is really a boolean. */
export interface IntVariable {
    nameToken: Token;
    nameIndex: number;
    owner: FunctionInfo;
    /** Token range [from, to) of the initializer, or null. */
    initializer: [number, number] | null;
}

export interface Prototype {
    name: string;
    nameIndex: number;
}

/** An opening brace of a function, block, struct or enum. */
export interface BraceInfo {
    tokenIndex: number;
    /** True when the brace is the first thing on its line (Allman style). */
    onOwnLine: boolean;
}
