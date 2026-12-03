<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## SDLC and specs

Specs live in `docs/specs/` and are implemented by an automated runner, one task per PR. Before creating or editing anything under `docs/specs/`, read [`docs/sdlc/README.md`](docs/sdlc/README.md) and copy the templates in `docs/sdlc/templates/`. Always ask the user whether they want the spec to be implemented by the SDLC before writing it under `docs/specs/` (if not, keep it out of that folder or mark `SPEC.md` with `skip-sdlc-implementation: true`). Do not move a spec to `01-ready-to-implement/` (that starts a run) without human approval. Automated PRs are reviewed against [`REVIEW.md`](REVIEW.md).

## CI/CD (GitHub Actions)

When you write or change a workflow that builds the app's Docker image, turn on the Docker build cache: use `docker/setup-buildx-action` and `docker/build-push-action` with `cache-from: type=gha` and `cache-to: type=gha,mode=max`. Without it, every push rebuilds the image from scratch and the run takes minutes longer.
