const test = require('node:test');
const assert = require('node:assert/strict');
const naming = require('../out/naming');

test('camelCase', () => {
    for (const name of ['x', 'firstName', 'player1', 'inputID']) { assert.ok(naming.isCamelCase(name), name); }
    for (const name of ['FirstName', 'first_name', '_x', '1x', '']) { assert.ok(!naming.isCamelCase(name), name); }
});

test('PascalCase', () => {
    for (const name of ['Day', 'FeatureNode']) { assert.ok(naming.isPascalCase(name), name); }
    for (const name of ['day', 'Feature_Node']) { assert.ok(!naming.isPascalCase(name), name); }
});

test('UPPER_CASE', () => {
    for (const name of ['SUNDAY', 'MAX_INPUT', 'PI', 'A1']) { assert.ok(naming.isUpperCase(name), name); }
    for (const name of ['Sunday', 'max_input', 'MAX__INPUT', '_MAX']) { assert.ok(!naming.isUpperCase(name), name); }
});

test('splits names into words', () => {
    assert.deepEqual(naming.splitWords('firstName'), ['first', 'name']);
    assert.deepEqual(naming.splitWords('MAX_VALUE'), ['max', 'value']);
    assert.deepEqual(naming.splitWords('parseHTTPRequest'), ['parse', 'http', 'request']);
});

test('converts between styles', () => {
    assert.equal(naming.toCamelCase('max_value'), 'maxValue');
    assert.equal(naming.toCamelCase('MaxValue'), 'maxValue');
    assert.equal(naming.toPascalCase('feature_node'), 'FeatureNode');
    assert.equal(naming.toUpperCase('maxValue'), 'MAX_VALUE');
});
