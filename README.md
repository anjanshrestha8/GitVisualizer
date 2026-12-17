# Git Visualizer

An interactive, serverless Git visualizer that runs entirely in the browser. Type Git commands in an
integrated terminal and watch the commit graph, branches and HEAD update in real time.

All Git operations are executed by [`isomorphic-git`](https://isomorphic-git.org/) on top of a
persistent IndexedDB filesystem ([Lightning FS](https://github.com/isomorphic-git/lightning-fs)).
There is no backend, no Express server, no REST API and no database server.

## Features

- Integrated terminal (xterm.js) with a custom Git command interpreter, history and line editing
- Commit graph (React Flow + Dagre) with custom commit nodes showing the short hash, message,
  branch labels and a HEAD indicator, with a distinct color per branch
- Repository persists across page refreshes; one-click reset to a fresh playground
- Git-style errors for invalid or conflicting operations
- Protection for local changes when switching branches

## Supported commands

| Command | Behavior |
| --- | --- |
| `git checkout -b <branch-name>` | Validates the name, creates the branch at HEAD and switches to it |
| `git switch <branch-name>` | Switches to an existing branch; refuses to overwrite local changes |
| `help` | Lists supported commands |
| `clear` (or `Ctrl+L`) | Clears the terminal |

Example session:

```text
git-playground (main) $ git checkout -b feature/auth
Switched to a new branch 'feature/auth'
git-playground (feature/auth) $ git switch main
Switched to branch 'main'
git-playground (main) $ git switch nope
fatal: invalid reference: nope
```

Anything else is rejected with an explanatory message (this is not a full shell).

Terminal keys: `Up`/`Down` history, `Left`/`Right`/`Home`/`End`/`Delete` line editing, `Ctrl+C` cancel line.

## Getting started

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

1. The app creates a `git-playground` repo on `main` with an initial commit.
2. Click the terminal and run `git checkout -b feature/auth`, then `git switch main`.
3. Refresh the page to confirm the repository persists.
4. Use **Reset repository** in the header to start over.

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run unit tests (Vitest, with `fake-indexeddb`) |

## Architecture

```text
Terminal input
  -> terminal/command-parser      parse the line into a command
  -> terminal/command-dispatcher  route it to the Git engine
  -> git-engine                   isomorphic-git + Lightning FS
  -> getRepositoryState()         normalized JSON snapshot
  -> store/repository-store       Zustand
  -> visualization/graph-builder  state -> React Flow nodes/edges
  -> visualization/graph-layout   Dagre positions
  -> components/CommitGraph       React Flow
```

```text
src/
├── components/
│   ├── Header/             app name, repo name, init status, current branch, reset
│   ├── Terminal/           React wrapper around the xterm controller
│   ├── CommitGraph/        React Flow canvas
│   └── CustomCommitNode/   commit node (hash, message, branch labels, HEAD)
├── git-engine/             independent of React and the terminal
│   ├── filesystem.js       Lightning FS singleton and helpers
│   ├── repository.js       init / reset, default branch, initial commit
│   ├── branch.js           validation, create+checkout, switch, change protection
│   ├── history.js          commits reachable from all branches
│   ├── repository-state.js getRepositoryState()
│   └── errors.js           GitError (messages already in Git's format)
├── terminal/
│   ├── terminal.js         xterm.js line editor, history, prompt
│   ├── command-parser.js
│   └── command-dispatcher.js
├── visualization/
│   ├── graph-builder.js    repository state -> nodes and edges (no coordinates)
│   └── graph-layout.js     Dagre layout
├── store/repository-store.js   Zustand store (serializes Git operations)
├── hooks/useGitRepository.js   boots the repo, exposes state and actions
├── utils/colors.js         stable per-branch colors
├── App.jsx
└── main.jsx
```

### Repository state

`getRepositoryState()` reads everything from isomorphic-git (nothing is hardcoded) and returns:

```json
{
  "repository": { "initialized": true, "name": "git-playground" },
  "head": { "type": "branch", "name": "main", "commit": "<oid>" },
  "branches": [{ "name": "main", "commit": "<oid>", "current": true }],
  "commits": [
    {
      "hash": "<oid>",
      "shortHash": "<7 chars>",
      "message": "Initial commit",
      "parents": [],
      "author": { "name": "Developer", "email": "developer@example.com" },
      "timestamp": 1797500000
    }
  ]
}
```

Layout coordinates are never stored here; they are computed separately by `visualization/`.

## Error handling

| Situation | Output |
| --- | --- |
| Branch already exists | `fatal: a branch named '<name>' already exists` |
| Branch does not exist | `fatal: invalid reference: <name>` |
| Invalid branch name | `fatal: '<name>' is not a valid branch name (<reason>)` |
| Already on the branch | `Already on '<name>'` |
| Local changes would be overwritten | `error: Your local changes to the following files would be overwritten by checkout: ...` |
| Missing / extra arguments, unknown switches | Git-style `fatal:` / `error:` messages |
| Unknown command | `git: '<cmd>' is not a git command.` or `<cmd>: command not found` |

## Notes and limitations

- The MVP has no commit, add or file-editing commands, so new branches point at the same commit
  until those are added. Multiple labels will appear on a single node.
- Git operations run on the main thread. The engine is plain async functions and can be moved into a
  Web Worker (for example with Comlink) without touching the UI.
- `isomorphic-git` needs a global `Buffer` in the browser, provided by `src/polyfills.js`.
- Persistent data lives in the browser's IndexedDB database `git-visualizer-fs`. Clearing site data
  or using **Reset repository** removes it.

## Tech stack

React, Vite, Zustand, isomorphic-git, Lightning FS, xterm.js (`@xterm/xterm`, `@xterm/addon-fit`),
React Flow (`@xyflow/react`), Dagre (`@dagrejs/dagre`), Vitest.
