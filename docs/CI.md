# Continuous integration

The intended GitHub Actions workflow runs `npm ci`, `npm test` and
`npm run build` on pushes to `main` and on pull requests, with read-only
repository permissions. It could not be committed by the automation that
prepared the publication branch because that integration lacks the GitHub
`workflows` permission. A maintainer should create
`.github/workflows/ci.yml` with the content below (or grant the permission
and move this file), then delete this note.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build
        run: npm run build
```
