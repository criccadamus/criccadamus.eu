/**
 * Worker bindings, declared in iac/alchemy.run.ts. Keep the two in sync.
 */
interface Env {
  REGISTRY_KV: KVNamespace;
  REGISTRY_MEDIA_BUCKET: R2Bucket;
  /** Secrets Store binding; read with `.get()`. */
  GITHUB_TOKEN?: SecretsStoreSecret;
}
