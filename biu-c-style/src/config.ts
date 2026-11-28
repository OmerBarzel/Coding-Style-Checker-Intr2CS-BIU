/**
 * Things you may want to tune for the course.
 * Nothing in here contains logic, only lists and numbers.
 */

export const DEFAULT_MAX_LINE_LENGTH = 120;   // rule 6.0.3
export const DEFAULT_MAX_NESTING = 3;         // rule 4.0.1
export const DEFAULT_TAB_WIDTH = 4;           // how wide a tab is when measuring line length
export const INDENT_SIZE = 4;                 // rule 6.0.2: one level = one tab or this many spaces

/** Rule 3.0.5: number literals that are never "magic". */
export const ALLOWED_MAGIC_NUMBERS = new Set([0, 1, 2]);

/** Rule 3.0.5: integers in this range are probably ASCII characters, so the message suggests 'a'. */
export const PRINTABLE_ASCII = { min: 32, max: 126 };

/** Rule 2.0.2: one-letter names that are fine for short-lived variables. */
export const ALLOWED_ONE_LETTER_NAMES = new Set(['x', 'y', 'i', 'j', 'k']);

/** Rule 2.0.4: a boolean name must start with one of these question words (followed by a capital letter). */
export const BOOLEAN_NAME = /^(is|has|can|should|will|does|did|are|was|were|needs?|contains|allows?|must|may|starts|ends|equals)([A-Z0-9]|$)/;

/** Rule 2.0.1: common Hebrew words written in English letters (lower case). */
export const HEBREW_TRANSLITERATIONS = new Set([
    'shem', 'prati', 'mishpacha', 'mispar', 'misparim', 'gil', 'schum', 'sakhom', 'sachom', 'rishon', 'sheni', 'shlishi',
    'tov', 'ani', 'ata', 'hakol', 'harbe', 'pachot', 'yoter', 'ktana', 'gadol', 'rashima', 'matrisa', 'matritza',
    'tochnit', 'tokhnit', 'toxnit', 'ozer', 'shura', 'shurot', 'amuda', 'amudot', 'hadpasa', 'memutza', 'memuza', 'sakum',
]);

/** Rule 3.0.2: functions whose size argument must be computed with sizeof. */
export const ALLOCATION_FUNCTIONS = ['malloc', 'calloc', 'realloc'];

// ---- C vocabulary used by the declaration parser

export const BASE_TYPES = new Set([
    'void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', '_Bool', 'bool',
    'size_t', 'ssize_t', 'ptrdiff_t', 'wchar_t', 'FILE', 'time_t', 'clock_t', 'va_list',
    'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t', 'intptr_t', 'uintptr_t',
]);

export const QUALIFIERS = new Set(['const', 'volatile', 'restrict', 'register', 'auto', 'inline', '_Noreturn']);

/** Words that can never be the name of a variable or function. */
export const KEYWORDS = new Set([
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'return', 'break', 'continue', 'goto',
    'sizeof', 'struct', 'union', 'enum', 'typedef', 'static', 'extern',
]);

export const CONTROL_KEYWORDS = ['if', 'for', 'while', 'switch'];
