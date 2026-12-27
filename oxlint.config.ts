import nocpiun from "oxlint-plugin-nocpiun/config";

const simulation = ["apps/app/src/simulator/simulation.*", "apps/app/src/simulator/render/viewport.*"];

// Every override replaces no-restricted-imports, so include the workspace boundaries in each one.
// A negated glob in Oxlint can also exempt a path from the other restrictions.
// Only allow stylesheet exports from packages the consumer may import.
const boundaries = (...styles: string[]) => [
  { regex: "^@motive/(app|storybook)([/?#]|$)", message: "Applications are entry points." },
  { group: ["@motive/*/**", ...styles.map((name) => `!@motive/${name}/style.css`)], message: "Use the public package exports." },
  { regex: "(^|/)(apps|packages|node_modules)(/|$)|[.][.]/(core|fonts|physics|ui|app|storybook)/src([/?#]|$)", message: "Use workspace package names." }
];
const storybook = { regex: "^(@storybook|storybook)([/?#]|$)", message: "Keep Storybook dependencies in apps/storybook." };
const workspace = [...boundaries("ui", "fonts"), storybook];
const pixi = { regex: "^(@pixi|pixi[.]js)([/?#]|$)", message: "Keep Pixi in the rendering and canvas adapters." };
const appAlias = { regex: "^@/", message: "The @/ alias belongs to the simulator app." };
const isolated = [...boundaries(), storybook, pixi, appAlias];
const headless = [
  { regex: "^(@motive/(ui|fonts)|jsx-dom|lucide)([/?#]|$)", message: "Keep the simulation independent of the UI." }
];
const controller = {
  regex: "(^|/)(physics|simulator)([/?#]|$)",
  allowTypeImports: true,
  message: "Import types only and receive the controller at runtime."
};
const staticImports = ["TSImportType", "ImportExpression[source.type!='Literal']"];

const domTypes = [
  "Window", "Document", "Storage", "Element", "HTMLElement", "HTMLCanvasElement",
  "CanvasRenderingContext2D", "WebGLRenderingContext", "WebGL2RenderingContext",
  "MouseEvent", "PointerEvent", "KeyboardEvent"
];

export default nocpiun({
  react: true,
  env: { browser: true },
  plugins: ["vitest"],
  settings: {
    "import/resolver": { node: { extensions: [".ts", ".tsx", ".js", ".css", ".json"] } }
  },
  ignorePatterns: ["coverage/**", ".pnpm-store/**"],
  rules: {
    "import/no-absolute-path": "error",
    "import/no-commonjs": "error",
    "import-js/no-relative-packages": "error",
    "no-restricted-imports": ["error", { patterns: workspace }],
    "eslint-js/no-restricted-syntax": ["error", ...staticImports],
    "eqeqeq": "error",
    "nocpiun/prefer-function-component": "off",
    "react-hooks/rules-of-hooks": "off",
    "react/jsx-key": "off"
  },
  overrides: [
    {
      files: ["packages/fonts/**/*"],
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...isolated, { regex: "^(@motive/|jsx-dom|lucide)", message: "Keep the font package independent." }
          ]
        }]
      }
    },
    {
      files: ["packages/{core,physics}/**/*", ...simulation],
      rules: {
        "eslint-js/no-restricted-syntax": ["error", ...staticImports, "JSXElement", "JSXFragment"],
        "no-restricted-globals": ["error", {
          checkGlobalObject: true,
          globals: [
            "window", "document", "self", "navigator", "location", "history",
            "localStorage", "sessionStorage", "indexedDB", "PIXI",
            "requestAnimationFrame", "cancelAnimationFrame", "devicePixelRatio",
            "Image", ...domTypes
          ]
        }],
        "typescript/no-restricted-types": ["error", {
          types: Object.fromEntries(domTypes.map((name) => [name, "Use platform-independent data in this module."]))
        }]
      }
    },
    {
      files: ["packages/core/**/*"],
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...isolated, ...headless,
            { regex: "^@motive/(core|physics)([/?#]|$)", message: "Core has no workspace dependencies." }
          ]
        }]
      }
    },
    {
      files: ["packages/physics/**/*"],
      rules: {
        "no-restricted-imports": ["error", { patterns: [...isolated, ...headless] }]
      }
    },
    {
      files: ["packages/ui/**/*"],
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...boundaries("fonts"), storybook, pixi, appAlias,
            { regex: "^@motive/physics([/?#]|$)", message: "Pass plain data to UI components." }
          ]
        }]
      }
    },
    {
      files: ["apps/storybook/**/*"],
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...boundaries("ui"), pixi, appAlias,
            { regex: "^@motive/(core|fonts|physics)([/?#]|$)", message: "Stories consume the UI package." }
          ]
        }]
      }
    },
    {
      files: simulation,
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...isolated, ...headless,
            { regex: "(^|/)(ui|common|simulator|motc|style|assets|locales|render|interaction|object|index|colors)([/.?#]|$)" },
            { regex: "^[.][./]*$" }
          ]
        }]
      }
    },
    {
      files: ["apps/app/src/{ui,common,motc}/**/*"],
      excludeFiles: ["apps/app/src/ui/canvas/**/*", "**/*.test.*"],
      rules: {
        "no-restricted-imports": ["error", { patterns: [...workspace, controller, pixi] }]
      }
    },
    {
      files: ["apps/app/src/ui/canvas/**/*"],
      excludeFiles: ["**/*.test.*"],
      rules: {
        "no-restricted-imports": ["error", { patterns: [...workspace, controller] }]
      }
    },
    {
      files: ["apps/app/src/simulator/render/**/*"],
      excludeFiles: [...simulation, "**/*.test.*"],
      rules: {
        "no-restricted-imports": ["error", {
          patterns: [
            ...boundaries("fonts"), storybook, { regex: "(^|/)ui([/?#]|$)", allowTypeImports: true }
          ]
        }]
      }
    },
    {
      files: ["**/*.test.{ts,tsx}"],
      rules: {
        "vitest/no-disabled-tests": "error",
        "vitest/no-focused-tests": "error",
        "vitest/no-identical-title": "error",
        "vitest/valid-describe-callback": "error",
        "vitest/valid-expect": "error"
      }
    }
  ]
});
