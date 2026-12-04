<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## SDLC and specs

Specs live in `docs/specs/` and are implemented by an automated runner, one task per PR. Before creating or editing anything under `docs/specs/`, read [`docs/sdlc/README.md`](docs/sdlc/README.md) and copy the templates in `docs/sdlc/templates/`. Always ask the user whether they want the spec to be implemented by the SDLC before writing it under `docs/specs/` (if not, keep it out of that folder or mark `SPEC.md` with `skip-sdlc-implementation: true`). Do not move a spec to `01-ready-to-implement/` (that starts a run) without human approval. Automated PRs are reviewed against [`REVIEW.md`](REVIEW.md).

## CI/CD (GitHub Actions)

- Preview deploys: do not rebuild the app in Docker. The checks job already runs `pnpm run build`: copy `.next/standalone`, `.next/static` and `public` into a folder and wrap it in a thin image with `Dockerfile.prebuilt`.
- Keep the checks and the preview in one job, and build and push that image in the background while the tests run. Deploy only once the tests pass. Measured: the preview is up about 25 s after the tests end, against several minutes for a separate job that rebuilds the image.
- gcloud is already installed on GitHub runners: `google-github-actions/auth` is enough, `setup-gcloud` is not needed.
- Any workflow that builds the full `Dockerfile` (production) must turn on the Docker build cache: `docker/setup-buildx-action` and `docker/build-push-action` with `cache-from: type=gha` and `cache-to: type=gha,mode=max`.
- Bound every HTTP check against a deployed URL: `curl --max-time 20 --retry 3`. Without `--max-time`, a page that never answers blocks the job until Cloud Run's 5-minute timeout, once per retry.

## Database availability

The training Cloud SQL instance is shared by every environment and is stopped every night from 00:00 to 07:00 (Paris time). During those hours, pages that query the database fail after 5 s (`connectionTimeoutMillis` in `src/lib/prisma.ts`), while pages that do not (such as `/connexion`) still work. A preview or production page failing at night is not a bug: check the time before debugging.
