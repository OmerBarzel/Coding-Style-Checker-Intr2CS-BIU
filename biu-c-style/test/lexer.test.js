const test = require('node:test');
const assert = require('node:assert/strict');
const { lex } = require('../out/lexer');

const texts = source => lex(source).tokens.map(t => t.text);
const kinds = source => lex(source).tokens.map(t => t.kind);

test('splits code into identifiers, numbers and punctuation', () => {
    assert.deepEqual(texts('int x = 5;'), ['int', 'x', '=', '5', ';']);
    assert.deepEqual(kinds('int x = 5;'), ['identifier', 'identifier', 'punct', 'number', 'punct']);
});

test('keeps multi-character operators together', () => {
    assert.deepEqual(texts('a->b <<= c != d ++'), ['a', '->', 'b', '<<=', 'c', '!=', 'd', '++']);
});

test('reads number literals of different shapes as one token', () => {
    assert.deepEqual(texts('0x1F 3.14f 1e-3 100UL .5'), ['0x1F', '3.14f', '1e-3', '100UL', '.5']);
});

test('strings and characters are single tokens, even with escapes', () => {
    assert.deepEqual(texts('"a \\" b" \'\\n\''), ['"a \\" b"', "'\\n'"]);
    assert.deepEqual(kinds('"s" \'c\''), ['string', 'char']);
});

test('records token positions (0-based)', () => {
    const [first, second] = lex('  int\n    x').tokens;
    assert.deepEqual([first.line, first.col, first.endCol], [0, 2, 5]);
    assert.deepEqual([second.line, second.col], [1, 4]);
});

test('comments are not tokens, and trailing comments are detected', () => {
    const { tokens, comments } = lex('// own line\nint x; // trailing\n/* block\n   comment */');
    assert.deepEqual(tokens.map(t => t.text), ['int', 'x', ';']);
    assert.deepEqual(comments.map(c => c.isTrailing), [false, true, false]);
    assert.deepEqual(comments.map(c => c.isBlock), [false, false, true]);
    assert.equal(comments[2].endLine, 3);
});

test('preprocessor lines are directives, including continued lines', () => {
    const { tokens, directives } = lex('#define A 1\n#define B \\\n   2\nint x;');
    assert.deepEqual(directives.map(d => d.text), ['#define A 1', '#define B     2']);
    assert.equal(directives[1].endLine, 2);
    assert.deepEqual(tokens.map(t => t.text), ['int', 'x', ';']);
});

test('a # that is not at the start of a line is not a directive', () => {
    assert.equal(lex('int x; # y').directives.length, 0);
});

test('never throws on unfinished input', () => {
    for (const source of ['"open', '/* open', "'", '#define', '0x', '\\']) {
        assert.doesNotThrow(() => lex(source), JSON.stringify(source));
    }
});
