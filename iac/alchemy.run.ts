import { resolve } from "node:path";

import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { retain } from "alchemy/RemovalPolicy";
import * as Effect from "effect/Effect";

const repositoryRoot = resolve(import.meta.dirname, "..");

// Physical names of the resources Wrangler created; Alchemy adopts them as-is.
const workerName = "criccadamus-eu";
const registryName = "criccadamus-eu-registry";

const state = Cloudflare.state();

export default Alchemy.Stack(
  "criccadamus-eu",
  { providers: Cloudflare.providers(), state },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    // No dev or preview stages: changes are tested in production.
    if (stage !== "production") {
      return yield* Effect.die(
        new Error(`Unknown stage "${stage}": only "production" exists.`),
      );
    }

    // Response cache for gist strings and macros; contents are disposable.
    const registryCache = yield* Cloudflare.KV.Namespace("RegistryCache", {
      title: registryName,
    }).pipe(adopt(true), retain());

    // Profile screenshots, public at static.criccadamus.eu.
    const registryMedia = yield* Cloudflare.R2.Bucket("RegistryMedia", {
      name: registryName,
      locationHint: "weur",
      domains: [{ name: "static.criccadamus.eu", minTLS: "1.3" }],
      cors: [
        {
          allowedOrigins: ["https://criccadamus.eu"],
          allowedMethods: ["GET", "HEAD"],
          allowedHeaders: ["Origin", "Content-Type"],
        },
      ],
      lifecycleRules: [
        {
          id: "Default Multipart Abort Rule",
          enabled: true,
          abortMultipartUploadsTransition: {
            condition: { type: "Age", maxAge: 604800 },
          },
        },
      ],
    }).pipe(adopt(true), retain());

    // The account-wide store; Alchemy adopts it and never manages secret values.
    const secretsStore =
      yield* Cloudflare.SecretsStore.Store("SharedSecretsStore");

    const site = yield* Cloudflare.Website.Vite("Site", {
      name: workerName,
      rootDir: repositoryRoot,
      main: resolve(repositoryRoot, "src/server-entry.ts"),
      compatibility: { date: "2026-01-01", flags: ["nodejs_compat"] },
      observability: { enabled: false },
      workersDev: { enabled: false, previewsEnabled: true },
      domain: "criccadamus.eu",
      env: {
        REGISTRY_KV: registryCache,
        REGISTRY_MEDIA_BUCKET: registryMedia,
      },
    }).pipe(adopt(true));

    // Authenticated gist API calls avoid GitHub's shared per-IP anonymous limit.
    yield* site.bind("GithubSecrets", {
      bindings: [
        {
          type: "secrets_store_secret",
          name: "GITHUB_TOKEN",
          storeId: secretsStore.storeId,
          secretName: "CRICCADAMUS_EU_GITHUB_TOKEN",
        },
      ],
    });

    return { worker: site.workerName, url: site.url };
  }).pipe(Effect.provide(state)),
);
