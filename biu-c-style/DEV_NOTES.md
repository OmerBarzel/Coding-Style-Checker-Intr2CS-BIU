# Notes for the maintainer (not shown in the extension)

## Things that still need your decision
- **Scope.** Right now the checker runs on every `.c` file in VS Code. The coding style is only for intro2cs, so consider
  defaulting `cStyle.enable` to `false` and enabling it per course folder with `.vscode/settings.json`
  (`{ "cStyle.enable": true }`), plus a status bar indicator. Not implemented yet.
- **gcc.** Since everyone has gcc, rule 1.1 could be covered by running `gcc -fsyntax-only <course flags>` on save and
  showing the warnings as underlines. Needs the exact compile command of the course.
- **Where I am stricter than the PDF.** All adjustable at the top of `src/checker.ts`:
  - `ALLOWED_NUMBERS` = {0, 1, 2}. The PDF's own examples use 3, 4 and 100.
  - One-letter names other than x, y, i, j, k get a blue hint. The PDF's `add(int a, int b)` uses a and b.
  - Nesting deeper than 3 blocks is a yellow warning (`cStyle.maxNesting`).
- **Hebrew README.** The README is in English so that it renders cleanly. A Hebrew copy is easy to add if you want it.
- **Publisher name.** `package.json` has `"publisher": "local"`. Replace it with your own name before publishing.

## Known limits
- The checker works on tokens, not a full syntax tree, so the partial rules are heuristics.
- It was tested from Node on the fixtures in `test/fixtures`, but it still needs a run on real student code from a previous
  assignment to find false positives.

## Commands
```bash
npm install
npm test          # compile + run the fixtures in test/fixtures
npm run package   # build the .vsix
```

Fixture format: a line ending in `//>> 2.0.2 3.0.5` declares which rule codes must be reported on that line. The marker is
stripped before checking. A line with no marker must be clean.

## Publishing on GitHub
1. Create a repository and push the contents of this folder.
2. Create a Release and attach the `.vsix` file.
3. Optional: add the repository URL to `package.json` (`"repository"`), so links in the README resolve on the marketplace page.
