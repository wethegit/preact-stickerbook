# Changesets

Every PR that changes the published package should include a changeset describing the change for the changelog. Run `npm run changeset`, pick a bump type, and commit the generated file.

- **patch**: bug fixes and internal changes
- **minor**: new, backwards-compatible features
- **major**: breaking changes

Docs, demo and tooling-only changes don't need one.

When changesets reach `main`, the release workflow opens a "Version Packages" PR. Merging it bumps the version, updates `CHANGELOG.md`, publishes to npm and creates the GitHub release. See the [Changesets docs](https://github.com/changesets/changesets) for more.
