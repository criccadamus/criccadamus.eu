# criccadamus.eu

## Infrastructure

[Alchemy](https://alchemy.run) manages the Cloudflare resources in
`iac/alchemy.run.ts`: the `criccadamus-eu` Worker on `criccadamus.eu`, the
`criccadamus-eu-registry` KV namespace (gist cache) and the
`criccadamus-eu-registry` R2 bucket on `static.criccadamus.eu`. They were
created by Wrangler and are adopted, not recreated; KV and R2 are retained if
the stack is ever destroyed.

There is no dev environment: changes are tested in production.

```sh
bun run plan     # dry-run against production
bun run deploy   # lint, format, alchemy deploy --stage production
```

Cloudflare Workers Builds deploys on push with build command
`bun run ci:build` (lint, typecheck) and deploy command `bun run ci:deploy`
(`alchemy deploy --stage production --yes`, which also runs the Vite build).
Its Build API token is the deploy credential.

`GITHUB_TOKEN` is a Secrets Store binding to the account secret
`CRICCADAMUS_EU_GITHUB_TOKEN`, a fine-grained token with public repository
access and no permissions (public gists need none). Alchemy binds it and never
manages its value; create and rotate it in the Cloudflare dashboard. Worker
bindings are typed by hand in `src/worker-env.d.ts`; keep it in sync with the
stack.
