import { Comment, Directive, Token, TokenKind } from './types';

export interface LexResult {
    tokens: Token[];
    comments: Comment[];
    directives: Directive[];
}

const THREE_CHAR_OPERATORS = new Set(['<<=', '>>=', '...']);
const TWO_CHAR_OPERATORS = new Set([
    '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||',
    '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '##',
]);

const isDigit = (c: string): boolean => c >= '0' && c <= '9';

/**
 * Splits C source code into tokens, comments and preprocessor directives.
 * It does not understand C, it only recognises the pieces.
 */
export function lex(source: string): LexResult {
    return new Lexer(source).run();
}

class Lexer {
    private pos = 0;
    private line = 0;
    private col = 0;
    /** True while only whitespace has been seen on the current line. */
    private atLineStart = true;
    /** The last line that contained a token or a directive (used to detect trailing comments). */
    private lastCodeLine = -1;

    private readonly tokens: Token[] = [];
    private readonly comments: Comment[] = [];
    private readonly directives: Directive[] = [];

    constructor(private readonly src: string) {}

    run(): LexResult {
        while (this.pos < this.src.length) { this.readNext(); }
        return { tokens: this.tokens, comments: this.comments, directives: this.directives };
    }

    private readNext(): void {
        const c = this.src[this.pos];
        if (c === '\n') { this.pos++; this.line++; this.col = 0; this.atLineStart = true; return; }
        if (c === '\r') { this.pos++; return; }
        if (' \t\f\v'.includes(c)) { this.pos++; this.col++; return; }

        if (this.startsWith('//')) { this.readLineComment(); return; }
        if (this.startsWith('/*')) { this.readBlockComment(); return; }
        if (c === '#' && this.atLineStart) { this.readDirective(); return; }
        if (c === '"' || c === "'") { this.readQuoted(c); return; }
        if (isDigit(c) || (c === '.' && isDigit(this.src[this.pos + 1] ?? ''))) { this.readNumber(); return; }
        if (/[A-Za-z_$]/.test(c)) { this.readIdentifier(); return; }
        this.readPunctuation();
    }

    private startsWith(text: string): boolean {
        return this.src.startsWith(text, this.pos);
    }

    /** Adds a single-line token of `length` characters at the current position. */
    private pushToken(kind: TokenKind, length: number): void {
        const text = this.src.slice(this.pos, this.pos + length);
        this.tokens.push({ kind, text, line: this.line, col: this.col, endCol: this.col + length });
        this.pos += length;
        this.col += length;
        this.lastCodeLine = this.line;
        this.atLineStart = false;
    }

    private readLineComment(): void {
        let end = this.pos;
        while (end < this.src.length && this.src[end] !== '\n') { end++; }
        const text = this.src.slice(this.pos, end).replace(/\r$/, '');
        this.comments.push({
            isBlock: false, text, line: this.line, col: this.col, endLine: this.line, endCol: this.col + text.length,
            isTrailing: this.lastCodeLine === this.line,
        });
        this.col += end - this.pos;
        this.pos = end;
        this.atLineStart = false;
    }

    private readBlockComment(): void {
        let close = this.pos + 2;
        while (close < this.src.length && !(this.src[close] === '*' && this.src[close + 1] === '/')) { close++; }
        const end = Math.min(this.src.length, close + 2);

        let endLine = this.line, endCol = this.col;
        for (let i = this.pos; i < end; i++) {
            if (this.src[i] === '\n') { endLine++; endCol = 0; }
            else if (this.src[i] !== '\r') { endCol++; }
        }
        this.comments.push({
            isBlock: true, text: this.src.slice(this.pos, end), line: this.line, col: this.col, endLine, endCol,
            isTrailing: this.lastCodeLine === this.line,
        });
        this.pos = end;
        this.line = endLine;
        this.col = endCol;
        this.atLineStart = false;
    }

    /** Reads a whole `#...` line (joining `\` continuations). A comment on the same line is left for readNext. */
    private readDirective(): void {
        const startLine = this.line;
        let text = '';
        let i = this.pos;
        while (i < this.src.length) {
            const ch = this.src[i];
            const isContinuation = ch === '\\' && (this.src[i + 1] === '\n' || (this.src[i + 1] === '\r' && this.src[i + 2] === '\n'));
            if (isContinuation) {
                i += this.src[i + 1] === '\n' ? 2 : 3;
                this.line++;
                this.col = 0;
                text += ' ';
                continue;
            }
            if (ch === '\n') { break; }
            if (ch === '/' && (this.src[i + 1] === '/' || this.src[i + 1] === '*')) { break; }
            if (ch !== '\r') { text += ch; this.col++; }
            i++;
        }
        this.directives.push({ line: startLine, endLine: this.line, text: text.trim() });
        this.lastCodeLine = this.line;
        this.pos = i;
        this.atLineStart = false;
    }

    /** A string "..." or a character '...' literal. */
    private readQuoted(quote: string): void {
        let i = this.pos + 1;
        while (i < this.src.length && this.src[i] !== quote && this.src[i] !== '\n') {
            if (this.src[i] === '\\') {
                if (this.src[i + 1] === '\n') { i++; break; }
                i++;
            }
            i++;
        }
        if (this.src[i] === quote) { i++; }
        const end = Math.min(i, this.src.length);
        this.pushToken(quote === '"' ? 'string' : 'char', end - this.pos);
    }

    private readNumber(): void {
        let i = this.pos;
        while (i < this.src.length && /[0-9A-Za-z_.]/.test(this.src[i])) {
            const isExponent = /[eEpP]/.test(this.src[i]) && (this.src[i + 1] === '+' || this.src[i + 1] === '-');
            i += isExponent ? 2 : 1;
        }
        this.pushToken('number', i - this.pos);
    }

    private readIdentifier(): void {
        let i = this.pos;
        while (i < this.src.length && /[A-Za-z0-9_$]/.test(this.src[i])) { i++; }
        this.pushToken('identifier', i - this.pos);
    }

    private readPunctuation(): void {
        let length = 1;
        if (THREE_CHAR_OPERATORS.has(this.src.slice(this.pos, this.pos + 3))) { length = 3; }
        else if (TWO_CHAR_OPERATORS.has(this.src.slice(this.pos, this.pos + 2))) { length = 2; }
        this.pushToken('punct', length);
    }
}
