/**
 * Every rule the checker can report: its section number in the coding style document,
 * its color (severity) and the message shown on hover.
 *
 * To change a message or to make a rule stricter or softer, this is the only file you need to edit.
 */
import { PRINTABLE_ASCII } from './config';
import { capitalize, toCamelCase, toPascalCase, toUpperCase } from './naming';
import { Severity } from './types';

export interface Rule<Args extends unknown[] = []> {
    code: string;
    severity: Severity;
    message: (...args: Args) => string;
}

function rule<Args extends unknown[]>(code: string, severity: Severity, message: (...args: Args) => string): Rule<Args> {
    return { code, severity, message };
}

const BOOLEAN_HINT = 'should start with a question word (is / has / can / should)';

export const RULES = {
    // ---- 2. Names
    hebrewTransliteration: rule('2.0.1', 'info', (name: string) =>
        `"${name}" looks like a Hebrew word written in English letters. Use English names.`),
    variableCase: rule('2.0.2', 'error', (name: string) =>
        `Variable names must be camelCase, e.g. ${toCamelCase(name)}.`),
    oneLetterName: rule('2.0.2', 'info', () =>
        'Single-letter names (x, y, i, j, k) are only for short-lived loop variables. Otherwise use a meaningful name.'),
    functionCase: rule('2.0.3', 'error', (name: string) =>
        `Function names must be camelCase, e.g. ${toCamelCase(name)}.`),
    booleanVariableName: rule('2.0.4', 'warning', (name: string) =>
        `Boolean variables ${BOOLEAN_HINT}, e.g. is${capitalize(name)}.`),
    booleanFunctionName: rule('2.0.4', 'warning', (name: string) =>
        `Boolean functions ${BOOLEAN_HINT}, e.g. is${capitalize(name)}.`),
    intBooleanFunction: rule('2.0.4', 'warning', (name: string) =>
        `This function only returns 0 / 1 (true / false), so it looks boolean. Boolean functions ${BOOLEAN_HINT}, ` +
        `e.g. is${capitalize(name)}. Ignore this if it returns a status code.`),
    intBooleanVariable: rule('2.0.4', 'warning', (name: string) =>
        `"${name}" only ever holds 0 / 1 (true / false), so it looks like a boolean. Boolean variables ${BOOLEAN_HINT}, ` +
        `e.g. is${capitalize(name)}.`),
    defineCase: rule('2.0.5', 'error', (name: string) =>
        `#define constants must be UPPER_CASE, e.g. ${toUpperCase(name)}.`),
    enumTypeCase: rule('2.0.6', 'error', (name: string) =>
        `Enum type names must be PascalCase, e.g. ${toPascalCase(name)}.`),
    enumValueCase: rule('2.0.6', 'error', (name: string) =>
        `Enum values must be UPPER_CASE, e.g. ${toUpperCase(name)}.`),
    structTypeCase: rule('2.0.7', 'error', (name: string) =>
        `Struct type names must be PascalCase, e.g. ${toPascalCase(name)}.`),

    // ---- 3. Variables, operators and expressions
    globalVariable: rule('3.0.1', 'error', () =>
        'Global variables are not allowed (unless defined in a file the TA provided).'),
    staticVariable: rule('3.0.1', 'error', () =>
        'Static variables are not allowed (unless defined in a file the TA provided).'),
    allocationSize: rule('3.0.2', 'warning', () =>
        'Compute type sizes with sizeof (e.g. n * sizeof(int)) instead of writing a number.'),
    zeroInsteadOfNull: rule('3.0.4', 'error', () =>
        'Compare and assign pointers with NULL, not 0.'),
    magicNumber: rule('3.0.5', 'warning', (text: string, value: number) => {
        const looksLikeCharacter = Number.isInteger(value) && value >= PRINTABLE_ASCII.min && value <= PRINTABLE_ASCII.max;
        return `Magic number (${text}). Define it as a constant (#define) or a variable with a meaningful name.` +
            (looksLikeCharacter ? " If this is a character, write it with quotes, e.g. 'a'." : '');
    }),
    arraySize: rule('3.0.6', 'error', () =>
        'Array size must be a constant defined with #define, e.g. int arr[SIZE].'),

    // ---- 4. Statements and flow
    deepNesting: rule('4.0.1', 'warning', (depth: number) =>
        `Deeply nested code (${depth} levels). Simplify the conditions to stay close to the left edge, e.g. with an early return.`),
    missingDefault: rule('4.0.2', 'error', () =>
        'Every switch must have a default case (it may be empty).'),
    arraySizeMacroInHelper: rule('4.0.3', 'warning', (macro: string) =>
        `Outside main, do not use ${macro} (the array size from #define). Pass the size as a parameter and use it.`),
    missingPrototype: rule('4.0.5', 'error', (name: string) =>
        `Missing function prototype for ${name} at the top of the file.`),
    prototypeNotAtTop: rule('4.0.5', 'error', () =>
        'Function prototypes must be at the top of the file, above all implementations.'),

    // ---- 5. Comments
    commentNotEnglish: rule('5.0.1', 'error', () =>
        'Comments must be written in English only.'),
    missingOpeningComment: rule('5.0.2', 'error', () =>
        'Missing opening comment at the top of the file with Name, ID and Assignment.'),
    openingCommentFormat: rule('5.0.2', 'warning', () =>
        'The opening comment should use the /***** format (see section 5.0.2).'),
    openingCommentMissingFields: rule('5.0.2', 'warning', (fields: string[]) =>
        `The opening comment is missing the fields: ${fields.join(', ')}.`),
    openingCommentEmptyFields: rule('5.0.2', 'warning', (fields: string[]) =>
        `Fill in a value for the fields: ${fields.join(', ')}.`),
    functionWithoutComment: rule('5.0.3', 'info', (name: string) =>
        `Consider adding a comment (in English) explaining what ${name} does.`),
    trailingComment: rule('5.0.4', 'warning', () =>
        'A comment should appear before the code it describes (on its own line above it), not at the end of the line.'),
    multiLineLineComment: rule('5.0.4', 'warning', () =>
        'A comment that spans more than one line should be a block comment /* ... */, not //.'),
    commentIndentation: rule('5.0.4', 'warning', () =>
        'Comment indentation should match the code that follows it.'),

    // ---- 6. Readability
    multipleStatementsPerLine: rule('6.0.1', 'error', () =>
        'Write only one statement per line.'),
    mixedIndentationInLine: rule('6.0.2', 'error', () =>
        'Do not mix tabs and spaces in the same indentation.'),
    mixedIndentationInFile: rule('6.0.2', 'error', () =>
        'The file mixes tabs and spaces. Use only one of them (a single tab, or 4 spaces).'),
    badSpaceIndentation: rule('6.0.2', 'warning', () =>
        'Indentation should be one tab or 4 spaces per level.'),
    lineTooLong: rule('6.0.3', 'error', (length: number, max: number) =>
        `Line is too long (${length} characters, the maximum is ${max}).`),
    inconsistentBraceStyle: rule('6.0.4', 'warning', (firstOnOwnLine: boolean) =>
        'Brace style must be consistent in the whole file. So far: ' +
        `${firstOnOwnLine ? 'braces on their own line' : 'braces on the same line'}.`),
};
