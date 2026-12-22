# Quality Guidelines

> Code quality standards for frontend development.

---

## Overview

<!--
Document your project's quality standards here.

Questions to answer:
- What patterns are forbidden?
- What linting rules do you enforce?
- What are your testing requirements?
- What code review standards apply?
-->

(To be filled by the team)

---

## Forbidden Patterns

<!-- Patterns that should never be used and why -->

(To be filled by the team)

---

## Required Patterns

<!-- Patterns that must always be used -->

(To be filled by the team)

---

## Testing Requirements

<!-- What level of testing is expected -->

(To be filled by the team)

---

## Code Review Checklist

<!-- What reviewers should check -->

(To be filled by the team)

---

## Deterministic CLI and template generation

### 1. Scope / Trigger

Apply these checks when adding a CLI option, changing defaults, composing templates or updating the preset format.

### 2. Signatures

```typescript
collectProjectConfig(projectName?: string, options?: CreateOptions): Promise<CreationPlan>
normalizeProjectConfig(config: ProjectConfigType): NormalizedProjectConfig
resolveTemplateLayers(config: NormalizedProjectConfig): string[]
generateProject(config: ProjectConfigType): Promise<void>
resolveConfigMatrixPreset(slug: string): MatrixPreset
```

### 3. Contracts

- Both `create-app [name]` and `create-app create [name]` honor explicit flags, then a built-in preset, then defaults. Preserve explicit `false`. The CLI defaults to store and ESLint on, Tailwind off. Historical programmatic inputs that omit `store` or `tailwind` keep those capabilities enabled.
- The matrix includes two frameworks, two UI choices per framework, two route modes, two runtimes, three package managers and six boolean axes. Preserve the 384 v1 slugs with UI, store and Tailwind. Encode store and Tailwind explicitly in the remaining 2,688 v2 slugs.
- Use one ordered list of relative directories for the preview, file and manifest merges, and Atom loading. Add `common/features/lint-staged` only when both Husky and ESLint are selected. Register the Vue Sentry plugin exactly once between creating and installing Pinia.
- Independent projects resolve dependencies outside the workspace. Apply the selected package manager's constraints only for enabled features. Use npm `overrides`, pnpm `pnpm.overrides` or Yarn Classic `resolutions`. When StackBlitz switches to pnpm, rebuild these constraints from the manifest and leave the ZIP untouched.
- Generated Husky scripts invoke the project's `./node_modules/.bin/` executables directly. On Windows with Node.js 26, `npx` can resolve a pnpm shim relative to the parent of the repository. Exercise both successful and rejected commits with the same LTS version used for Publish.
- Use a sibling temporary directory. Recheck the destination just before moving the project into place. Git and installation are independent post-generation steps. Existing worktrees must remain intact.

### 4. Validation and error matrix

| Condition | Expected behavior |
| --- | --- |
| Unknown preset, invalid capability, inconsistent state or route flags | Fail before writing |
| Existing file, symlink or non-empty target, including a concurrent write | Reject and preserve contents |
| Undeclared overlay, generated entry collision or conflicting dependencies | Report the conflict and clean up staging |
| Installation fails | Return a nonzero exit code, keep files and print a retry command |
| A high or critical advisory is found, or the audit cannot run | Fail the security job in both CI and Publish |
| Git initialization fails | Explain recovery and continue with the requested installation |

### 5. Good, base and bad cases

- `create-app demo --ui none --no-store --no-tailwind --dry-run` prints a plan without side effects.
- `create-app demo --yes --no-git --no-install` writes only the project.
- `create-app demo --store --no-store` must fail.

### 6. Tests required

Run `pnpm test:generation` to compare direct and reordered preset inputs byte for byte. Run `pnpm test:pack` to install the tarball outside the repository and exercise both preset formats through its binary. Run the browser suite with a host favicon declared so incidental browser requests cannot hide lifecycle errors.

Keep the CLI and generated project Node.js ranges in sync. Check a clean installation of both fully enabled frameworks with strict engine checks at the minimum supported release. Transitive dependencies may have a higher minimum than the top-level tools.

Run `pnpm audit` against the frozen workspace lockfile. After security updates, also check the resolved dependencies of standalone Vue and React projects with all three package managers. A clean workspace audit alone does not cover these independent installs.

### 7. Wrong vs Correct

Iterating `Object.keys(config)` to overlay files makes key insertion order observable. Obtain `layers = resolveTemplateLayers(normalizeProjectConfig(config))` once and reuse that sequence at every output step.

## Scenario: Exporting The Capability Matrix To Static Artifacts

### 1. Scope / Trigger

Apply this contract when a test, release workflow, documentation site, or other consumer needs generated projects for every supported capability combination. It prevents a hand-maintained gallery or download list from drifting away from the CLI's executable matrix.

### 2. Signatures

The shared production boundary is:

```typescript
generateConfigMatrix(options?: ConfigMatrixOptions): ConfigMatrixEntry[]
createConfigMatrixSlug(config: ConfigMatrixEntry['config']): string
parseGalleryCliVersion(value: unknown): string
createGalleryPresetCommand(entry: TemplateGalleryEntry, cliVersion: string): string
```

The quality matrix may enable artifact export with these environment keys:

```text
MATRIX_SHARD_COUNT=<positive integer>
MATRIX_SHARD_INDEX=<integer in 0..count-1>
MATRIX_EXPORT_DIR=<absolute or workspace-relative output directory>
TEMPLATE_GALLERY_BASE_PATH=/<repository-name>/
GALLERY_CLI_VERSION_FILE=<file downloaded from the successful Publish run>
GALLERY_CLI_VERSION=<optional exact version for local assembly>
```

### 3. Contracts

- `src/core/capabilities.ts` remains the only capability registry.
- `src/core/configMatrix.ts` owns legal combination enumeration and stable public slugs.
- Test helpers may re-export the production matrix API; they must not copy its Cartesian-product implementation.
- A matrix entry is exported only after generate, install, type-check, lint, build, and build-output verification succeed.
- Generated Vite configs must set `root: envDir`, where `envDir` comes from `import.meta.url`. Do not leave root implicit from `process.cwd()`: Windows 8.3 paths, junctions, and symlink aliases can make Vite normalize HTML inputs to a different path identity and emit illegal `../` asset names.
- Each concurrent combination writes only to `entries/<slug>/` and produces `demo/`, `source.zip`, `stackblitz.json`, and `metadata.json`.
- Source ZIP and StackBlitz files use the same sorted source-entry collection. ZIP keeps lockfiles and the original `.env` files. StackBlitz omits source lockfiles, `node_modules`, `dist`, `.git`, caches, logs, and generated Husky internals; its explicit pnpm install produces a fresh runtime lockfile.
- StackBlitz payloads are runtime-specific derivatives, not byte-for-byte ZIP mirrors. The platform treats root `.env` as a special encrypted-settings file and does not preserve SDK-submitted content as a normal project file. Do not submit root `.env`, and keep `.env.development` / `.env.production` identical to the generated template.
- Read the generated project's real root `.env`, set `VITE_APP_CODE=` so Vite and the application router serve from `/`, and add `VITE_STANDALONE=true` only for qiankun. Base64-encode that complete root env in `.stackblitzrc.startCommand`; echo it to a temporary file, decode the file with Node into root `.env`, remove the temporary file, then run pnpm install/dev. Do not pipe echo to Node stdin: StackBlitz's startup shell exposes that descriptor as `EBADF`.
- Overwrite `package.json.packageManager` with `pnpm@10.8.0`, remove `sass-embedded` while keeping pure-JS `sass`, and set `installDependencies:false`. Apply this derivative to every matrix entry, even when the downloadable project uses npm or Yarn; preserve the original package-manager metadata, env files, and dependencies in ZIP downloads.
- A qiankun StackBlitz payload's injected root env must contain `VITE_STANDALONE=true`. The generated Vite config must skip `vite-plugin-qiankun` in this mode; React qiankun projects must register the React Vite plugin during standalone development.
- Public URLs use the slug, never shard indexes or random temporary directories.
- The Pages assembler validates the expected slug set, shard count, commit, artifact presence, artifact sizes, and total site-size threshold before upload.
- For branch releases, check out the commit produced by the version bump and verify its parent is the tested SHA. For tags, check out the trigger SHA and compare the tag with the package version. Upload the version file only after publishing. Pages downloads artifacts and the version from that same successful main run.
- A manifest without `cliVersion` keeps existing actions and hides command copying. A versioned manifest must use an exact version and registered slugs matching their configurations.
- Validate every project's build before sharing demos. Only the package manager, ESLint and Husky may vary in a shared demo. Preserve original deep links, query strings, fragments, ZIPs and StackBlitz payloads. Count the actual assembled files against the 900 MiB default budget.
- Require contiguous zero-based shard indexes. Build in a sibling temporary directory and preserve the previous site if validation fails. A missing demo root returns to the gallery to avoid repeated 404 redirects.
- For concurrent Yarn Classic matrix jobs, use the network mutex for installs and disable the shared V8 script cache in Yarn subprocesses. The mutex takes effect after Yarn loads its startup code. Leave the generated application and its package download cache unchanged.

### 4. Validation & Error Matrix

| Condition | Required behavior |
|---|---|
| Shard index is outside the shard count | Throw before generating projects |
| Two entries resolve to the same slug | Fail assembly; never overwrite |
| A shard or expected slug is missing | Fail assembly; never deploy a partial site |
| Entry commit differs from the workflow head SHA | Fail assembly |
| Preset differs from its configuration, version is a tag or range, or size limit is invalid | Fail assembly before copying |
| Demo, ZIP, or StackBlitz payload is missing or empty | Fail assembly |
| Source file cannot be decoded as UTF-8 for StackBlitz | Fail export and include the relative path |
| StackBlitz payload lacks either mode env, `package.json`, a string `scripts.dev`, or `.stackblitzrc` | Fail export / assembly |
| StackBlitz payload contains root `.env` | Fail validation; StackBlitz filters it at the platform boundary |
| Either mode env contains root-only `VITE_APP_CODE`, `VITE_APP_TITLE`, or `VITE_STANDALONE` | Fail validation; mode env files must match the generated template |
| StackBlitz `packageManager` differs from `pnpm@10.8.0` | Fail validation |
| StackBlitz enables automatic dependency installation or its command does not generate root `.env` before the explicit pnpm install/start command | Fail validation |
| StackBlitz keeps `sass-embedded` or lacks pure-JS `sass` | Fail validation; WebContainer cannot execute the embedded Dart binary |
| The echo-injected root env lacks `VITE_APP_TITLE`, empty `VITE_APP_CODE`, or qiankun `VITE_STANDALONE=true` | Fail validation |
| Site exceeds the configured Pages size threshold | Fail before `upload-pages-artifact` |
| Generated Vite root differs from the config file directory | Fail generation tests; Windows build-html may emit a relative `../index.html` path |
| `MATRIX_EXPORT_DIR` is absent | Preserve the ordinary matrix test behavior and emit no artifacts |

### 5. Good / Base / Bad Cases

- Good: a 12-shard Publish run exports unique artifacts, then one Pages workflow assembles the complete manifest from the same workflow run and commit.
- Base: local matrix tests omit `MATRIX_EXPORT_DIR`; they continue to build with the template's normal `/app/` base.
- A hard-coded list of records will drift whenever a new capability is added.
- Bad: a workflow deploys whichever shards happen to exist after a matrix failure.

### 6. Tests Required

- Unit: current combination count, legal normalization, and slug uniqueness.
- Unit: every generated Vite config contains `root: envDir`; Windows build smoke covers a qiankun HTML-transform build.
- Unit: ZIP exclusions, lockfile preservation, UTF-8 rejection, and metadata without `targetDir`.
- Unit: StackBlitz removes root `.env`, leaves both mode env files unchanged, decodes the echo-injected root env to the expected template values and StackBlitz overrides, explicitly selects pnpm install/start, removes `sass-embedded`, and keeps `sass`.
- Unit: runtime validation rejects contaminated mode env files, missing injected root values, root `.env`, `sass-embedded`, and the legacy npm runtime contract.
- Unit: assembler shard count, expected slug set, commit equality, artifact completeness, recomputed sizes, and capacity failure.
- Unit: parse workflow YAML and assert shard list, unique artifact names, cross-run download inputs, and minimum Pages permissions.
- Smoke: run one real matrix combination with export enabled and assert Demo, ZIP, StackBlitz, and metadata are produced after a successful build.
- Browser E2E: materialize Vue standard, Vue qiankun, and React qiankun projects only from the StackBlitz `files` map; assert root `.env` is initially absent and both mode env files lack root-only values; execute the exact payload `startCommand`; then assert root `.env` was generated from the template env with title/base/standalone values before checking framework DOM. Do not replace the command with separate test-side install/dev calls.
- Remote StackBlitz: local materialization is necessary but not sufficient. Click the gallery action, confirm the terminal actually runs the explicit pnpm command, inspect the uploaded file tree, and assert the StackBlitz Preview iframe contains framework DOM after the server starts. Opening the editor or observing an open port is not acceptance. Reload Preview once after startup if StackBlitz created the iframe before Vite became ready.
- Remote: the complete matrix remains the authoritative all-combination build validation; representative real StackBlitz Preview checks remain the authoritative platform-boundary validation.

### 7. Wrong vs Correct

#### Wrong

```typescript
const galleryTemplates = [
  { framework: 'vue', routeMode: 'pageRoutes' },
  // A second capability list that will drift.
]
```

#### Correct

```typescript
const entries = generateConfigMatrix()
for (const entry of entries) {
  const slug = createConfigMatrixSlug(entry.config)
  // Export only after this entry's quality gates pass.
}

const stackblitzFiles = {
  ...generatedTextFiles,
  '.env.development': generatedTextFiles['.env.development'],
  '.env.production': generatedTextFiles['.env.production'],
  '.stackblitzrc': JSON.stringify({
    installDependencies: false,
    startCommand: createStackBlitzStartCommand(
      Buffer.from(stackblitzRootEnv, 'utf-8').toString('base64'),
    ),
  }),
  'package.json': JSON.stringify({
    ...generatedPackageJson,
    packageManager: 'pnpm@10.8.0',
    devDependencies: {
      ...generatedPackageJson.devDependencies,
      'sass-embedded': undefined,
    },
  }),
}
delete stackblitzFiles['.env']
```
