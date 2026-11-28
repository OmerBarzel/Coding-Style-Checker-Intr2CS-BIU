// Runs every file in test/fixtures. See test/support/fixtures.js for the file format.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { listFixtures, compareFixture } = require('./support/fixtures');

const root = path.join(__dirname, 'fixtures');

test.describe('clean programs report nothing', () => {
    for (const file of listFixtures(path.join(root, 'clean'))) {
        test(path.basename(file), () => {
            const differences = compareFixture(file);
            assert.equal(differences, '', `\n${differences}`);
        });
    }
});

test.describe('violations are reported on the marked lines, and only there', () => {
    for (const file of listFixtures(path.join(root, 'violations'))) {
        test(path.basename(file), () => {
            const differences = compareFixture(file);
            assert.equal(differences, '', `\n${differences}`);
        });
    }
});
