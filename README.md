# C Style Checker for Intro to CS

Coding style is one of the easiest places to lose points in the intro to CS course, and one of the most annoying, because the rules are easy to forget while you are busy making your program work.

I wrote this extension so that VS Code tells you about style problems **while you type**, the same way it underlines a typo. Hover over any underlined code and you will see what the problem is, how to fix it, and which section of the course's coding style document it comes from.

It follows the coding style document of the **intro to CS course (C)**. It is not meant for other courses, which may have a different style.

## Installation

You only need VS Code. No compiler or extra setup is required, and it works the same on Windows, macOS and Linux.

1. Download the latest `.vsix` file from this GitHub repository.
2. In VS Code, open the Extensions view (`Ctrl+Shift+X`, or `Cmd+Shift+X` on a Mac).
3. Click the `...` menu at the top of the Extensions panel and choose **Install from VSIX...**
4. Select the file you downloaded and reload VS Code if it asks.

If you prefer the terminal: `code --install-extension biu-c-style-checker-1.0.1.vsix`

## How to use it

Open any `.c` file. That is all.

Style problems are underlined, and the same list appears in the **Problems** panel (`Ctrl+Shift+M`). Hover over an underline to read the explanation. The text in brackets, such as `C Style(2.0.2)`, is the section number in the course's coding style document.

| Color | Meaning |
|---|---|
| Red | A clear violation of the coding style |
| Yellow | Probably a violation. The checker is guessing here, so look at it and decide |
| Blue | A suggestion only |

Before you submit, aim for no red underlines, and make sure you can explain every yellow one that is left.

### Code that was given to you

If a file contains any exception such as code provided by the course staff that breaks the style (for example a global variable that the exercise gives you), add `// NOLINT` to that line and the checker will skip it:

```c
int givenGlobal = 0; // NOLINT

// NOLINTNEXTLINE
int anotherGivenGlobal = 5;
```

To skip several lines, put `// NOLINTBEGIN` before them and `// NOLINTEND` after them.

```c
// NOLINTBEGIN
int givenGlobal = 0;
int anotherGivenGlobal = 5;
// NOLINTEND
```

## What it checks

| Section | Rule | How well it is covered |
|---|---|---|
| 1.1 | Compile without errors or warnings | Not checked. Use the compile command from the exercise |
| 2.0.1 | No Hebrew words written in English letters | Partial: a list of common words |
| 2.0.2 | Variables in `camelCase`; one-letter names only for short loops | Full (short names are a suggestion) |
| 2.0.3 | Functions in `camelCase` | Full |
| 2.0.4 | Boolean variables and functions start with `is`, `has`, `can`, `should`... | Partial: works on `bool` types, and also guesses for `int` variables that are only ever set to 0 or 1 and `int` functions that only return 0, 1 or a comparison. A function that returns a status code may be flagged by mistake |
| 2.0.5 | `#define` constants in `UPPER_CASE` | Full (constants, not macros with parameters) |
| 2.0.6, 2.0.7 | Naming of `enum` and `struct` types, values and members | Full |
| 3.0.1 | No global or static variables | Full |
| 3.0.2 | Use `sizeof` instead of writing sizes by hand | Partial: `malloc`, `calloc`, `realloc` |
| 3.0.3 | Explicit casting | Not checked |
| 3.0.4 | Compare pointers with `NULL`, not `0` | Partial: pointers declared in the same file |
| 3.0.5 | No magic numbers | Partial: `0`, `1`, `2`, `case` labels, and a variable's initial value are allowed |
| 3.0.6 | Array sizes only from `#define` | Full |
| 4.0.1 | Avoid deeply nested code | Partial: more than 3 nested blocks |
| 4.0.2 | `default` in every `switch` | Full |
| 4.0.3 | Pass array sizes to functions other than `main` | Partial |
| 4.0.4 | Array dimensions in function signatures | Not checked (the compiler enforces it) |
| 4.0.5 | Function prototypes at the top of the file | Full (`.c` files) |
| 5.0.1 | Comments in English | Full |
| 5.0.2 | Opening comment with Name, ID and Assignment | Full, including empty fields |
| 5.0.3 | Enough explanatory comments | A hint when a function has no comment |
| 5.0.4 | Comment before the code, indented like it, block comment for long ones | Full |
| 6.0.1 | One statement per line | Full |
| 6.0.2 | One tab or 4 spaces, never mixed | Full |
| 6.0.3 | Lines up to 120 characters | Full |
| 6.0.4 | Consistent brace style | Full (the first brace in the file sets the style) |

"Partial" means the checker looks at your file only, without full knowledge of your program, so it can miss a problem or occasionally flag something that is fine. The course's coding style document is always the final word.

## Settings

Open Settings and search for `cStyle`.

| Setting | Default | Description |
|---|---|---|
| `cStyle.enable` | `true` | Turn the checker on or off |
| `cStyle.checkOnType` | `true` | Check while typing (otherwise only when opening and saving) |
| `cStyle.maxLineLength` | `120` | Maximum line length |
| `cStyle.maxNesting` | `3` | Maximum depth of nested `if` / `for` / `while` / `switch` |
| `cStyle.disabledRules` | `[]` | Rules to turn off, for example `["3.0.5", "5.0.3"]` |

## Troubleshooting

- **I do not see any underlines.** Make sure the file ends with `.c` and that the language shown in the bottom right corner of VS Code is **C**, not C++.
- **Something is flagged but I think it is fine.** This can happen with yellow underlines. Check the coding style document, and if you are sure, silence the line with `// NOLINT`. If you think it is a bug, please open an issue with the code attached or just simply let me know.
- **The underlines are not updating.** Press `Ctrl+Shift+P`, then run **Developer: Reload Window**.

## Disclaimer

This is a student project and is not an official tool of the course. It does not replace the staff's review and does not guarantee a grade.

## License

MIT
