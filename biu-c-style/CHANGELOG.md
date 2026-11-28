# Changelog

## 1.0.1
- Rule 2.0.4 now also works for `int` booleans: `int` variables that are only ever set to 0 or 1 (or to a comparison),
  and `int` functions that only return 0, 1 or a comparison, are reported when their name does not start with a question word.
  Previously only the `bool` type was checked.
- Rule 4.0.3 now also reports a `#define` array size used in the body of a function that received the array as a
  parameter (for example `int matrix[][SIZE]`), as section 4.0.4 of the coding style asks.
- Hover messages are in English only.
- Added an icon.
- The code was reorganised into small modules with a full test suite.

## 1.0.0
- First release.
