import { DEFAULT_MAX_LINE_LENGTH, DEFAULT_MAX_NESTING, DEFAULT_TAB_WIDTH } from './config';
import { ProgramFacts } from './facts';
import { lex } from './lexer';
import { Reporter } from './reporter';
import { findMatchingClose, findMatchingOpen, isIdentifier, isPunct } from './tokenUtils';
import { Comment, Directive, Options, Token } from './types';

/** Everything a rule needs: the file's tokens, its text, the settings, and where to report problems. */
export class AnalysisContext {
    readonly tokens: Token[];
    readonly comments: Comment[];
    readonly directives: Directive[];
    readonly lines: string[];
    readonly reporter = new Reporter();
    readonly facts = new ProgramFacts();
    /** Names declared with `typedef`, so `Foo x;` is recognised as a declaration. */
    readonly typedefNames = new Set<string>();

    readonly maxLineLength: number;
    readonly maxNesting: number;
    readonly tabWidth: number;
    readonly isHeader: boolean;
    readonly disabledRules: Set<string>;

    constructor(source: string, options: Options) {
        const lexed = lex(source);
        this.tokens = lexed.tokens;
        this.comments = lexed.comments;
        this.directives = lexed.directives;
        this.lines = source.split('\n').map(line => line.replace(/\r$/, ''));

        this.maxLineLength = options.maxLineLength ?? DEFAULT_MAX_LINE_LENGTH;
        this.maxNesting = options.maxNesting ?? DEFAULT_MAX_NESTING;
        this.tabWidth = options.tabWidth ?? DEFAULT_TAB_WIDTH;
        this.isHeader = options.isHeader ?? false;
        this.disabledRules = new Set(options.disabledRules ?? []);

        this.collectTypedefNames();
    }

    closeOf(openIndex: number): number { return findMatchingClose(this.tokens, openIndex); }
    openOf(closeIndex: number): number { return findMatchingOpen(this.tokens, closeIndex); }

    /** The leading whitespace (tabs and spaces) of a 0-based line. */
    indentationOf(line: number): string { return /^[ \t]*/.exec(this.lines[line] ?? '')![0]; }

    private collectTypedefNames(): void {
        const tokens = this.tokens;
        for (let i = 0; i < tokens.length; i++) {
            if (!isIdentifier(tokens[i], 'typedef')) { continue; }
            // The name being defined is the last identifier before the `;` (outside any brackets).
            let depth = 0;
            let lastName: Token | undefined;
            for (let j = i + 1; j < tokens.length; j++) {
                const t = tokens[j];
                if (isPunct(t, '{', '(', '[')) { depth++; }
                else if (isPunct(t, '}', ')', ']')) { depth--; }
                else if (isPunct(t, ';') && depth === 0) { break; }
                else if (depth === 0 && t.kind === 'identifier') { lastName = t; }
            }
            if (lastName) { this.typedefNames.add(lastName.text); }
        }
    }
}
