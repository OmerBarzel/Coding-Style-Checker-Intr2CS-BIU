# Notes for the maintainer (not shown in the extension)

## Code map

Start at `src/checker.ts`. It is about 50 lines and lists every step in order.

```
src/
  extension.ts          VS Code glue only: runs the checker and turns issues into underlines
  checker.ts            entry point: lex -> parse -> run rules -> apply NOLINT
  catalog.ts            EVERY rule: section number, color and message text   <- edit messages here
  config.ts             lists and numbers you may want to tune               <- allowed numbers, boolean prefixes...
  types.ts              shared data types (Token, Comment, Issue, FunctionInfo...)
  lexer.ts              source text -> tokens, comments, #directives
  tokenUtils.ts         small helpers: isPunct, isIdentifier, findMatchingClose...
  naming.ts             camelCase / PascalCase / UPPER_CASE checks and converters
  context.ts            AnalysisContext: tokens + settings + reporter + facts, passed to every rule
  facts.ts              what the parser learned (functions, prototypes, pointers, braces...)
  reporter.ts           collects issues from rules
  suppressions.ts       NOLINT comments, disabledRules, sorting
  parser/               understands declarations and { } scopes
    scopeWalker.ts        walks the file, tracks scopes. Rules 4.0.1, 4.0.2
    declarationParser.ts  applies rules to declarations: naming, globals, array sizes, enum/struct...
    specifiers.ts         reads "static const unsigned int", "struct Node"...
    declarators.ts        reads the names: "*next", "values[SIZE] = {...}", "add(int a)"...
    parameters.ts         function parameters
    nameChecks.ts         rules 2.0.1 - 2.0.4 for names
    arrayDimensions.ts    rule 3.0.6
  rules/                one small file per remaining rule, each a function  checkX(ctx)
```

The checker works on tokens, not a full syntax tree, so the "partial" rules are heuristics.

## How to change things

| I want to... | Edit |
|---|---|
| change a message, color, or section number | `src/catalog.ts` |
| allow more numbers (3.0.5), more one-letter names, other boolean prefixes, more Hebrew words | `src/config.ts` |
| change what a rule detects | the matching file in `src/rules/`, or `src/parser/` for naming, globals, arrays, enum/struct |
| add a new rule | add an entry to `src/catalog.ts`, write `src/rules/myRule.ts` exporting `checkMyRule(ctx)`, call it from `src/checker.ts`, add a test (below) |

## Tests

```bash
npm install
npm test          # compiles, then runs everything in /test with Node's built-in test runner
npm run package   # builds the .vsix
```

- `test/fixtures/violations/*.c`: one file per topic. A line ending with `//>> 2.0.2 3.0.5` says which rule codes must be
  reported on that line. The marker is removed before checking. A line without a marker must report nothing.
- `test/fixtures/clean/*.c`: realistic programs that must report nothing. If you see a false positive in a student's
  code, paste a cut-down version here (without markers) and fix the rule until the test passes.
- `test/*.test.js`: unit tests for the lexer, naming helpers, settings and NOLINT.

Adding a test for a rule is usually just adding a line to a fixture with the right marker.

## Things that still need your decision
- **Scope.** The checker currently runs on every `.c` file in VS Code. The coding style is only for intro2cs, so consider
  defaulting `cStyle.enable` to `false` and enabling it per course folder with `.vscode/settings.json`
  (`{ "cStyle.enable": true }`), plus a status bar indicator. Not implemented yet.
- **gcc.** Since everyone has gcc, rule 1.1 could be covered by running `gcc -fsyntax-only <course flags>` on save and
  showing the warnings as underlines. Needs the exact compile command of the course.
- **Where the checker is stricter than the PDF.** All adjustable in `src/config.ts`:
  - `ALLOWED_MAGIC_NUMBERS` is {0, 1, 2}. The PDF's own examples use 3, 4 and 100.
  - One-letter names other than x, y, i, j, k get a blue hint. The PDF's `add(int a, int b)` uses a and b.
  - Nesting deeper than 3 blocks is a yellow warning (`cStyle.maxNesting`).
- **Publisher name.** `package.json` has `"publisher": "local"`. Replace it with your own name before publishing.

## Publishing on GitHub
1. Create a repository and push the contents of this folder.
2. Create a Release and attach the `.vsix` file.
3. Optional: add the repository URL to `package.json` (`"repository"`).
