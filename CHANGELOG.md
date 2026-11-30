# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[SemVer](https://semver.org/).

## [Unreleased]

### Added

- `building-from-requirements` skill: nine-phase workflow from requirement discovery and
  grilling to a converged, end-to-end tested build; references on elicitation, requirement
  format, the build loop, E2E testing and MCP servers; PRD and design templates; an optional
  Stop hook; and five scripts (`find_requirements.mjs`, `features.mjs`, `trace_check.mjs`,
  `mcp_check.mjs`, `verify_done.mjs`).
- Vendored dependency skills in `vendor/skills/` and an installer flag, `--with-deps`, that
  installs the missing ones without overwriting existing copies.
