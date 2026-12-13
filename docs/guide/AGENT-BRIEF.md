# Brief for an agent writing one reference page

For the session writing the reference (`content/reference/`): the prompt to hand a subagent that writes one
ontology section as a page. Fill in the four `<…>` slots. The controller, not the agent, wires the page into
the ontology, the index, and the nav, and commits it.

```text
You are writing one page of the weasel reference manual: **§<N.M> <Title> (<packages>)**. weasel is a
scene-graph engine in the monorepo at /Users/mike/src/weasel (branch main). Use absolute paths for everything.

## The deliverable

Exactly one new file: /Users/mike/src/weasel/docs/guide/content/reference/<part-dir>/<NN-slug>.md. It starts
with front matter naming the package directories it documents (`---`, `packages: [<dirs under packages/>]`,
`---`), then the title `# <N.M> <Title>`. Write no other file, edit no other file, and do not commit.

## Read these first, in this order

1. /Users/mike/src/weasel/docs/guide/content/reference/index.md: the rules for a reference page ("How a
   section is written"). Follow them exactly.
2. Two finished pages, for form and voice: reference/04-drawing/07-the-view.md and
   reference/02-foundations/04-history.md under /Users/mike/src/weasel/docs/guide/content/.
3. The ontology entry you are writing out: the section `### <N.M> …` in
   /Users/mike/src/weasel/docs/guide/content/ontology.md. It lists what the page must cover, in order.
4. The source: /Users/mike/src/weasel/packages/<pkg>/src/ (start from index.ts and each subpath's entry;
   package.json `exports` says which file each subpath is), plus the package's README.md.

## Rules that matter most

- Written from the source, never from the ontology's one-liners or from memory. Every name, signature,
  default, and rule on the page must be one you read in the package's src (code or its doc comment). Before
  finishing, check every identifier in backticks on your page with rg against the source. A claim you could
  not check is cut. If the source contradicts the ontology entry, do not edit the ontology: list each
  contradiction in your final report.
- Reference form, not teaching. The reader knows TypeScript and computer graphics and wants everything about
  the subject in one place. Families of functions and option lists go in tables, with the signature or shape
  where it helps and the default for every option. Prose is for rules that bite: argument order, units, what
  is mutated and what is returned, what returns null or throws, and invariants. Inside backticks in a
  table cell, write a union's `|` bare, never `\|`: the escape renders as a backslash.
- Opening: what the subject is, the package and import paths (root and each subpath, and which needs which
  optional peer), and where neighboring subjects are. Link a neighbor to its reference page when
  reference/index.md lists one, otherwise to its ontology anchor, e.g.
  [§5.18](../../ontology.md#518-snapping). Anchor = the heading lowercased, punctuation removed, spaces to
  hyphens.
- Say which parts need React: in the opening (the package, and which import paths; a package whose own code uses
  no React but imports `@weasel-js/core`'s root still needs it through core, so say both, as §1.2's map does),
  and on any section that
  is React throughout (hooks, components, a `/react` entry) by ending its heading with ` { .react }`. Single
  names need no mark: the build badges every name whose source file imports React. If the whole page is
  React, add `react: true` to the front matter instead and mark no heading.
- The last section is `## Read from`: the files the page was read from, ending with today's date in
  parentheses. If the package holds more than fits, close with "Not yet covered here, and still to be read
  from the source: …". Aim for 250–400 lines; cover every ontology entry at table depth before covering any
  in full.
- Prose (published under the owner's name): US English; Oxford comma; no em dashes; sentences a person could
  read aloud; say a thing once; no filler counts; no "simply", "just", "powerful", "robust"; no closing
  summary. Define a term on first use or link it. No competitor product names.

## Constraints on how you work

- Read-only work plus writing the one file. Do NOT run tests, typecheck, builds, npm install, npm run
  anything, dev servers, or a browser.
- Shell: plain POSIX commands, no zsh-only syntax such as ${(f)…}. Quote globs for rg (-g '*.ts'); exclude
  tests with -g '!*.test.*'. Keep every command to seconds: rg inside the package, never find over the repo.
- No git stash, no branch switch, no other file touched.

## Final report

The file's line count; each ontology contradiction (name in the ontology → what the source has); anything in
the ontology entry you could not find in the source; and what you listed under "Not yet covered".
```
