# Release integrity

The deployment inventory must contain the runtime resources for the source
revision recorded in `release-manifest.json`. Preserve hosting and license
files, and keep `index.html` as the only root HTML page.

Every listed file must match its SHA-256 digest. Reject missing, unexpected,
or modified resources before staging. Preserve the versioned navigation URL
used to refresh cached Settings links.

Run `node --test .github/critical-release-integrity.test.mjs .github/release-layout-preview.test.cjs`
and `node .github/verify-release.mjs --stage . <new-directory>` from a clean
checkout. The critical integrity test protects deployment from stale or
modified resources and remains required in the deployment verification job.
