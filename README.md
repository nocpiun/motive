# Motive

[![Author](https://img.shields.io/badge/Author-NriotHrreion-red.svg "Author")](https://github.com/NriotHrreion)
[![LICENSE](https://img.shields.io/badge/License-GPL_3.0-green.svg "LICENSE")](./LICENSE)
[![Stars](https://img.shields.io/github/stars/nocpiun/motive.svg?label=Stars&style=flat)](https://github.com/nocpiun/motive/stargazers)
[![Github Workflow Status](https://img.shields.io/github/actions/workflow/status/nocpiun/motive/test.yml)](https://github.com/nocpiun/motive/actions/workflows/test.yml)
[![Test Coverage](https://codecov.io/gh/nocpiun/motive/graph/badge.svg?token=S1NN0OWW6R)](https://codecov.io/gh/nocpiun/motive)

Motive is a browser-based 2D physics simulator.

## Development

Use Node.js 24 and the pnpm version pinned in [package.json](package.json). Run `pnpm install --frozen-lockfile` at the repository root. Local dependencies use `workspace:*` and link directly to their TypeScript sources.

| Command | Result |
| --- | --- |
| `pnpm dev` | Start the simulator on port 5000 |
| `pnpm storybook` | Start the component explorer on port 6006 |
| `pnpm lint` | Check source code and workspace boundaries with Oxlint |
| `pnpm test` | Run all Vitest projects |
| `pnpm typecheck` | Check the root configuration and every workspace |
| `pnpm build` | Type-check and build the simulator in `apps/app/build/` |
| `pnpm build:storybook` | Build the static component explorer in `apps/storybook/build/` |

## Workspaces

- [Simulator](apps/app/) connects the simulation clock, Pixi rendering, input, settings and application dialogs.
- [Storybook](apps/storybook/) renders [component examples](apps/storybook/stories/) with the same CSS as the simulator. Use Controls to change props and Actions to inspect events.
- [Core](packages/core/) provides events, resource disposal and data utilities.
- [Physics](packages/physics/) provides bodies, forces, collision handling and world stepping. It runs without a browser.
- [Fonts](packages/fonts/) serves the variable Noto Sans CJK SC and Google Sans Code fonts through `@motive/fonts/style.css`. The simulator imports KaTeX font families and asset URLs from `@motive/fonts`.
- [UI](packages/ui/) provides DOM components and shared styles. Import components from `@motive/ui` and load `@motive/ui/style.css` once per application.
