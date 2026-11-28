import { RULES } from '../catalog';
import { ALLOWED_ONE_LETTER_NAMES, BOOLEAN_NAME, HEBREW_TRANSLITERATIONS } from '../config';
import { AnalysisContext } from '../context';
import { isCamelCase, splitWords } from '../naming';
import { Token } from '../types';

/** Rule 2.0.1: a name made of Hebrew words in English letters (shemPrati, mispar...). */
export function checkHebrewTransliteration(ctx: AnalysisContext, name: Token): void {
    if (splitWords(name.text).some(word => HEBREW_TRANSLITERATIONS.has(word))) {
        ctx.reporter.atToken(name, RULES.hebrewTransliteration, name.text);
    }
}

/** Rules 2.0.2 and 2.0.4 for a variable, parameter or struct member. */
export function checkVariableName(ctx: AnalysisContext, name: Token, isBoolean: boolean): void {
    if (!isCamelCase(name.text)) {
        ctx.reporter.atToken(name, RULES.variableCase, name.text);
    } else if (name.text.length === 1 && !ALLOWED_ONE_LETTER_NAMES.has(name.text)) {
        ctx.reporter.atToken(name, RULES.oneLetterName);
    } else if (isBoolean && !BOOLEAN_NAME.test(name.text)) {
        ctx.reporter.atToken(name, RULES.booleanVariableName, name.text);
    }
    checkHebrewTransliteration(ctx, name);
}

/** Rules 2.0.3 and 2.0.4 for a function (`main` is never passed here). */
export function checkFunctionName(ctx: AnalysisContext, name: Token, returnsBoolean: boolean): void {
    if (!isCamelCase(name.text)) {
        ctx.reporter.atToken(name, RULES.functionCase, name.text);
    } else if (returnsBoolean && !BOOLEAN_NAME.test(name.text)) {
        ctx.reporter.atToken(name, RULES.booleanFunctionName, name.text);
    }
    checkHebrewTransliteration(ctx, name);
}
