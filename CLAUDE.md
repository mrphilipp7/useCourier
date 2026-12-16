# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`headless-upload` is a headless file-upload library — a React hook and a Vue 3 composable, both named `useUpload` — with real upload-progress tracking, retries, cancellation, and chunked uploads for large files. The published package is one small module at `package/headless-upload/`; everything else in the repo (`documentation/`, `tests/`) supports it but isn't shipped.

## Commands

Package manager is **bun** — use `bun`, not `npm`/`yarn`, for installs and scripts (the lockfile is `bun.lock`).

```bash
bun install

bun run typecheck          # typechecks package/headless-upload + tests together (tsconfig.json)
bun run build               # compiles package/headless-upload -> dist/ only (tsconfig.build.json)
bun run test                 # full test suite (bun test)
bun test tests/use-upload.test.ts        # a single test file
bun test -t "resumes at the failed chunk"  # tests matching a name substring

bun run lint / lint:fix
bun run format / format:check

bun run docs:dev            # VitePress dev server for documentation/
bun run docs:build          # build static site -> documentation/.vitepress/dist/
bun run docs:deploy         # build output -> gh-pages branch (publishes to https://mrphilipp7.github.io/headless-upload/)
```

Before any commit, run the same sequence CI and the pre-push hook enforce: `lint` → `format:check` → `typecheck` → `test` → `build`.

**Docs do not deploy automatically.** After merging any change under `documentation/`, `bun run docs:build && bun run docs:deploy` must be run manually to publish it. For a release, deploy only after the npm publish (see Releasing).

**`npm publish` is manual and interactive** — it requires OTP/2FA approval in a browser and cannot be run unattended from this environment. Bumping the version in `package.json` and actually publishing are two separate steps; ask before doing either. The full sequence is under Releasing.

## Architecture

### Two tsconfigs, split on purpose

- `tsconfig.json` — the "everything" config (`package/headless-upload/**/*.ts` + `tests/**/*.ts`), with `"types": ["bun"]` so `bun:test` types resolve. No `rootDir`/`outDir`; `noEmit: true`. This is what the editor auto-discovers and what `bun run typecheck` uses.
- `tsconfig.build.json` — extends the above, narrows `include`/`rootDir` to `package/headless-upload` only, adds `outDir`/`declaration`. Used only by `build`/`build:types`, so `dist/` never picks up test files.

(This split exists because editors only auto-discover a file literally named `tsconfig.json`; a separate test-only config was invisible to the IDE.)

### Linting and formatting: Biome

Biome does both, configured in `biome.json` and pinned to an exact version, since a Biome update can change formatting and rules. Update it deliberately and rerun `lint` and `format`.

- **Biome can't read YAML frontmatter in Markdown and destroys it when formatting**, so `documentation/index.md`, the only page that has any, is excluded in `files.includes`. Exclude any other page that gains frontmatter.
- The linter skips `documentation/`; the formatter doesn't.
- Vue `<template>` blocks, and Vue code inside Markdown, aren't formatted. Nothing checks them, so keep them tidy by hand.

### The package (`package/headless-upload/`)

The upload logic lives in a framework-agnostic core, `createUploader()` (`create-uploader.ts`), which imports no framework: it owns the file list and everything that changes it (`commitFiles`, `performUpload`, `addFile`, `retryUpload`, `removeFile`, `abortAll`) and exposes `getFiles`/`subscribe` like an external store. Each framework has a thin adapter over that core in its own folder, and adapters never copy core logic:

- `react/` — `use-upload.ts` (`useSyncExternalStore` for re-renders, `useLatest` for the latest props, `abortAll` on unmount) and `use-latest.ts`.
- `vue/` — `use-upload.ts`: `files` is a `shallowRef` updated from `subscribe`, `overall` a `computed`, options a `MaybeRefOrGetter` resolved with `toValue()` on every read, and `abortAll` in `onScopeDispose`. The **whole options object** is the ref/getter, never each field, because `headers`, `formFields`, and the callbacks are functions that `toValue()` would call as getters.

Public entry points, mapped in `package.json` `exports`: `"."` (`index.ts`, a permanent alias for React), `"./react"` (`react/index.ts`), `"./vue"` (`vue/index.ts`). Each re-exports the shared `errors.ts`/`types.ts`, so both frameworks share the same error classes. React and Vue are both **optional** peer dependencies, and neither adapter may import the other framework. Biome's React hook rules are scoped to `react/` and the React tests only (an override in `biome.json`).

The stateless pieces the core uses are separate modules, none of which use React: `transport.ts` (the XHR wrapper), `request-options.ts` (headers and multipart body), `upload-file.ts` (whole-file vs chunked dispatch), `chunked-upload.ts` (chunking, chunk retries, resume state), `overall.ts` (the `overall` aggregate), `callbacks.ts` (`notify`, which runs a callback and reports anything it throws), and `ids.ts`. Keep that split: new upload logic goes in the core or a stateless module, never in an adapter. The core and every other internal module are unexported (the `exports` map blocks deep imports); making `createUploader` public was deliberately deferred (see the decisions on #34). The options type is `UploadOptions`.

Uses `XMLHttpRequest`, not `fetch` — deliberately, because `fetch` cannot report upload progress. That constraint is why the transport is built the way it is.

State inside `createUploader`, intentionally kept out of the public `files` array:

- `files` — replaced, never mutated, on every change, and only through `commitFiles`, which then notifies subscribers. Every lookup (`retryUpload`, `removeFile`, the `item` passed to callbacks) reads it directly, so a file is visible the moment `addFile` returns, without waiting for a re-render.
- `inFlight: Map<fileId, XMLHttpRequest>` — the current in-flight request per file, so `removeFile`/`abortAll` can `.abort()` it. Only one entry per file at a time, even mid-chunking.
- `resumeState: Map<fileId, { uploadId, nextChunkIndex, chunkSize, route }>` — set when a chunk exhausts `fileChunking.maxChunkRetries`; lets `retryUpload` resume a failed chunked upload at the chunk that actually failed (reusing the same `uploadId`) instead of restarting the whole file from chunk 0. Used only if the retry's chunk size and route match the failed attempt's (otherwise the retry starts over, since mismatched chunks would corrupt the file). Cleared on full success, a whole-file attempt, or `removeFile`.
- `generation` — bumped by `abortAll`, so an upload still waiting on async headers (no request yet to abort) knows it was cancelled. A counter rather than a "disposed" flag because React Strict Mode unmounts and remounts once in development, and the uploader must keep working after that.
- Options are never stored: the core calls the adapter's `getOptions()` each time it needs one, so every callback, `url`, and `fileChunking` is the latest value even though an upload outlives the render it started in.

Callbacks split into two kinds: `beforeUpload`/`onUploadRetry` are gates — throwing from them rejects the attempt, so they're called directly. The rest are notifications and always go through `notify`, so a throw is reported and can never change a file's status or the `UploadResult`.

Chunks within one file are always sent strictly sequentially, never in parallel. The chunk-endpoint contract keys chunks by `uploadId` + `chunkIndex` and reassembles once every index has arrived — this is exactly why resuming under the same `uploadId` after a retry needs no backend changes.

Cancellation only happens via `removeFile` (or unmount, which aborts everything still in flight) — there is no other abort path in real usage, and `removeFile` always drops the file from `files` in the same call a cancellation would occur. A cancellation is never automatically retried.

The full `status` state machine and the non-obvious behaviors around it (e.g. `idle` is a type but is never actually observed in `files`; a page reload mid-upload still restarts from scratch even though a same-session `retryUpload` now resumes) are documented in `documentation/upload-lifecycle.md` — read it before touching retry/cancel/status logic, and update it if that logic changes.

### Testing: why there's a hand-rolled XHR mock

Test files: `tests/use-upload.test.ts` (the React hook, via `renderHook`), `tests/create-uploader.test.ts` (the core with no framework, plus the hook under `React.StrictMode`), and `tests/vue.test.ts` (the Vue composable inside an `effectScope`, plus one real `createApp` mount/unmount). A behavior change usually needs a test in the core or React file _and_ a check that the Vue adapter still exposes it.

Runner is `bun test` with `happy-dom` (via `@happy-dom/global-registrator`, preloaded through `bunfig.toml` → `tests/setup.ts`) providing `document`/`render()` so `@testing-library/react`'s `renderHook` works. The registrator disables happy-dom's same-origin policy so tests can talk to mock HTTP servers on arbitrary ports.

happy-dom's real `XMLHttpRequest` only implements _download_ progress, not _upload_ progress — the one thing this hook exists to provide — so it cannot exercise the hook's actual behavior. `tests/mock-xhr.ts` is a small hand-rolled `XMLHttpRequest` double, swapped onto `globalThis.XMLHttpRequest` in `beforeEach`, giving tests full synchronous control over when `progress`/`load`/`error`/`abort` fire. Don't rely on happy-dom's XHR for anything upload-progress- or retry-related — use the mock and drive it explicitly (see existing tests for the `act()` patterns needed around it).

### Documentation lives in three places — a behavior change means updating up to three

**The docs must serve Vue users as well as React users.** Any code example that would look different in Vue — a component, React APIs, or just an `import` from `"headless-upload"` — goes in a `::: code-group` with `[React]` and `[Vue]` tabs. Options-only snippets with no import or markup are identical in both and stay single blocks. Next.js and TanStack Start pages are React frameworks and stay React-only; the Nuxt page is their Vue counterpart and stays Vue-only. Prose says `useUpload`, not "the hook". `llms-full.txt` carries the same tabs.

Live demos live in `documentation/.vitepress/theme/`, and every demo exists in both frameworks: `UploadDemo`/`VueUploadDemo` and `LifecycleDemo`/`VueLifecycleDemo`. React demos are mounted into Vue pages through `ReactDemoMount.vue`; Vue demos are native, since VitePress is a Vue app. On a page, each pair goes inside `<FrameworkTabs>` (`#react`/`#vue` slots), which mounts only the selected demo — every demo swaps the fake upload server in `demo-xhr.ts` onto `globalThis.XMLHttpRequest`, so two at once would collide — and keeps all tab groups in sync, remembering the choice in `localStorage`. `llms-full.txt` drops the live-demo ("Try it") sections, writes docs-internal links as plain text, and drops closing sentences that only point to another page.

1. `documentation/*.md` — VitePress source, the human-facing docs site.
2. `documentation/public/llms.txt` — short linked index for LLM tooling.
3. `documentation/public/llms-full.txt` — every doc page concatenated into one file for LLM tooling. This is hand-maintained, not generated from (1) — an edit to a doc page must be manually mirrored here or it silently goes stale.

### GitHub Pages base-path gotcha

The GitHub repo and the npm package are both named `headless-upload`. `documentation/.vitepress/config.ts`'s `base` must match the **GitHub repo name** exactly (`/headless-upload/`), because GitHub Pages serves a project site at a path matching the repo name. Getting this wrong 404s every asset on the deployed site.

The project was called `use-courier` (GitHub repo `useCourier`) until 2.0.0. Never create another repo named `useCourier`: that would break GitHub's redirects from the old repo. The only places the old name should still appear are `documentation/migrating-from-use-courier.md`, its copy in `llms-full.txt`, and short pointers to it.

### Versioning policy

Standard semver since `1.0.0`, judged against **documented** behavior (the docs site, not internals):

- **Patch** (`1.0.x`): a fix that doesn't change documented behavior.
- **Minor** (`1.x.0`): adds documented behavior without breaking existing code — a new option, callback, export, or entry point.
- **Major** (`x.0.0`): removes or changes documented behavior so existing code could break, including dropping a deprecated alias or a supported React/Vue peer version.

Before `1.0.0` the minor slot covered every documented change, breaking or not; older bump commits follow that rule.

### Releasing

The sequence every release has followed so far:

1. **Work and bump on one feature branch.** The fix/feature commits first, then a separate commit titled `Bump version to X.Y.Z` that changes only `package.json`, with a body saying why it's a patch/minor/major under the policy above (e.g. "Fixes #27 and #28 without changing documented behavior, so this is a patch."). Bumping and publishing are separate steps; ask before bumping.
2. **Docs in the same branch**, per "Documentation lives in three places" above. A doc that describes a newly added or changed behavior notes the version it arrived in ("needs version 0.7.0 or later", "Before 0.5.0, …").
3. **PR → CI → merge.** The user reviews and merges; don't merge without that.
4. **Publish to npm** from an up-to-date `main` (`git checkout main && git pull`). `npm publish` needs the user's OTP, so the user runs it. `prepublishOnly` rebuilds `dist/`. Beforehand, `npm pack --dry-run` shows exactly what will ship.
5. **Deploy the docs** once npm shows the new version, not before, so the site never documents unpublished behavior: `bun run docs:build && bun run docs:deploy`. The deploy is live at https://mrphilipp7.github.io/headless-upload/ within about a minute.
6. **Tag and create a GitHub Release** (started at `v1.0.0`): an annotated `vX.Y.Z` tag on the merge commit, pushed, then `gh release create vX.Y.Z --verify-tag --latest` with notes listing what changed (for users, linking the PR and the docs). No `dist/` attachments: npm is where the code ships.
7. **Delete the merged branch** locally and on GitHub.

### Workflow conventions

- Every change goes through a feature branch → PR → CI (lint, format check, typecheck, test, build) → merge, including solo work. Branch protection on `main` requires this for non-admin contributors.
- Feature ideas are tracked as GitHub Issues labeled `enhancement` — check there before assuming an idea is new.
