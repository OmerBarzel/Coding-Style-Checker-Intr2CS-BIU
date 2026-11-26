/*
 * C style checker for the intro-to-CS course (Bar-Ilan).
 * Pure TypeScript, no dependency on VS Code, so it can be unit-tested from Node.
 *
 * Rule codes (e.g. "2.0.2") are the section numbers in the course's coding-style PDF.
 */

export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
    line: number;
    col: number;
    endLine: number;
    endCol: number;
    code: string;
    severity: Severity;
    message: string;
}

export interface Options {
    maxLineLength?: number;
    maxNesting?: number;
    tabWidth?: number;
    isHeader?: boolean;
    disabledRules?: string[];
}

type Kind = 'id' | 'num' | 'str' | 'chr' | 'p';
interface Tok { k: Kind; t: string; line: number; col: number; endCol: number }
interface Cmt { block: boolean; text: string; line: number; col: number; endLine: number; endCol: number; trailing: boolean }
interface Dir { line: number; endLine: number; text: string }

// ---------------------------------------------------------------- lexer

function lex(src: string): { toks: Tok[]; cmts: Cmt[]; dirs: Dir[] } {
    const toks: Tok[] = [];
    const cmts: Cmt[] = [];
    const dirs: Dir[] = [];
    const n = src.length;
    let i = 0, line = 0, col = 0, fresh = true, lastCodeLine = -1;
    const P3 = new Set(['<<=', '>>=', '...']);
    const P2 = new Set(['->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '##']);

    while (i < n) {
        const c = src[i];
        if (c === '\n') { i++; line++; col = 0; fresh = true; continue; }
        if (c === '\r') { i++; continue; }
        if (c === ' ' || c === '\t' || c === '\f' || c === '\v') { i++; col++; continue; }
        const startLine = line, startCol = col;

        if (c === '/' && src[i + 1] === '/') {
            let j = i;
            while (j < n && src[j] !== '\n') j++;
            const text = src.slice(i, j).replace(/\r$/, '');
            cmts.push({ block: false, text, line, col, endLine: line, endCol: col + text.length, trailing: lastCodeLine === line });
            col += j - i; i = j; fresh = false; continue;
        }
        if (c === '/' && src[i + 1] === '*') {
            let j = i + 2;
            while (j < n && !(src[j] === '*' && src[j + 1] === '/')) j++;
            const end = Math.min(n, j + 2);
            let l = line, cc = col;
            for (let k = i; k < end; k++) {
                if (src[k] === '\n') { l++; cc = 0; } else if (src[k] !== '\r') cc++;
            }
            cmts.push({ block: true, text: src.slice(i, end), line, col, endLine: l, endCol: cc, trailing: lastCodeLine === line });
            i = end; line = l; col = cc; fresh = false; continue;
        }
        if (c === '#' && fresh) {
            let text = '';
            let j = i;
            while (j < n) {
                const ch = src[j];
                if (ch === '\\' && (src[j + 1] === '\n' || (src[j + 1] === '\r' && src[j + 2] === '\n'))) {
                    j += src[j + 1] === '\n' ? 2 : 3; line++; col = 0; text += ' '; continue;
                }
                if (ch === '\n') break;
                if (ch === '/' && (src[j + 1] === '/' || src[j + 1] === '*')) break;
                if (ch !== '\r') { text += ch; col++; }
                j++;
            }
            dirs.push({ line: startLine, endLine: line, text: text.trim() });
            lastCodeLine = line; i = j; fresh = false; continue;
        }
        if (c === '"' || c === "'") {
            let j = i + 1;
            while (j < n && src[j] !== c && src[j] !== '\n') {
                if (src[j] === '\\') { if (src[j + 1] === '\n') { j++; break; } j++; }
                j++;
            }
            if (src[j] === c) j++;
            const text = src.slice(i, Math.min(j, n));
            toks.push({ k: c === '"' ? 'str' : 'chr', t: text, line, col, endCol: col + text.length });
            col += text.length; i += text.length; lastCodeLine = line; fresh = false; continue;
        }
        if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
            let j = i;
            while (j < n && /[0-9A-Za-z_.]/.test(src[j])) {
                if (/[eEpP]/.test(src[j]) && (src[j + 1] === '+' || src[j + 1] === '-')) j += 2; else j++;
            }
            const text = src.slice(i, j);
            toks.push({ k: 'num', t: text, line, col, endCol: col + text.length });
            col += text.length; i = j; lastCodeLine = line; fresh = false; continue;
        }
        if (/[A-Za-z_$]/.test(c)) {
            let j = i;
            while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
            const text = src.slice(i, j);
            toks.push({ k: 'id', t: text, line, col, endCol: col + text.length });
            col += text.length; i = j; lastCodeLine = line; fresh = false; continue;
        }
        let p = c;
        if (P3.has(src.slice(i, i + 3))) p = src.slice(i, i + 3);
        else if (P2.has(src.slice(i, i + 2))) p = src.slice(i, i + 2);
        toks.push({ k: 'p', t: p, line: startLine, col: startCol, endCol: startCol + p.length });
        col += p.length; i += p.length; lastCodeLine = line; fresh = false;
    }
    return { toks, cmts, dirs };
}

// ---------------------------------------------------------------- helpers

const BASE_TYPES = new Set([
    'void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', '_Bool', 'bool',
    'size_t', 'ssize_t', 'ptrdiff_t', 'wchar_t', 'FILE', 'time_t', 'clock_t', 'va_list',
    'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t', 'intptr_t', 'uintptr_t',
]);
const QUALIFIERS = new Set(['const', 'volatile', 'restrict', 'register', 'auto', 'inline', '_Noreturn']);
const KEYWORDS = new Set([
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'return', 'break', 'continue', 'goto',
    'sizeof', 'struct', 'union', 'enum', 'typedef', 'static', 'extern',
]);
const HEBREW_TRANSLIT = new Set([
    'shem', 'prati', 'mishpacha', 'mispar', 'misparim', 'gil', 'schum', 'sakhom', 'sachom', 'rishon', 'sheni', 'shlishi',
    'tov', 'ani', 'ata', 'hakol', 'harbe', 'pachot', 'yoter', 'ktana', 'gadol', 'rashima', 'matrisa', 'matritza',
    'tochnit', 'tokhnit', 'toxnit', 'ozer', 'shura', 'shurot', 'amuda', 'amudot', 'hadpasa', 'memutza', 'memuza', 'sakum',
]);
const BOOL_RE = /^(is|has|can|should|will|does|did|are|was|were|needs?|contains|allows?|must|may|starts|ends|equals)([A-Z0-9]|$)/;
const CAMEL_RE = /^[a-z][a-zA-Z0-9]*$/;
const PASCAL_RE = /^[A-Z][a-zA-Z0-9]*$/;
const UPPER_RE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;
const DIM_MACRO_RE = /^[A-Z][A-Z0-9_]*$/;
const SHORT_OK = new Set(['x', 'y', 'i', 'j', 'k']);
const ALLOWED_NUMBERS = new Set([0, 1, 2]);

const words = (s: string): string[] =>
    s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .split(/_+/).filter(Boolean).map(w => w.toLowerCase());
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const toCamel = (s: string) => { const w = words(s); return w.length ? w[0] + w.slice(1).map(cap).join('') : s; };
const toPascal = (s: string) => { const w = words(s); return w.length ? w.map(cap).join('') : s; };
const toUpper = (s: string) => { const w = words(s); return w.length ? w.join('_').toUpperCase() : s; };

const numValue = (s: string): number => {
    const isHex = /^0[xX]/.test(s);
    let x = s.replace(/[uUlL]+$/, '');
    if (!isHex) x = x.replace(/[fF]$/, '');
    return Number(x);
};

interface FuncInfo {
    name: string; nameTok: Tok; nameIdx: number; declIdx: number; openIdx: number; closeIdx: number;
    isMain: boolean; ptrNames: Set<string>; retPtr: boolean; localDims: Set<string>;
}
interface Declarator {
    nameTok: Tok; nameIdx: number; ptr: boolean; isFunc: boolean; params: [number, number] | null;
    dims: [number, number][]; init: [number, number] | null;
}
interface Scope { kind: 'func' | 'block'; control: boolean; header?: Tok; isSwitch: boolean; hasDefault: boolean }

// ---------------------------------------------------------------- main entry

export function checkC(src: string, opts: Options = {}): Issue[] {
    const maxLen = opts.maxLineLength ?? 120;
    const maxNest = opts.maxNesting ?? 3;
    const tabW = opts.tabWidth ?? 4;
    const { toks, cmts, dirs } = lex(src);
    const lines = src.split('\n').map(l => l.replace(/\r$/, ''));
    const issues: Issue[] = [];

    const addAt = (line: number, col: number, endLine: number, endCol: number, code: string, severity: Severity, message: string) => {
        issues.push({ line, col, endLine, endCol, code, severity, message });
    };
    const add = (a: Tok, code: string, severity: Severity, message: string, b: Tok = a) =>
        addAt(a.line, a.col, b.line, b.endCol, code, severity, message);

    // ---- typedef names (pre-scan) so that "Foo x;" is recognised as a declaration
    const typedefNames = new Set<string>();
    for (let i = 0; i < toks.length; i++) {
        if (toks[i].k !== 'id' || toks[i].t !== 'typedef') continue;
        let depth = 0, last: Tok | undefined;
        for (let j = i + 1; j < toks.length; j++) {
            const t = toks[j];
            if (t.k === 'p' && (t.t === '{' || t.t === '(' || t.t === '[')) depth++;
            else if (t.k === 'p' && (t.t === '}' || t.t === ')' || t.t === ']')) depth--;
            else if (t.k === 'p' && t.t === ';' && depth === 0) break;
            else if (depth === 0 && t.k === 'id') last = t;
        }
        if (last) typedefNames.add(last.t);
    }

    const match = (i: number): number => {
        const open = toks[i].t;
        const close = open === '(' ? ')' : open === '[' ? ']' : '}';
        let d = 0;
        for (let j = i; j < toks.length; j++) {
            if (toks[j].k !== 'p') continue;
            if (toks[j].t === open) d++;
            else if (toks[j].t === close) { d--; if (d === 0) return j; }
        }
        return -1;
    };
    const matchBack = (close: number): number => {
        let d = 0;
        for (let j = close; j >= 0; j--) {
            if (toks[j].k !== 'p') continue;
            if (toks[j].t === ')') d++;
            else if (toks[j].t === '(') { d--; if (d === 0) return j; }
        }
        return -1;
    };

    // ---- shared state of the structure pass
    const exempt = new Set<number>();        // number tokens that are not "magic" (initialisers, enum values, ...)
    const dimTokens = new Set<number>();     // tokens inside array dimensions
    const dimMacros = new Set<string>();
    const globalPtrs = new Set<string>();
    const memberPtrs = new Set<string>();
    const defs: FuncInfo[] = [];
    const protos: { name: string; idx: number }[] = [];
    const braces: { idx: number; allman: boolean }[] = [];
    let curFunc = null as FuncInfo | null;

    const recordBrace = (idx: number) => {
        const prev = toks[idx - 1];
        braces.push({ idx, allman: !!prev && prev.line < toks[idx].line });
    };

    const checkHebrewName = (tok: Tok) => {
        if (words(tok.t).some(w => HEBREW_TRANSLIT.has(w))) {
            add(tok, '2.0.1', 'info', `"${tok.t}" looks like a Hebrew word written in English letters. Use English names.`);
        }
    };
    const checkVarName = (tok: Tok, boolish: boolean) => {
        const name = tok.t;
        if (!CAMEL_RE.test(name)) {
            add(tok, '2.0.2', 'error', `Variable names must be camelCase, e.g. ${toCamel(name)}.`);
        } else if (name.length === 1 && !SHORT_OK.has(name)) {
            add(tok, '2.0.2', 'info', `Single-letter names (x, y, i, j, k) are only for short-lived loop variables. Otherwise use a meaningful name.`);
        } else if (boolish && !BOOL_RE.test(name)) {
            add(tok, '2.0.4', 'warning', `Boolean variables should start with a question word (is / has / can / should), e.g. is${cap(name)}.`);
        }
        checkHebrewName(tok);
    };
    const checkDims = (dims: [number, number][]) => {
        for (const [o, c] of dims) {
            for (let k = o + 1; k < c; k++) { dimTokens.add(k); exempt.add(k); }
            const inner = toks.slice(o + 1, c);
            if (inner.length === 0) continue; // int a[] = {...} / parameters like int a[] are fine
            if (inner.length === 1 && inner[0].k === 'id' && DIM_MACRO_RE.test(inner[0].t)) {
                dimMacros.add(inner[0].t);
                curFunc?.localDims.add(inner[0].t);
                continue;
            }
            add(inner[0], '3.0.6', 'error',
                `Array size must be a constant defined with #define, e.g. int arr[SIZE].`, inner[inner.length - 1]);
        }
    };

    // ---- parameters of a function definition
    const parseParams = (a: number, b: number, info: FuncInfo) => {
        let s = a + 1, depth = 0;
        for (let k = a + 1; k <= b; k++) {
            const t = toks[k];
            if (k < b && t.k === 'p') {
                if (t.t === '(' || t.t === '[' || t.t === '{') depth++;
                else if (t.t === ')' || t.t === ']' || t.t === '}') depth--;
            }
            if (k === b || (depth === 0 && t.k === 'p' && t.t === ',')) { parseParam(s, k, info); s = k + 1; }
        }
    };
    const parseParam = (s: number, e: number, info: FuncInfo) => {
        if (e - s <= 0) return;
        if (e - s === 1 && (toks[s].t === 'void' || toks[s].t === '...')) return;
        let j = s, sawType = false, isBool = false;
        while (j < e && toks[j].k === 'id') {
            const w = toks[j].t;
            if (w === 'struct' || w === 'union' || w === 'enum') { sawType = true; j += 2; continue; }
            if (QUALIFIERS.has(w)) { j++; continue; }
            if (BASE_TYPES.has(w) || (typedefNames.has(w) && !sawType)) {
                if (sawType && !BASE_TYPES.has(w)) break;
                if (w === 'bool' || w === '_Bool') isBool = true;
                sawType = true; j++; continue;
            }
            break;
        }
        if (!sawType) return;
        let ptr = false;
        while (j < e && (toks[j].t === '*' || (toks[j].k === 'id' && QUALIFIERS.has(toks[j].t)))) { if (toks[j].t === '*') ptr = true; j++; }
        let nameTok: Tok | undefined;
        if (toks[j]?.t === '(' && toks[j + 1]?.t === '*') {
            j += 2; while (j < e && toks[j].t === '*') j++;
            if (toks[j]?.k === 'id') nameTok = toks[j];
            ptr = true;
        } else if (j < e && toks[j].k === 'id') {
            nameTok = toks[j]; j++;
        }
        const dims: [number, number][] = [];
        while (j < e && toks[j].t === '[') {
            const m = match(j); if (m < 0 || m > e) break;
            dims.push([j, m]); j = m + 1;
        }
        if (nameTok) {
            checkVarName(nameTok, isBool && !ptr && dims.length === 0);
            if (ptr || dims.length > 0) info.ptrNames.add(nameTok.t);
        }
        checkDims(dims);
    };

    // ---- struct / union / enum bodies
    const processRecordBody = (open: number, kind: string) => {
        const close = match(open);
        if (close < 0) return;
        recordBrace(open);
        if (kind === 'enum') {
            let k = open + 1, expectName = true;
            while (k < close) {
                const t = toks[k];
                if (expectName && t.k === 'id') {
                    if (!UPPER_RE.test(t.t)) {
                        add(t, '2.0.6', 'error', `Enum values must be UPPER_CASE, e.g. ${toUpper(t.t)}.`);
                    }
                    expectName = false; k++;
                    if (toks[k]?.t === '=') {
                        k++;
                        let d = 0;
                        while (k < close) {
                            const x = toks[k];
                            if (x.k === 'p') {
                                if (x.t === '(' || x.t === '[') d++;
                                else if (x.t === ')' || x.t === ']') d--;
                                else if (d === 0 && x.t === ',') break;
                            }
                            exempt.add(k); k++;
                        }
                    }
                    continue;
                }
                if (t.t === ',') expectName = true;
                k++;
            }
        } else {
            let k = open + 1;
            while (k < close) {
                const r = parseDecl(k, 'member');
                if (r) { k = r.end; } else { while (k < close && toks[k].t !== ';') k++; k++; }
            }
        }
    };

    // ---- declarations: returns null when the tokens are not a declaration
    function parseDecl(start: number, ctx: 'global' | 'local' | 'member'): { end: number; body: number } | null {
        let j = start;
        let isTypedef = false, isStatic = false, isExtern = false, isBool = false, sawType = false, hasRecord = false;
        let staticTok: Tok | undefined, tagTok: Tok | undefined;
        let recordKind = '', bodyOpen = -1;
        while (j < toks.length && toks[j].k === 'id') {
            const s = toks[j].t;
            if (s === 'typedef') { isTypedef = true; j++; continue; }
            if (s === 'static') { isStatic = true; staticTok = toks[j]; j++; continue; }
            if (s === 'extern') { isExtern = true; j++; continue; }
            if (QUALIFIERS.has(s)) { j++; continue; }
            if (s === 'struct' || s === 'union' || s === 'enum') {
                if (sawType) break;
                recordKind = s; sawType = true; hasRecord = true; j++;
                if (toks[j]?.k === 'id') { tagTok = toks[j]; j++; }
                if (toks[j]?.t === '{') {
                    const close = match(j);
                    if (close < 0) return null;
                    bodyOpen = j; j = close + 1;
                } else if (!tagTok) return null;
                continue;
            }
            if (BASE_TYPES.has(s) || (typedefNames.has(s) && !sawType)) {
                if (sawType && !BASE_TYPES.has(s)) break;
                if (s === 'bool' || s === '_Bool') isBool = true;
                sawType = true; j++; continue;
            }
            break;
        }
        if (!sawType) return null;

        const ds: Declarator[] = [];
        let endIdx = -1, bodyIdx = -1;
        if (toks[j]?.t === ';') {
            endIdx = j + 1;
        } else {
            for (;;) {
                let ptr = false;
                while (toks[j] && (toks[j].t === '*' || (toks[j].k === 'id' && QUALIFIERS.has(toks[j].t)))) {
                    if (toks[j].t === '*') ptr = true;
                    j++;
                }
                const d: Declarator = { nameTok: toks[j], nameIdx: j, ptr, isFunc: false, params: null, dims: [], init: null };
                if (toks[j]?.t === '(' && toks[j + 1]?.t === '*') {
                    j += 2;
                    while (toks[j]?.t === '*') j++;
                    if (toks[j]?.k !== 'id') return null;
                    d.nameTok = toks[j]; d.nameIdx = j; d.ptr = true; j++;
                    while (toks[j]?.t === '[') { const m = match(j); if (m < 0) return null; j = m + 1; }
                    if (toks[j]?.t !== ')') return null;
                    j++;
                    if (toks[j]?.t === '(') { const m = match(j); if (m < 0) return null; j = m + 1; }
                } else if (toks[j]?.k === 'id' && !KEYWORDS.has(toks[j].t)) {
                    d.nameTok = toks[j]; d.nameIdx = j; j++;
                } else return null;

                if (toks[j]?.t === '(' && !(toks[j - 1]?.t === ')')) {
                    const m = match(j); if (m < 0) return null;
                    d.isFunc = true; d.params = [j, m]; j = m + 1;
                    ds.push(d);
                    if (toks[j]?.t === '{' && ctx === 'global' && ds.length === 1) { bodyIdx = j; break; }
                    if (toks[j]?.t === ';') { endIdx = j + 1; break; }
                    return null;
                }
                while (toks[j]?.t === '[') {
                    const m = match(j); if (m < 0) return null;
                    d.dims.push([j, m]); j = m + 1;
                }
                if (toks[j]?.t === ':') { while (j < toks.length && toks[j].t !== ',' && toks[j].t !== ';') j++; }
                if (toks[j]?.t === '=') {
                    const a = j + 1;
                    let k = a, depth = 0;
                    for (; k < toks.length; k++) {
                        const t = toks[k];
                        if (t.k !== 'p') continue;
                        if (t.t === '(' || t.t === '[' || t.t === '{') depth++;
                        else if (t.t === ')' || t.t === ']' || t.t === '}') { depth--; if (depth < 0) return null; }
                        else if (depth === 0 && (t.t === ',' || t.t === ';')) break;
                    }
                    if (k >= toks.length) return null;
                    d.init = [a, k]; j = k;
                }
                ds.push(d);
                if (toks[j]?.t === ',') { j++; continue; }
                if (toks[j]?.t === ';') { endIdx = j + 1; break; }
                return null;
            }
        }

        // ---------- the tokens are a declaration: apply the rules
        if (bodyOpen >= 0) processRecordBody(bodyOpen, recordKind);
        if (tagTok && bodyOpen >= 0) {
            if (!PASCAL_RE.test(tagTok.t)) {
                add(tagTok, recordKind === 'enum' ? '2.0.6' : '2.0.7', 'error',
                    `${recordKind} type names must be PascalCase, e.g. ${toPascal(tagTok.t)}.`);
            }
        }
        const hasVar = ds.some(d => !d.isFunc);
        if (isStatic && hasVar && ctx !== 'member' && staticTok) {
            add(staticTok, '3.0.1', 'error', `Static variables are not allowed (unless defined in a file the TA provided).`);
        }
        for (const d of ds) {
            const name = d.nameTok.t;
            if (isTypedef) {
                if (hasRecord && !PASCAL_RE.test(name)) {
                    add(d.nameTok, recordKind === 'enum' ? '2.0.6' : '2.0.7', 'error',
                        `Type names must be PascalCase, e.g. ${toPascal(name)}.`);
                }
                continue;
            }
            if (d.isFunc) {
                if (ctx !== 'global' || !d.params) continue;
                if (bodyIdx >= 0) {
                    const info: FuncInfo = {
                        name, nameTok: d.nameTok, nameIdx: d.nameIdx, declIdx: start, openIdx: bodyIdx, closeIdx: toks.length,
                        isMain: name === 'main', ptrNames: new Set(), retPtr: d.ptr, localDims: new Set(),
                    };
                    defs.push(info);
                    curFunc = info;
                    if (!info.isMain) {
                        if (!CAMEL_RE.test(name)) {
                            add(d.nameTok, '2.0.3', 'error', `Function names must be camelCase, e.g. ${toCamel(name)}.`);
                        } else if (isBool && !d.ptr && !BOOL_RE.test(name)) {
                            add(d.nameTok, '2.0.4', 'warning', `Boolean functions should start with a question word (is / has / can / should), e.g. is${cap(name)}.`);
                        }
                        checkHebrewName(d.nameTok);
                    }
                    parseParams(d.params[0], d.params[1], info);
                } else {
                    protos.push({ name, idx: d.nameIdx });
                    for (let q = d.params[0]; q <= d.params[1]; q++) exempt.add(q); // numbers in a prototype are not "magic"
                }
                continue;
            }
            checkVarName(d.nameTok, isBool && !d.ptr && d.dims.length === 0);
            if (!isStatic && ctx === 'global' && !isExtern) { // (static variables are reported above)
                add(d.nameTok, '3.0.1', 'error', `Global variables are not allowed (unless defined in a file the TA provided).`);
            }
            if (d.ptr) {
                if (ctx === 'global') globalPtrs.add(name);
                else if (ctx === 'local') curFunc?.ptrNames.add(name);
                else memberPtrs.add(name);
            }
            checkDims(d.dims);
            if (d.init) {
                const [a, b] = d.init;
                if (b - a === 1 && toks[a].k === 'num') exempt.add(a);
                if (b - a === 2 && toks[a].t === '-' && toks[a + 1].k === 'num') exempt.add(a + 1);
                if (toks[a].t === '{') for (let k = a; k < b; k++) exempt.add(k);
                if (d.ptr && b - a === 1 && /^0[uUlL]*$/.test(toks[a].t)) {
                    add(toks[a], '3.0.4', 'error', `Initialize pointers with NULL, not 0.`);
                }
            }
        }
        return { end: endIdx >= 0 ? endIdx : bodyIdx, body: bodyIdx };
    }

    // ---- structure pass: scopes, nesting, switch/default, brace style
    {
        const stack: Scope[] = [];
        let controlDepth = 0, paren = 0, atStmt = true, pendingFuncOpen = -1, i = 0;
        while (i < toks.length) {
            const t = toks[i];
            const top = stack[stack.length - 1];
            if (atStmt && paren === 0) {
                const r = parseDecl(i, stack.length === 0 ? 'global' : 'local');
                if (r) {
                    if (r.body >= 0) { pendingFuncOpen = r.body; i = r.body; atStmt = false; continue; }
                    i = r.end; atStmt = true; continue;
                }
            }
            atStmt = false;
            if (t.k === 'id' && t.t === 'default') {
                for (let s = stack.length - 1; s >= 0; s--) if (stack[s].isSwitch) { stack[s].hasDefault = true; break; }
            }
            if (t.k === 'p') {
                if (t.t === '(') {
                    if (toks[i - 1]?.k === 'id' && toks[i - 1].t === 'for' && stack.length > 0) {
                        const r = parseDecl(i + 1, 'local');
                        if (r && r.body < 0) { paren++; i = r.end; continue; }
                    }
                    paren++;
                } else if (t.t === ')') paren = Math.max(0, paren - 1);
                else if (t.t === ';') { if (paren === 0) atStmt = true; }
                else if (t.t === '{') {
                    if (i === pendingFuncOpen) {
                        recordBrace(i);
                        stack.push({ kind: 'func', control: false, isSwitch: false, hasDefault: false });
                        pendingFuncOpen = -1; atStmt = true; i++; continue;
                    }
                    const prev = toks[i - 1];
                    let isInit = false, control = false, header: Tok | undefined;
                    if (stack.length === 0 || !prev || prev.t === '=' || prev.t === ',' || prev.t === '(' || prev.t === '{') isInit = true;
                    else if (prev.t === ')') {
                        const o = matchBack(i - 1);
                        const kw = o > 0 ? toks[o - 1] : undefined;
                        if (kw && kw.k === 'id' && ['if', 'for', 'while', 'switch'].includes(kw.t)) { header = kw; control = true; }
                        else isInit = true;
                    } else if (prev.k === 'id' && (prev.t === 'else' || prev.t === 'do')) { header = prev; control = true; }
                    if (isInit) {
                        const m = match(i);
                        const end = m < 0 ? toks.length : m + 1;
                        for (let k = i; k < end; k++) exempt.add(k);
                        i = end; continue;
                    }
                    recordBrace(i);
                    stack.push({ kind: 'block', control, header, isSwitch: !!header && header.t === 'switch', hasDefault: false });
                    if (control) {
                        controlDepth++;
                        if (controlDepth > maxNest && header) {
                            add(header, '4.0.1', 'warning',
                                `Deeply nested code (${controlDepth} levels). Simplify the conditions to stay close to the left edge, e.g. with an early return.`);
                        }
                    }
                    atStmt = true;
                } else if (t.t === '}') {
                    const sc = stack.pop();
                    if (sc) {
                        if (sc.kind === 'func' && curFunc) { curFunc.closeIdx = i; curFunc = null; }
                        if (sc.control) controlDepth--;
                        if (sc.isSwitch && !sc.hasDefault && sc.header) {
                            add(sc.header, '4.0.2', 'error', `Every switch must have a default case (it may be empty).`);
                        }
                    }
                    atStmt = true;
                }
            }
            i++;
        }
    }

    const funcOf = (idx: number): FuncInfo | undefined => defs.find(f => idx > f.openIdx && idx < f.closeIdx);

    // ---- #define names (2.0.5)
    for (const d of dirs) {
        const m = /^#\s*define\s+([A-Za-z_]\w*)(\(?)/.exec(d.text);
        if (!m || m[2] === '(' || m[1].startsWith('_')) continue;
        if (/[a-z]/.test(m[1])) {
            const lineText = lines[d.line] ?? '';
            const col = Math.max(0, lineText.indexOf(m[1], Math.max(0, lineText.indexOf('define'))));
            addAt(d.line, col, d.line, col + m[1].length, '2.0.5', 'error', `#define constants must be UPPER_CASE, e.g. ${toUpper(m[1])}.`);
        }
    }

    // ---- prototypes (4.0.5)
    if (!opts.isHeader && defs.length > 0) {
        const firstDef = Math.min(...defs.map(d => d.declIdx));
        for (const f of defs) {
            if (f.isMain) continue;
            const p = protos.find(x => x.name === f.name);
            if (!p) {
                add(f.nameTok, '4.0.5', 'error', `Missing function prototype for ${f.name} at the top of the file.`);
            } else if (p.idx > firstDef) {
                add(toks[p.idx], '4.0.5', 'error', `Function prototypes must be at the top of the file, above all implementations.`);
            }
        }
    }

    // ---- brace style consistency (6.0.4)
    if (braces.length > 1) {
        const ref = braces[0].allman;
        for (const b of braces.slice(1)) {
            if (b.allman !== ref) {
                add(toks[b.idx], '6.0.4', 'warning',
                    `Brace style must be consistent in the whole file. So far: ${ref ? 'braces on their own line' : 'braces on the same line'}.`);
            }
        }
    }

    // ---- flat token pass: magic numbers, NULL, malloc, one statement per line, array macros in helpers
    {
        let inCase = false, paren = 0;
        const isPtrEnding = (p: number): boolean => {
            const tk = toks[p];
            if (!tk || tk.k !== 'id') return false;
            const before = toks[p - 1];
            if (before && (before.t === '.' || before.t === '->')) return memberPtrs.has(tk.t);
            if (before && before.t === '*') return false;
            const f = funcOf(p);
            return (!!f && f.ptrNames.has(tk.t)) || globalPtrs.has(tk.t);
        };
        const isPtrStarting = (p: number): boolean => {
            const tk = toks[p];
            if (!tk || tk.k !== 'id') return false;
            const after = toks[p + 1];
            if (after && (after.t === '[' || after.t === '(' || after.t === '.' || after.t === '->')) return false;
            const f = funcOf(p);
            return (!!f && f.ptrNames.has(tk.t)) || globalPtrs.has(tk.t);
        };
        const nullMsg = `Compare and assign pointers with NULL, not 0.`;

        for (let k = 0; k < toks.length; k++) {
            const t = toks[k];
            if (t.k === 'id' && t.t === 'case') inCase = true;
            else if (inCase && t.k === 'p' && t.t === ':') inCase = false;
            if (t.k === 'p') {
                if (t.t === '(' || t.t === '[') paren++;
                else if (t.t === ')' || t.t === ']') paren = Math.max(0, paren - 1);
                else if (t.t === ';' && paren === 0) {
                    const nx = toks[k + 1];
                    if (nx && nx.line === t.line && !(nx.k === 'p' && nx.t === '}')) {
                        add(nx, '6.0.1', 'error', `Write only one statement per line.`);
                    }
                }
            }
            if (t.k === 'id' && (t.t === 'malloc' || t.t === 'calloc' || t.t === 'realloc') && toks[k + 1]?.t === '(') {
                const m = match(k + 1);
                if (m > 0) {
                    const inner = toks.slice(k + 2, m);
                    const hasSizeof = inner.some(x => x.k === 'id' && x.t === 'sizeof');
                    const nums = inner.filter(x => x.k === 'num' && numValue(x.t) > 1);
                    if (!hasSizeof && nums.length > 0) {
                        add(t, '3.0.2', 'warning', `Compute type sizes with sizeof (e.g. n * sizeof(int)) instead of writing a number.`);
                        for (let q = k + 2; q < m; q++) exempt.add(q);
                    }
                }
            }
            if (t.k === 'id' && dimMacros.has(t.t) && !dimTokens.has(k)) {
                const f = funcOf(k);
                if (f && !f.isMain && !f.localDims.has(t.t)) {
                    add(t, '4.0.3', 'warning',
                        `Outside main, do not use ${t.t} (the array size from #define). Pass the size as a parameter and use it.`);
                }
            }
            if (t.k !== 'num') continue;

            if (/^0[uUlL]*$/.test(t.t)) {
                const prev = toks[k - 1], next = toks[k + 1];
                const f = funcOf(k);
                if (prev && (prev.t === '==' || prev.t === '!=') && isPtrEnding(k - 2)) add(t, '3.0.4', 'error', nullMsg);
                else if (next && (next.t === '==' || next.t === '!=') && isPtrStarting(k + 2)) add(t, '3.0.4', 'error', nullMsg);
                else if (prev && prev.t === '=' && isPtrEnding(k - 2) && next && [';', ',', ')'].includes(next.t)) add(t, '3.0.4', 'error', nullMsg);
                else if (prev && prev.t === 'return' && next && next.t === ';' && f && f.retPtr) add(t, '3.0.4', 'error', nullMsg);
            }

            // magic numbers (3.0.5)
            if (exempt.has(k) || inCase) continue;
            const v = numValue(t.t);
            if (ALLOWED_NUMBERS.has(v)) continue;
            const prev = toks[k - 1], next = toks[k + 1];
            const prev2 = toks[k - 2];
            if (prev && prev.t === '=' && next && (next.t === ';' || next.t === ',')) continue;
            if (prev && prev.t === '-' && prev2 && prev2.t === '=' && next && next.t === ';') continue;
            let msg = `Magic number (${t.t}). Define it as a constant (#define) or a variable with a meaningful name.`;
            if (Number.isInteger(v) && v >= 32 && v <= 126) msg += " If this is a character, write it with quotes, e.g. 'a'.";
            add(t, '3.0.5', 'warning', msg);
        }
    }

    // ---- comments (5.x)
    const wsOf = (ln: number) => /^[ \t]*/.exec(lines[ln] ?? '')![0];
    {
        // 5.0.1 English only
        for (const c of cmts) {
            const m = /[\u0590-\u05FF]+/.exec(c.text);
            if (!m) continue;
            const before = c.text.slice(0, m.index);
            const nlCount = (before.match(/\n/g) || []).length;
            const lastNl = before.lastIndexOf('\n');
            const line = c.line + nlCount;
            const col = nlCount === 0 ? c.col + m.index : m.index - lastNl - 1;
            addAt(line, col, line, col + m[0].length, '5.0.1', 'error', `Comments must be written in English only.`);
        }

        // 5.0.2 opening comment
        const first = cmts[0];
        const firstTok = toks[0], firstDir = dirs[0];
        const startsFile = !!first && first.block &&
            (!firstTok || first.line < firstTok.line || (first.line === firstTok.line && first.col < firstTok.col)) &&
            (!firstDir || first.line < firstDir.line);
        if (!startsFile) {
            const len = Math.min(lines[0]?.length ?? 1, 1) || 1;
            addAt(0, 0, 0, len, '5.0.2', 'error', `Missing opening comment at the top of the file with Name, ID and Assignment.`);
        } else {
            const missing: string[] = [];
            const body = first.text.split('\n').map(l => l.replace(/^\s*(\/\*+|\*+\/?)?\s*/, '').replace(/\*+\/?\s*$/, '').trim());
            const need: [string, RegExp][] = [['Name', /^name\b/i], ['ID', /^id\b/i], ['Assignment', /^assignment\b/i]];
            const empty: string[] = [];
            for (const [label, re] of need) {
                const row = body.find(l => re.test(l));
                if (row === undefined) missing.push(label);
                else if (row.replace(re, '').replace(/[:\-\s]/g, '') === '') empty.push(label);
            }
            if (!/^\/\*{2,}/.test(first.text)) {
                addAt(first.line, first.col, first.line, first.col + 2, '5.0.2', 'warning', `The opening comment should use the /***** format (see section 5.0.2).`);
            }
            if (missing.length) {
                addAt(first.line, first.col, first.line, Math.max(first.col + 2, (lines[first.line] ?? '').length), '5.0.2', 'warning',
                    `The opening comment is missing the fields: ${missing.join(', ')}.`);
            }
            if (empty.length) {
                addAt(first.line, first.col, first.line, Math.max(first.col + 2, (lines[first.line] ?? '').length), '5.0.2', 'warning',
                    `Fill in a value for the fields: ${empty.join(', ')}.`);
            }
        }

        // 5.0.4: trailing comments, multi-line // comments, indentation
        for (const c of cmts) {
            if (/NOLINT/.test(c.text)) continue;
            if (c.trailing) {
                addAt(c.line, c.col, c.endLine, c.endCol, '5.0.4', 'warning', `A comment should appear before the code it describes (on its own line above it), not at the end of the line.`);
            }
        }
        let g = 0;
        const own = cmts.filter(c => !c.block && !c.trailing && !/NOLINT/.test(c.text));
        while (g < own.length) {
            let e = g;
            while (e + 1 < own.length && own[e + 1].line === own[e].line + 1 && own[e + 1].col === own[e].col) e++;
            if (e > g) {
                addAt(own[g].line, own[g].col, own[e].line, own[e].endCol, '5.0.4', 'warning',
                    `A comment that spans more than one line should be a block comment /* ... */, not //.`);
            }
            g = e + 1;
        }
        for (const c of cmts) {
            if (c.trailing || /NOLINT/.test(c.text)) continue;
            if ((lines[c.line] ?? '').slice(0, c.col).trim() !== '') continue;
            let nextLine = -1, nextIsClose = false;
            for (const t of toks) {
                if (t.line > c.endLine || (t.line === c.endLine && t.col >= c.endCol)) { nextLine = t.line; nextIsClose = t.t === '}'; break; }
            }
            for (const d of dirs) if (d.line > c.endLine && (nextLine < 0 || d.line < nextLine)) { nextLine = d.line; nextIsClose = false; break; }
            if (nextLine < 0 || nextLine === c.endLine || nextIsClose) continue;
            if (wsOf(c.line) !== wsOf(nextLine)) {
                addAt(c.line, c.col, c.line, Math.max(c.col + 2, c.block ? (lines[c.line] ?? '').length : c.endCol), '5.0.4', 'warning',
                    `Comment indentation should match the code that follows it.`);
            }
        }

        // 5.0.3 functions without any comment (hint only)
        for (const f of defs) {
            if (f.isMain) continue;
            const defLine = toks[f.declIdx].line, openLine = toks[f.openIdx].line;
            const proto = protos.find(x => x.name === f.name);
            const protoLine = proto ? toks[proto.idx].line : -10;
            const has = cmts.some(c => (c.endLine < defLine && defLine - c.endLine <= 2) ||
                (c.line > openLine && c.line <= openLine + 2) ||
                (protoLine - c.endLine === 1));
            if (!has) {
                add(f.nameTok, '5.0.3', 'info', `Consider adding a comment (in English) explaining what ${f.name} does.`);
            }
        }
    }

    // ---- whitespace (6.0.2) and line length (6.0.3)
    {
        for (let ln = 0; ln < lines.length; ln++) {
            const text = lines[ln];
            let w = 0, cut = -1;
            for (let c = 0; c < text.length; c++) {
                w += text[c] === '\t' ? tabW : 1;
                if (w > maxLen && cut < 0) cut = c;
            }
            if (cut >= 0) addAt(ln, cut, ln, text.length, '6.0.3', 'error', `Line is too long (${w} characters, the maximum is ${maxLen}).`);
        }

        const skip = new Set<number>();
        for (const c of cmts) if (c.block) for (let l = c.line + 1; l <= c.endLine; l++) skip.add(l);
        for (const d of dirs) for (let l = d.line + 1; l <= d.endLine; l++) skip.add(l);
        const cont = new Set<number>();
        const seen = new Set<number>();
        let depth = 0;
        for (const t of toks) {
            if (!seen.has(t.line)) { seen.add(t.line); if (depth > 0) cont.add(t.line); }
            if (t.k === 'p') {
                if (t.t === '(' || t.t === '[') depth++;
                else if (t.t === ')' || t.t === ']') depth = Math.max(0, depth - 1);
            }
        }
        const tabLines: number[] = [], spaceLines: number[] = [];
        for (let ln = 0; ln < lines.length; ln++) {
            if (skip.has(ln) || cont.has(ln) || !lines[ln].trim()) continue;
            const ws = wsOf(ln);
            if (!ws) continue;
            const hasTab = ws.includes('\t'), hasSp = ws.includes(' ');
            if (hasTab && hasSp) addAt(ln, 0, ln, ws.length, '6.0.2', 'error', `Do not mix tabs and spaces in the same indentation.`);
            else if (hasTab) tabLines.push(ln);
            else spaceLines.push(ln);
        }
        if (tabLines.length && spaceLines.length) {
            const minority = tabLines.length <= spaceLines.length ? tabLines : spaceLines;
            for (const ln of minority) {
                addAt(ln, 0, ln, wsOf(ln).length, '6.0.2', 'error', `The file mixes tabs and spaces. Use only one of them (a single tab, or 4 spaces).`);
            }
        } else if (!tabLines.length) {
            for (const ln of spaceLines) {
                const n = wsOf(ln).length;
                if (n % 4 !== 0) addAt(ln, 0, ln, n, '6.0.2', 'warning', `Indentation should be one tab or 4 spaces per level.`);
            }
        }
    }

    // ---- suppression comments, disabled rules, ordering
    const ignored = new Set<number>();
    let rangeStart = -1;
    for (const c of cmts) {
        if (/NOLINTNEXTLINE/.test(c.text)) ignored.add(c.endLine + 1);
        else if (/NOLINTBEGIN/.test(c.text)) rangeStart = c.line;
        else if (/NOLINTEND/.test(c.text) && rangeStart >= 0) { for (let l = rangeStart; l <= c.line; l++) ignored.add(l); rangeStart = -1; }
        else if (/NOLINT/.test(c.text)) for (let l = c.line; l <= c.endLine; l++) ignored.add(l);
    }
    const disabled = new Set(opts.disabledRules ?? []);
    const seenKey = new Set<string>();
    return issues
        .filter(x => !ignored.has(x.line) && !disabled.has(x.code))
        .filter(x => { const k = `${x.line}:${x.col}:${x.code}:${x.message}`; if (seenKey.has(k)) return false; seenKey.add(k); return true; })
        .sort((a, b) => a.line - b.line || a.col - b.col);
}
