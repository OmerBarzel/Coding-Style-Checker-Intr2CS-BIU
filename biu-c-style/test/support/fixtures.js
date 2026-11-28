/*
 * Helpers for the fixture tests.
 *
 * Fixture files are plain C. A line that ends with   //>> 2.0.2 3.0.5   says which rule codes the
 * checker must report on that line. The marker is removed before the checker runs, so it does not
 * change the code. A line without a marker must have no issues at all.
 */
const fs = require('fs');
const path = require('path');
const { checkC } = require('../../out/checker');

const MARKER = /\s*\/\/>>\s*(.*)$/;

/** All .c files in a directory, sorted by name. */
function listFixtures(directory) {
    return fs.readdirSync(directory).filter(name => name.endsWith('.c')).sort()
        .map(name => path.join(directory, name));
}

/** Splits a fixture into the code to check and the set of expected "line:code" strings (1-based lines). */
function parseFixture(text) {
    const expected = new Set();
    const source = text.split('\n').map((line, index) => {
        const match = MARKER.exec(line);
        if (!match) { return line; }
        for (const code of match[1].trim().split(/\s+/).filter(Boolean)) { expected.add(`${index + 1}:${code}`); }
        return line.slice(0, match.index);
    }).join('\n');
    return { source, expected };
}

/** Runs the checker and returns a Map of "line:code" -> message (1-based lines). */
function actualIssues(source, options) {
    const found = new Map();
    for (const issue of checkC(source, options)) { found.set(`${issue.line + 1}:${issue.code}`, issue.message); }
    return found;
}

/** Returns a readable description of the differences, or '' when the fixture passes. */
function compareFixture(file, options) {
    const { source, expected } = parseFixture(fs.readFileSync(file, 'utf8'));
    const actual = actualIssues(source, options);
    const lines = [];
    for (const key of expected) { if (!actual.has(key)) { lines.push(`  expected but not reported: ${key}`); } }
    for (const [key, message] of actual) { if (!expected.has(key)) { lines.push(`  reported but not expected: ${key}  ${message}`); } }
    return lines.join('\n');
}

module.exports = { listFixtures, parseFixture, actualIssues, compareFixture };
