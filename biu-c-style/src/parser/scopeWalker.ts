import { RULES } from '../catalog';
import { CONTROL_KEYWORDS } from '../config';
import { AnalysisContext } from '../context';
import { isIdentifier, isPunct } from '../tokenUtils';
import { Token } from '../types';
import { DeclarationParser } from './declarationParser';

interface Scope {
    kind: 'function' | 'block';
    /** An if / for / while / switch / else / do block (counted for the nesting limit). */
    isControl: boolean;
    /** The keyword that opened a control block. */
    header?: Token;
    isSwitch: boolean;
    hasDefault: boolean;
}

/**
 * Walks through the file once, keeping track of the `{ }` scopes.
 * At the start of every statement it asks the DeclarationParser whether a declaration begins there.
 *
 * Rules that live here because they depend on the scope structure:
 *   4.0.1 nesting depth, 4.0.2 `default` in switch, and recording braces for 6.0.4.
 */
export class ScopeWalker {
    private readonly stack: Scope[] = [];
    private controlDepth = 0;
    private parenDepth = 0;
    private atStatementStart = true;
    private pendingFunctionOpen = -1;
    private index = 0;

    constructor(private readonly ctx: AnalysisContext, private readonly parser: DeclarationParser) {}

    run(): void {
        while (this.index < this.ctx.tokens.length) { this.step(); }
    }

    private get token(): Token { return this.ctx.tokens[this.index]; }
    private get insideFunction(): boolean { return this.stack.length > 0; }

    private step(): void {
        if (this.atStatementStart && this.parenDepth === 0 && this.tryParseDeclaration()) { return; }
        this.atStatementStart = false;

        if (isIdentifier(this.token, 'default')) { this.markDefaultSeen(); }

        if (this.token.kind !== 'punct') { this.index++; return; }
        switch (this.token.text) {
            case '(': this.onOpenParen(); return;
            case ')': this.parenDepth = Math.max(0, this.parenDepth - 1); break;
            case ';': if (this.parenDepth === 0) { this.atStatementStart = true; } break;
            case '{': this.onOpenBrace(); return;
            case '}': this.onCloseBrace(); break;
        }
        this.index++;
    }

    /** A declaration may start here: parse it and skip past it. Returns false if it is not a declaration. */
    private tryParseDeclaration(): boolean {
        const declaration = this.parser.parse(this.index, this.insideFunction ? 'local' : 'global');
        if (!declaration) { return false; }
        if (declaration.bodyOpen >= 0) {
            this.pendingFunctionOpen = declaration.bodyOpen;   // the `{` is handled by onOpenBrace
            this.index = declaration.bodyOpen;
            this.atStatementStart = false;
        } else {
            this.index = declaration.end;
            this.atStatementStart = true;
        }
        return true;
    }

    private markDefaultSeen(): void {
        for (let i = this.stack.length - 1; i >= 0; i--) {
            if (this.stack[i].isSwitch) { this.stack[i].hasDefault = true; return; }
        }
    }

    // ------------------------------------------------------------------ parentheses

    private onOpenParen(): void {
        const { tokens } = this.ctx;
        // `for (int i = 0; ...)`: the part before the first `;` can be a declaration
        if (isIdentifier(tokens[this.index - 1], 'for') && this.insideFunction) {
            const declaration = this.parser.parse(this.index + 1, 'local');
            if (declaration && declaration.bodyOpen < 0) {
                this.parenDepth++;
                this.index = declaration.end;
                return;
            }
        }
        this.parenDepth++;
        this.index++;
    }

    // ------------------------------------------------------------------ braces

    private onOpenBrace(): void {
        const { tokens, facts } = this.ctx;

        if (this.index === this.pendingFunctionOpen) {
            facts.recordBrace(tokens, this.index);
            this.stack.push({ kind: 'function', isControl: false, isSwitch: false, hasDefault: false });
            this.pendingFunctionOpen = -1;
            this.atStatementStart = true;
            this.index++;
            return;
        }

        const brace = this.classifyBrace();
        if (brace.kind === 'initializer') {
            // `= { 1, 2, 3 }` or a compound literal: skip it, its numbers are not magic
            const close = this.ctx.closeOf(this.index);
            const end = close < 0 ? tokens.length : close + 1;
            facts.exemptRange(this.index, end);
            this.index = end;
            return;
        }

        facts.recordBrace(tokens, this.index);
        this.stack.push({
            kind: 'block', isControl: brace.isControl, header: brace.header,
            isSwitch: brace.header?.text === 'switch', hasDefault: false,
        });
        if (brace.isControl) { this.enterControlBlock(brace.header); }
        this.atStatementStart = true;
        this.index++;
    }

    private classifyBrace(): { kind: 'initializer' } | { kind: 'block'; isControl: boolean; header?: Token } {
        const { tokens } = this.ctx;
        const previous = tokens[this.index - 1];

        if (!this.insideFunction || !previous || isPunct(previous, '=', ',', '(', '{')) { return { kind: 'initializer' }; }

        if (isPunct(previous, ')')) {
            const open = this.ctx.openOf(this.index - 1);
            const keyword = open > 0 ? tokens[open - 1] : undefined;
            if (keyword && isIdentifier(keyword, ...CONTROL_KEYWORDS)) { return { kind: 'block', isControl: true, header: keyword }; }
            return { kind: 'initializer' };                     // a compound literal such as (Point){1, 2}
        }
        if (isIdentifier(previous, 'else', 'do')) { return { kind: 'block', isControl: true, header: previous }; }
        return { kind: 'block', isControl: false };             // a plain { ... } block
    }

    /** Rule 4.0.1: too many nested if / for / while / switch blocks. */
    private enterControlBlock(header: Token | undefined): void {
        this.controlDepth++;
        if (this.controlDepth > this.ctx.maxNesting && header) {
            this.ctx.reporter.atToken(header, RULES.deepNesting, this.controlDepth);
        }
    }

    private onCloseBrace(): void {
        const scope = this.stack.pop();
        if (scope) {
            if (scope.kind === 'function' && this.ctx.facts.currentFunction) {
                this.ctx.facts.currentFunction.bodyClose = this.index;
                this.ctx.facts.currentFunction = null;
            }
            if (scope.isControl) { this.controlDepth--; }
            if (scope.isSwitch && !scope.hasDefault && scope.header) {
                this.ctx.reporter.atToken(scope.header, RULES.missingDefault);   // rule 4.0.2
            }
        }
        this.atStatementStart = true;
    }
}
