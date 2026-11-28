import { RULES } from '../catalog';
import { AnalysisContext } from '../context';
import { isPascalCase, isUpperCase } from '../naming';
import { isNumber, isPunct } from '../tokenUtils';
import { FunctionInfo, Token } from '../types';
import { checkArrayDimensions } from './arrayDimensions';
import { DeclarationScope, Declarator, DeclaratorList, readDeclarators } from './declarators';
import { checkFunctionName, checkVariableName } from './nameChecks';
import { checkParameters } from './parameters';
import { RecordKind, readSpecifiers, Specifiers } from './specifiers';

export interface ParsedDeclaration {
    /** Index of the token to continue from. */
    end: number;
    /** Token index of the `{` when the declaration is a function definition, otherwise -1. */
    bodyOpen: number;
}

/**
 * Recognises declarations (variables, functions, structs, enums, typedefs) and applies the
 * rules that belong to them: naming, globals, array sizes, prototypes...
 */
export class DeclarationParser {
    constructor(private readonly ctx: AnalysisContext) {}

    /** Parses a declaration starting at token `start`, or returns null if the tokens are something else. */
    parse(start: number, scope: DeclarationScope): ParsedDeclaration | null {
        const specs = readSpecifiers(this.ctx, start);
        if (!specs) { return null; }
        const list = readDeclarators(this.ctx, specs.next, scope);
        if (!list) { return null; }

        // The tokens are definitely a declaration, so it is safe to report problems now.
        this.applyRules(start, specs, list, scope);
        return { end: list.end, bodyOpen: list.bodyOpen };
    }

    private applyRules(start: number, specs: Specifiers, list: DeclaratorList, scope: DeclarationScope): void {
        if (specs.recordBodyOpen >= 0 && specs.recordKind) {
            this.checkRecordBody(specs.recordBodyOpen, specs.recordKind);
        }
        this.checkRecordTag(specs);

        const hasVariable = list.declarators.some(d => !d.isFunction);
        if (specs.isStatic && hasVariable && scope !== 'member' && specs.staticToken) {
            this.ctx.reporter.atToken(specs.staticToken, RULES.staticVariable);
        }

        for (const declarator of list.declarators) {
            if (specs.isTypedef) { this.checkTypedefName(specs, declarator); }
            else if (declarator.isFunction) { this.handleFunction(start, specs, declarator, list, scope); }
            else { this.handleVariable(specs, declarator, scope); }
        }
    }

    // ------------------------------------------------------------------ struct / enum / typedef names

    /** `struct feature_node {...}` / `enum day {...}`: the type name must be PascalCase (2.0.6, 2.0.7). */
    private checkRecordTag(specs: Specifiers): void {
        if (!specs.tagToken || specs.recordBodyOpen < 0 || !specs.recordKind) { return; }
        this.checkTypeName(specs.tagToken, specs.recordKind);
    }

    /** `typedef struct {...} Name;` */
    private checkTypedefName(specs: Specifiers, declarator: Declarator): void {
        if (specs.recordKind) { this.checkTypeName(declarator.nameToken, specs.recordKind); }
    }

    private checkTypeName(name: Token, kind: RecordKind): void {
        if (isPascalCase(name.text)) { return; }
        const rule = kind === 'enum' ? RULES.enumTypeCase : RULES.structTypeCase;
        this.ctx.reporter.atToken(name, rule, name.text);
    }

    // ------------------------------------------------------------------ functions

    private handleFunction(start: number, specs: Specifiers, d: Declarator, list: DeclaratorList, scope: DeclarationScope): void {
        if (scope !== 'global' || !d.params) { return; }
        const { facts, tokens } = this.ctx;

        if (list.bodyOpen < 0) {
            // a prototype: its parameters are not "magic numbers" and need no naming check
            facts.prototypes.push({ name: d.nameToken.text, nameIndex: d.nameIndex });
            facts.exemptRange(d.params[0], d.params[1] + 1);
            return;
        }

        const info: FunctionInfo = {
            name: d.nameToken.text,
            nameToken: d.nameToken,
            declStart: start,
            bodyOpen: list.bodyOpen,
            bodyClose: tokens.length,                  // updated when the closing brace is reached
            isMain: d.nameToken.text === 'main',
            pointerNames: new Set(),
            returnsPointer: d.isPointer,
            returnsPlainInt: specs.isPlainInt && !d.isPointer,
            localArraySizeMacros: new Set(),
        };
        facts.functions.push(info);

        if (!info.isMain) { checkFunctionName(this.ctx, d.nameToken, specs.isBool && !d.isPointer); }
        // The parameters are checked before the function becomes "current", so a macro that only appears
        // in a parameter's dimensions (int m[][SIZE]) is not treated as a local array size (rule 4.0.3).
        checkParameters(this.ctx, d.params[0], d.params[1], info);
        facts.currentFunction = info;
    }

    // ------------------------------------------------------------------ variables

    private handleVariable(specs: Specifiers, d: Declarator, scope: DeclarationScope): void {
        const { facts, reporter } = this.ctx;

        checkVariableName(this.ctx, d.nameToken, specs.isBool && !d.isPointer && d.dims.length === 0);

        // static variables were already reported once for the whole declaration
        if (!specs.isStatic && scope === 'global' && !specs.isExtern) {
            reporter.atToken(d.nameToken, RULES.globalVariable);
        }

        if (scope === 'local' && specs.isPlainInt && !d.isPointer && d.dims.length === 0 && facts.currentFunction) {
            facts.intVariables.push({
                nameToken: d.nameToken, nameIndex: d.nameIndex, owner: facts.currentFunction, initializer: d.initializer,
            });
        }
        if (d.isPointer) { this.rememberPointer(d.nameToken.text, scope); }

        checkArrayDimensions(this.ctx, d.dims);
        if (d.initializer) { this.checkInitializer(d); }
    }

    private rememberPointer(name: string, scope: DeclarationScope): void {
        const { facts } = this.ctx;
        if (scope === 'global') { facts.globalPointers.add(name); }
        else if (scope === 'local') { facts.currentFunction?.pointerNames.add(name); }
        else { facts.memberPointers.add(name); }
    }

    /** `int x = 5;` is how a named constant is defined, so a lone number there is not "magic" (3.0.5). */
    private checkInitializer(d: Declarator): void {
        if (!d.initializer) { return; }
        const { tokens, facts, reporter } = this.ctx;
        const [from, to] = d.initializer;
        const length = to - from;

        if (length === 1 && isNumber(tokens[from])) { facts.exemptNumbers.add(from); }
        if (length === 2 && isPunct(tokens[from], '-') && isNumber(tokens[from + 1])) { facts.exemptNumbers.add(from + 1); }
        if (isPunct(tokens[from], '{')) { facts.exemptRange(from, to); }   // {1, 2, 3} array contents
        if (d.isPointer && length === 1 && /^0[uUlL]*$/.test(tokens[from].text)) {
            reporter.atToken(tokens[from], RULES.zeroInsteadOfNull);
        }
    }

    // ------------------------------------------------------------------ struct and enum bodies

    private checkRecordBody(open: number, kind: RecordKind): void {
        const close = this.ctx.closeOf(open);
        if (close < 0) { return; }
        this.ctx.facts.recordBrace(this.ctx.tokens, open);
        if (kind === 'enum') { this.checkEnumValues(open, close); }
        else { this.checkMembers(open, close); }
    }

    /** Enum values must be UPPER_CASE (2.0.6); explicit values (`= 5`) are not magic numbers. */
    private checkEnumValues(open: number, close: number): void {
        const { tokens, reporter } = this.ctx;
        let i = open + 1;
        let expectingName = true;
        while (i < close) {
            const token = tokens[i];
            if (expectingName && token.kind === 'identifier') {
                if (!isUpperCase(token.text)) { reporter.atToken(token, RULES.enumValueCase, token.text); }
                expectingName = false;
                i++;
                if (isPunct(tokens[i], '=')) { i = this.skipEnumValueExpression(i + 1, close); }
                continue;
            }
            if (isPunct(token, ',')) { expectingName = true; }
            i++;
        }
    }

    /** Skips the expression after `=` in an enum, marking its numbers as not magic. Returns the index of the `,`. */
    private skipEnumValueExpression(from: number, close: number): number {
        const { tokens, facts } = this.ctx;
        let depth = 0;
        let i = from;
        while (i < close) {
            const token = tokens[i];
            if (token.kind === 'punct') {
                if (isPunct(token, '(', '[')) { depth++; }
                else if (isPunct(token, ')', ']')) { depth--; }
                else if (depth === 0 && isPunct(token, ',')) { break; }
            }
            facts.exemptNumbers.add(i);
            i++;
        }
        return i;
    }

    /** Struct members are declarations too (2.0.7: camelCase). */
    private checkMembers(open: number, close: number): void {
        const { tokens } = this.ctx;
        let i = open + 1;
        while (i < close) {
            const member = this.parse(i, 'member');
            if (member) {
                i = member.end;
            } else {
                while (i < close && !isPunct(tokens[i], ';')) { i++; }
                i++;
            }
        }
    }
}
