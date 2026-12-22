import nocpiun from "oxlint-plugin-nocpiun/config";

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
