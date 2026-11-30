# Vendored dependency skills

The main skill calls these skills by name. They are copied here unchanged, except for an added
license file where the upstream skill folder had none, so one install brings everything:

```bash
npx building-from-requirements -g --with-deps     # installs missing dependencies, never overwrites existing ones
```

The main skill still works when a dependency is missing: it follows the same rules from its own
references.

| Skill | Source | License |
| --- | --- | --- |
| `codebase-design` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `code-review` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `diagnosing-bugs` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `grilling` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `making-atomic-commits` | MAJIIDMN/git-best-practices @ 28f5001 | MIT |
| `mcp-builder` | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/mcp-builder) @ e4bb5d9 | Apache-2.0 (`LICENSE.txt` in the folder) |
| `playwright-best-practices` | [currents-dev/playwright-best-practices-skill](https://github.com/currents-dev/playwright-best-practices-skill) | MIT (`LICENSE` in the folder) |
| `pushing-changes` | MAJIIDMN/git-best-practices @ 28f5001 | MIT |
| `research` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `syncing-with-remote` | MAJIIDMN/git-best-practices @ 28f5001 | MIT |
| `tdd` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (`LICENSE` in the folder) |
| `writing-commit-messages` | MAJIIDMN/git-best-practices @ 28f5001 | MIT |

To refresh a dependency, copy the newer upstream folder over it, keep its license file, and
update the source column. Do not edit vendored skills here; change them upstream.
