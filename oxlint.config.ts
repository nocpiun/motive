import nocpiun from "oxlint-plugin-nocpiun/config";

const shared = ["src/common/utils/**/*", "src/common/{event,lifecycle}.*"];
const simulation = ["src/simulator/simulation.*", "src/simulator/render/viewport.*"];

// Match path segments for both @/ aliases and relative imports.
const pixi = { regex: "^(@pixi|pixi[.]js)([/?#]|$)", message: "Keep Pixi in the rendering and canvas adapters." };
const application = [
	pixi,
	{ group: ["jsx-dom", "jsx-dom/**", "lucide", "lucide/**"] },
	{ regex: "^(@|/src|[.][.][./]*)(/index([.?#]|$)|$)", message: "Do not import the application entry point." },
	{
		regex: "(^|/)(ui|simulator|motc|style|assets|locales|settings|global|i18n)([/.?#]|$)",
		message: "Keep this module independent of the application. Pass data in explicitly."
	}
];
const controller = {
	regex: "(^|/)(physics|simulator)([/?#]|$)",
	allowTypeImports: true,
	message: "Import types only and receive the controller at runtime."
};

const domTypes = [
	"Window", "Document", "Storage", "Element", "HTMLElement", "HTMLCanvasElement",
	"CanvasRenderingContext2D", "WebGLRenderingContext", "WebGL2RenderingContext",
	"MouseEvent", "PointerEvent", "KeyboardEvent"
];

export default nocpiun({
	env: { browser: true },
	plugins: ["vitest"],
	ignorePatterns: ["coverage/**"],
	rules: {
		"eqeqeq": "error",
		// These two fixes in nocpiun 0.2.3 always insert spaces.
		"nocpiun/multiline-ternary": "off",
		"nocpiun/multiline-ternary-parens": "off",
		"@stylistic/indent": ["error", "tab", { SwitchCase: 1 }]
	},
	overrides: [{
		files: ["src/physics/**/*", ...simulation, ...shared],
		rules: {
			"no-restricted-imports": ["error", { patterns: application }],
			"eslint-js/no-restricted-syntax": [
				"error", "JSXElement", "JSXFragment", "TSImportType", "ImportExpression[source.type!='Literal']"
			],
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
	}, {
		files: simulation,
		rules: {
			"no-restricted-imports": ["error", { patterns: [
				...application,
				{ regex: "^[.]+/(render|interaction|object|index|colors)([/.?#]|$)" }
			] }]
		}
	}, {
		files: shared,
		rules: {
			"no-restricted-imports": ["error", { patterns: [...application, controller] }]
		}
	}, {
		files: ["src/{ui,common,motc}/**/*"],
		excludeFiles: [...shared, "src/ui/canvas/**/*", "**/*.test.*"],
		rules: {
			"no-restricted-imports": ["error", { patterns: [controller, pixi] }]
		}
	}, {
		files: ["src/ui/canvas/**/*"],
		excludeFiles: ["**/*.test.*"],
		rules: {
			"no-restricted-imports": ["error", { patterns: [controller] }]
		}
	}, {
		files: ["src/simulator/render/**/*"],
		excludeFiles: [...simulation, "**/*.test.*"],
		rules: {
			"no-restricted-imports": ["error", { patterns: [{ regex: "(^|/)ui([/?#]|$)", allowTypeImports: true }] }]
		}
	}, {
		files: ["**/*.test.{ts,tsx}"],
		rules: {
			"vitest/no-disabled-tests": "error",
			"vitest/no-focused-tests": "error",
			"vitest/no-identical-title": "error",
			"vitest/valid-describe-callback": "error",
			"vitest/valid-expect": "error"
		}
	}]
});
