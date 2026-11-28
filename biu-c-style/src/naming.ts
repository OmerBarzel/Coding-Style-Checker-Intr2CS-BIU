/** Name styles from the coding style document (section 1.2) and helpers to convert between them. */

const CAMEL_CASE = /^[a-z][a-zA-Z0-9]*$/;
const PASCAL_CASE = /^[A-Z][a-zA-Z0-9]*$/;
const UPPER_CASE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;
const MACRO_NAME = /^[A-Z][A-Z0-9_]*$/;

export const isCamelCase = (name: string): boolean => CAMEL_CASE.test(name);
export const isPascalCase = (name: string): boolean => PASCAL_CASE.test(name);
export const isUpperCase = (name: string): boolean => UPPER_CASE.test(name);
/** A name that looks like a #define constant (used for array sizes). */
export const isMacroName = (name: string): boolean => MACRO_NAME.test(name);

/** "firstName" -> ["first", "name"],  "MAX_VALUE" -> ["max", "value"] */
export function splitWords(name: string): string[] {
    return name
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .split(/_+/)
        .filter(Boolean)
        .map(word => word.toLowerCase());
}

export const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

export function toCamelCase(name: string): string {
    const words = splitWords(name);
    return words.length ? words[0] + words.slice(1).map(capitalize).join('') : name;
}

export function toPascalCase(name: string): string {
    const words = splitWords(name);
    return words.length ? words.map(capitalize).join('') : name;
}

export function toUpperCase(name: string): string {
    const words = splitWords(name);
    return words.length ? words.join('_').toUpperCase() : name;
}
