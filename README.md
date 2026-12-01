# criccadamus.eu

A Bun workspace with two packages:

- `web`: the site, a TanStack Start app built with Vite.
- `iac`: the [Alchemy](https://alchemy.run) stack that deploys it.

## Commands

Run these from the repository root. They fan out to both packages.

```sh
bun run check    # lint, format check, typecheck, then ts-standard; changes nothing
bun run fix      # oxlint --fix, then oxfmt; the only command that rewrites files
bun run plan     # alchemy plan against production
bun run deploy   # alchemy deploy to production, interactive
```

`check` is read-only. Run `fix` to apply lint fixes and formatting.

Lint is oxlint over `@cloudflare/oxlint-config` with the anti-slop rules from
`@jfalava/ts-standard`. Type-aware rules and typechecking run on tsrs, patched
by `@effect/tsgo` (`effect-tsgo patch` runs on every `bun install`). `tsrs`,
`oxlint` and `@effect/tsgo` move together: `@effect/tsgo` supports only some
tsrs and oxlint versions, and `bun install` fails on any other pair.

## Infrastructure

`iac/alchemy.run.ts` manages the Cloudflare resources:

- the `criccadamus-eu` Worker on `criccadamus.eu`, built from `web/`
- the `criccadamus-eu-registry` KV namespace (gist cache)
- the `criccadamus-eu-registry` R2 bucket on `static.criccadamus.eu`

Wrangler created them, and Alchemy adopts them instead of recreating them. KV
and R2 are kept if the stack is ever destroyed.

There is no dev environment: changes are tested in production, on the
`production` stage.

`GITHUB_TOKEN` is a Secrets Store binding to the account secret
`CRICCADAMUS_EU_GITHUB_TOKEN`. It is a fine-grained token with public repository
access and no permissions, because public gists need none. Alchemy binds it
and never manages its value; create and rotate it in the Cloudflare dashboard.
Worker bindings are typed by hand in `web/src/worker-env.d.ts`; keep it in
sync with the stack.

## CI and deploys

GitHub Actions (`.github/workflows/ci.yml`) runs `bun run check` on every push
and pull request. The `main` branch rule requires its `check` job, not
`changes`.

Cloudflare Workers Builds deploys `main`. Its Build API token is the deploy
credential.

| Setting        | Value                                        |
| -------------- | -------------------------------------------- |
| Branch         | `main` (production trigger only)             |
| Build command  | `bun run ci:build` (`bun run check`)         |
| Deploy command | `bun run ci:deploy` (`alchemy deploy --yes`) |
| Build cache    | On                                           |
| Variables      | No `BUN_VERSION`; `packageManager` pins Bun  |
| Watch paths    | Include `*`, exclude the paths below         |

Excluded watch paths, which the deploy never reads:

| Pattern                    | Reason                                   |
| -------------------------- | ---------------------------------------- |
| `*README.md`               | Documentation                            |
| `*AGENTS.md`, `*CLAUDE.md` | Agent guidance                           |
| `LICENSE*`                 | License text                             |
| `.agents/*`                | Agent tooling config                     |
| `.github/*`                | Workflows and Dependabot; CI checks them |
| `.gitignore`               | Git only                                 |
| `*oxlint.config.ts`        | Lint config; CI checks it                |
| `oxfmt.config.ts`          | Format config; CI checks it              |
| `web/components.json`      | shadcn CLI config, not read by the build |

Add new paths that aren't code to this list in the same change.
`ci:build` and `ci:deploy` are dashboard settings: renaming either script
breaks the build until the dashboard changes too.
