import { BraceInfo, FunctionInfo, IntVariable, Prototype, Token } from './types';

/**
 * Everything the parser learns about the program. Rules read from here, so they do not
 * need to parse C themselves.
 */
export class ProgramFacts {
    /** Number tokens that are not "magic numbers" (initial values, enum values, array sizes...). */
    readonly exemptNumbers = new Set<number>();
    /** Tokens that sit inside the brackets of an array declaration. */
    readonly arraySizeTokens = new Set<number>();
    /** Macros used as array sizes, e.g. SIZE in `int a[SIZE]`. */
    readonly arraySizeMacros = new Set<string>();
    readonly globalPointers = new Set<string>();
    /** Names of struct members that are pointers (e.g. `next`). */
    readonly memberPointers = new Set<string>();

    readonly functions: FunctionInfo[] = [];
    readonly prototypes: Prototype[] = [];
    readonly braces: BraceInfo[] = [];
    readonly intVariables: IntVariable[] = [];

    /** The function whose body is being parsed right now. */
    currentFunction: FunctionInfo | null = null;

    /** The function whose body contains the token at `tokenIndex`. */
    functionAt(tokenIndex: number): FunctionInfo | undefined {
        return this.functions.find(f => tokenIndex > f.bodyOpen && tokenIndex < f.bodyClose);
    }

    /** Whether `name`, used at `tokenIndex`, is a pointer variable we know about. */
    isPointerVariable(name: string, tokenIndex: number): boolean {
        const owner = this.functionAt(tokenIndex);
        return (owner !== undefined && owner.pointerNames.has(name)) || this.globalPointers.has(name);
    }

    /** Remembers whether the `{` at `tokenIndex` is on its own line (Allman) or on the line of the code before it. */
    recordBrace(tokens: Token[], tokenIndex: number): void {
        const previous = tokens[tokenIndex - 1];
        this.braces.push({ tokenIndex, onOwnLine: previous !== undefined && previous.line < tokens[tokenIndex].line });
    }

    exemptRange(from: number, to: number): void {
        for (let i = from; i < to; i++) { this.exemptNumbers.add(i); }
    }
}
