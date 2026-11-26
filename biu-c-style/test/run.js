// Fixture format: a line ending with  //>> 2.0.2 3.0.5   declares which rule codes must be reported on that line.
// The marker is stripped before the checker runs, so fixtures are plain C. No marker = no issue expected.
const fs = require('fs');
const path = require('path');
const { checkC } = require('../out/checker');

let failed = 0;
const dir = path.join(__dirname, 'fixtures');
for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.c')).sort()) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
    const expected = new Set();
    const src = raw.map((l, i) => {
        const m = /\s*\/\/>>\s*(.*)$/.exec(l);
        if (!m) return l;
        for (const code of m[1].trim().split(/\s+/).filter(Boolean)) expected.add(`${i + 1}:${code}`);
        return l.slice(0, m.index);
    }).join('\n');
    const got = new Map();
    for (const x of checkC(src)) got.set(`${x.line + 1}:${x.code}`, x.message);
    const missing = [...expected].filter(k => !got.has(k));
    const extra = [...got.keys()].filter(k => !expected.has(k));
    if (missing.length || extra.length) {
        failed++;
        console.log(`FAIL ${file}`);
        for (const k of missing) console.log(`   missing  ${k}`);
        for (const k of extra) console.log(`   unexpected ${k}  ${got.get(k)}`);
    } else {
        console.log(`ok   ${file} (${expected.size} expected issues)`);
    }
}
process.exit(failed ? 1 : 0);
