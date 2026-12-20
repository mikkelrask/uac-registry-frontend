# Checks and production deployment

Source of truth: the GitHub `main` branch. Work on feature branches and run CI
before advancing `main`. Runtime: Node.js 24 (`.nvmrc`), package manager: npm.

```sh
npm ci
npm run check
npm run deploy:production -- --dry-run
npm run deploy:production
```

Publishing is manual. The command requires HEAD to match the pushed `origin/main`
and rejects tracked local modifications. It archives committed files into a clean
temporary checkout, installs locked dependencies, runs checks, and deploys that
snapshot. Untracked files, local environment files and old build output are excluded.
Pages Functions are compiled and uploaded from the Pages project directory.

`--dry-run` builds/checks without uploading, running collection, or changing D1.
Database migrations are a separate operation and are never applied by deployment.
The fixed account/project and read-only health check live in `production.json`.
Deploy the registry API before frontends when a change spans those repositories.

Local deployment uses the existing Wrangler OAuth login (`npx wrangler login`).
An ambient API token is deliberately ignored in this mode. To use a supplied token,
choose `--auth=token` and set `CLOUDFLARE_API_TOKEN` in the environment; never put its
value in Git or a command argument. No new GitHub deployment secret is required.
Git, tar, Node.js 24 and npm are required on the deploying machine.

Successful uploads are recorded in `.wrangler/deployments/` with their commit,
immutable deployment URL or Worker version, and health-check result. An upload
whose health check fails remains deployed: inspect the receipt, then use Cloudflare
deployment history to restore the previous Pages deployment or Worker version.
Restoring code does not restore database contents.

The shared runner is maintained in `uaclaunchcontrol/tools/operations/` and vendored
here so this repository can be cloned and deployed on its own.
