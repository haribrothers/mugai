/** What a piece of code is, for its colour. */
export type CodeMark = "word" | "string" | "number" | "name" | "comment";
export interface CodePiece {
  text: string;
  mark?: CodeMark;
}

/** The languages that code can be marked as, by the names people know them by. */
export const codeLanguages = [
  "bash",
  "c",
  "cpp",
  "csharp",
  "css",
  "diff",
  "go",
  "graphql",
  "ini",
  "java",
  "javascript",
  "json",
  "kotlin",
  "less",
  "lua",
  "makefile",
  "markdown",
  "objectivec",
  "perl",
  "php",
  "plaintext",
  "python",
  "r",
  "ruby",
  "rust",
  "scss",
  "shell",
  "sql",
  "swift",
  "typescript",
  "vbnet",
  "wasm",
  "xml",
  "yaml",
];
const words = new Set(
  "abstract as async await break case catch class const continue crate def default defer del delete do elif else enum except export extends extern false finally fn for foreach from func function go if impl implements import in instanceof interface is let match mod module mut namespace new nil none not null or override package pass private protected pub public raise readonly return self static struct super switch then this throw trait true try type typeof undefined union unsafe until use using var void where while with yield".split(
    " ",
  ),
);
const queries = new Set(
  "and as asc begin between by case create delete desc distinct drop else end exists from group having in index insert into is join left like limit not null offset on or order right select set table then union update values view when where with".split(
    " ",
  ),
);
const plain = new Set(["", "plaintext", "markdown", "diff"]);
/** Languages in which # starts a comment, and the ones in which -- does. */
const hash = new Set(["bash", "shell", "python", "ruby", "yaml", "ini", "makefile", "perl", "r", "graphql"]);
const dashes = new Set(["sql", "lua"]);
const parts =
  /(\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|#[^\n]*|--[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d[\w.]*\b)|([A-Za-z_$][\w$]*)/g;

/** Cuts code into pieces that each have one colour. It knows words, strings, numbers, comments and names that are called, which is enough to read by. */
export function highlight(code: string, language: string): CodePiece[] {
  if (plain.has(language)) return [{ text: code }];
  const pieces: CodePiece[] = [];
  let at = 0;
  const add = (text: string, mark?: CodeMark) => {
    if (text) pieces.push(mark ? { text, mark } : { text });
  };
  for (const found of code.matchAll(parts)) {
    const [text, comment, string, number, word] = found;
    const start = found.index;
    if (start < at) continue;
    let mark: CodeMark | undefined;
    if (comment) {
      const sign = comment.startsWith("#") ? hash : comment.startsWith("--") ? dashes : null;
      if (sign && !sign.has(language)) continue;
      mark = "comment";
    } else if (string) mark = "string";
    else if (number) mark = "number";
    else if (word) {
      if (language === "sql" ? queries.has(word.toLowerCase()) : words.has(word)) mark = "word";
      else if (/^\s*\(/.test(code.slice(start + word.length))) mark = "name";
    }
    if (!mark) continue;
    add(code.slice(at, start));
    add(text, mark);
    at = start + text.length;
  }
  add(code.slice(at));
  return pieces;
}
