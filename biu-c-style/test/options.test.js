// Settings and suppression comments.
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkC } = require('../out/checker');

const HEADER = '/*****\n * Name: T\n * ID: 1\n * Assignment: a\n *****/\n';
const codes = (body, options) => checkC(HEADER + body, options).map(i => i.code);

test('a global variable is reported', () => {
    assert.deepEqual(codes('int counter = 0;\n'), ['3.0.1']);
});

test('// NOLINT silences its own line', () => {
    assert.deepEqual(codes('int counter = 0; // NOLINT\n'), []);
});

test('// NOLINTNEXTLINE silences the next line', () => {
    assert.deepEqual(codes('// NOLINTNEXTLINE\nint counter = 0;\n'), []);
});

test('NOLINTBEGIN / NOLINTEND silence a range', () => {
    assert.deepEqual(codes('// NOLINTBEGIN\nint first = 0;\nint second = 0;\n// NOLINTEND\nint third = 0;\n'), ['3.0.1']);
});

test('disabledRules turns a rule off', () => {
    assert.deepEqual(codes('int counter = 0;\n', { disabledRules: ['3.0.1'] }), []);
});

test('maxLineLength is configurable', () => {
    assert.ok(!codes('/* Short */\nint main(void)\n{\n    return 0;\n}\n').includes('6.0.3'));
    assert.ok(codes('/* A comment that is longer than twenty characters */\nint main(void)\n{\n    return 0;\n}\n',
        { maxLineLength: 20 }).includes('6.0.3'));
});

test('maxNesting is configurable', () => {
    const nested = 'int main(void)\n{\n    for (;;)\n    {\n        for (;;)\n        {\n        }\n    }\n    return 0;\n}\n';
    assert.ok(!codes(nested).includes('4.0.1'));
    assert.ok(codes(nested, { maxNesting: 1 }).includes('4.0.1'));
});

test('header files do not need prototypes at the top', () => {
    const source = 'int helper(int value)\n{\n    return value;\n}\n';
    assert.ok(codes(source).includes('4.0.5'));
    assert.ok(!codes(source, { isHeader: true }).includes('4.0.5'));
});

test('empty and garbage input never throws', () => {
    for (const source of ['', '{', '}}}', 'int', 'int x =', 'struct {', 'enum A { B = ', 'for (', 'int f(', '"x', '/* x']) {
        assert.doesNotThrow(() => checkC(source), JSON.stringify(source));
    }
});
