# Pour

Pour is a small TypeScript framework for reactive browser interfaces. Build a view with a function, write markup in an HTML template, and pass getters where the page should stay up to date. The runtime has no external dependencies.

[Interactive guide](https://benash.github.io/pour/) · [Cookbook](https://benash.github.io/pour/#cookbook) · [Browse the source](https://benash.github.io/pour/#source-index.ts)

## A counter

Start with a page that contains `<main></main>`. From a TypeScript entry point at the root of this checkout, import Pour from `./src` and bundle it for the browser.

```ts
import { html, render, signal } from "./src"

function Counter() {
  const [count, setCount] = signal(0)
  return html`
    <button @click=${() => setCount(count() + 1)}>
      Cups poured · ${count}
    </button>
  `
}

const dispose = render(document.querySelector("main")!, Counter)
```

Passing `count` lets the template subscribe to changes. Calling `count()` directly during setup would capture a single value. Call `dispose()` to remove the view and release its resources.

## Library

| Area | Exports |
| --- | --- |
| State | `signal`, `computed`, `effect`, `batch` |
| Views | `html`, `render`, `each`, `bind`, `svg` |
| Lifecycle | `onMount`, `onUpdate`, `onCleanup` |
| Styling | `css`, `classes`, `inline` |
| Navigation and recovery | `queryParam`, `boundary` |

[The main entry](src/index.ts) exports the full library. [Core](src/core.ts) exports just six primitives. [Diagnostics](src/diagnostics.ts) and [testing utilities](src/testing.ts) have separate entry points. This repository distributes TypeScript source. The package is private to prevent accidental npm publication.

## Develop with Bun

```sh
bun install --frozen-lockfile
bun run check
python3 -m http.server 8000 --bind 127.0.0.1 --directory .build
```

Open the [local guide](http://127.0.0.1:8000/site/) and [browser checks](http://127.0.0.1:8000/checks.html). The check command type-checks the project, runs the tests, and builds both pages. The browser checks run when you open them.

Run `bun run build` after editing the guide. Its examples and source panels are generated from the same TypeScript files that run in the browser. The live fetch recipe contacts JSONPlaceholder. The schedule recipe uses local sample data.

GitHub Pages serves the contents of `.build/site/` from the root of the `gh-pages` branch. Keep generated files out of `main`.
