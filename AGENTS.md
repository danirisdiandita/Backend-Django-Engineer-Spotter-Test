# Agent rules

## Stay on the latest `local`

The root checkout always stays on the `local` branch, so the user's running dev servers show the newest merged work. `local` must also include everything on `origin/local`.

Sync before starting any task, and again right before step 5 of the branch workflow:

1. `git fetch origin`
2. If `origin/local` does not exist yet, the user has not pushed it. Skip the rest.
3. Compare with `git rev-list --left-right --count local...origin/local` (left number: commits only on `local`, right number: commits only on `origin/local`).
   - Only `origin/local` has new commits: fast-forward. In the root checkout, `git merge --ff-only origin/local`. If `local` is not checked out anywhere, `git fetch . origin/local:local`.
   - Both have new commits: in the root checkout, `git merge origin/local`. Resolve conflicts keeping both sides' intent, run `moon run :lint :test :check :format :build`, and commit the merge.
   - Only `local` has new commits: nothing to do. The user will push them.
4. Never rebase, reset or force-update `local`. It may hold commits the user has not pushed yet.
5. Never discard uncommitted changes in the root checkout to sync. If the tree is dirty, stop and tell the user.

## Branch workflow

Every feature, chore, or bug fix happens in a temporary git worktree. When the work is done, it merges into the `local` branch and the worktree is removed. Never commit feature work directly on `local` or `main`.

1. Make sure `local` exists and is synced (see above). If it doesn't exist, create it from `origin/local` when that exists, otherwise from `main`, and switch the root checkout to it:
   `git switch -c local origin/local` or `git switch -c local main`
2. Create a worktree and branch off `local`. Use the prefix `feat/`, `chore/`, or `fix/`:
   `git worktree add .worktrees/<type>-<slug> -b <type>/<slug> local`
3. Do all edits, checks, and commits inside that worktree. Before merging, these must pass:
   `moon run :lint :test :check :format :build`
4. Merge the latest `local` into your branch, inside the worktree:
   `git merge local`
   If it conflicts, resolve every conflict so that both sides' intent is kept, rerun the step 3 checks, and commit the merge. Never abort and drop either side's work.
5. Fast-forward `local` to your branch, from the repo root:
   - If `local` is not checked out anywhere: `git fetch . <type>/<slug>:local`
   - If `local` is checked out in the root checkout: `git merge --ff-only <type>/<slug>`
   If the fast-forward fails because `local` moved, go back to step 4.
6. Clean up:
   `git worktree remove .worktrees/<type>-<slug> && git branch -d <type>/<slug>`

## Never push

Never run `git push`. The user pushes `local` to `origin/local` themselves.

## Dashboard UI (`api-demo/`)

Always build UI with [shadcn/ui](https://ui.shadcn.com) components and Tailwind utility classes.

- Add a component with `npx shadcn@latest add <name>` from `api-demo/`. Never hand-write a button, card, input, table, badge, alert, tabs or tooltip that shadcn provides.
- Generated components live in `api-demo/src/components/ui/`. Extend them there, for example a new `Badge` variant, so every screen shares the change.
- No custom CSS files or class names. `src/index.css` holds only the shadcn theme. Leaflet's own stylesheet is the one exception.
- Clickable elements get `cursor: pointer` from one base rule in `src/index.css`. Don't add `cursor-pointer` per component; if a new clickable element misses it, extend that rule.
- Use theme tokens (`bg-muted`, `text-muted-foreground`, `text-destructive`) instead of raw colours. The `mock` and `success` badge variants are the place for status colours.
