/**
 * @file ESLint flat config: Next.js rules, TypeScript rules, documentation rules, the function
 * style used across the codebase, the rules for which folder may import which, and the accessibility
 * rules for JSX. Prettier owns
 * formatting, so the last entry turns off every ESLint rule that would disagree with it.
 */

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsdoc from "eslint-plugin-jsdoc";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettier from "eslint-config-prettier/flat";

// Every function-like construct must carry a JSDoc block, whether it is exported or not.
// Inline callbacks (an arrow passed straight to `map` or `it`) are left alone, because the
// call they sit in already says what they do.
const requireJsdoc = {
  "jsdoc/require-jsdoc": [
    "error",
    {
      publicOnly: false,
      require: {
        ArrowFunctionExpression: true,
        ClassDeclaration: true,
        ClassExpression: true,
        FunctionDeclaration: true,
        FunctionExpression: true,
        MethodDefinition: true,
      },
      checkConstructors: true,
      exemptEmptyFunctions: false,
    },
  ],
  // Each file opens with a block tagged `@file` that says what the file is for.
  "jsdoc/require-file-overview": ["error", { tags: { file: { mustExist: true } } }],
  "jsdoc/require-description": "error",
  "jsdoc/require-hyphen-before-param-description": ["error", "always"],
};

// Functions are arrow functions bound with `const`, never `function` declarations or
// expressions. Next.js still needs default exports for pages and layouts; those are written
// as `const Page = () => ...` followed by `export default Page`.
const functionExpressionRule = {
  selector: "FunctionExpression",
  message: "Use an arrow function bound with const instead of a function expression.",
};

const functionStyle = {
  "func-style": ["error", "expression"],
  "prefer-arrow-callback": ["error", { allowNamedFunctions: false }],
  "no-restricted-syntax": ["error", functionExpressionRule],
};

// Every button is the `Button` component or one built on it, so buttons look and behave the same. A raw
// `<button>` is allowed only inside `components/ui`, where the component itself is written. It is listed
// together with the function-expression rule above, because a later config replaces the rule's options
// instead of adding to them.
const noRawButton = {
  "no-restricted-syntax": [
    "error",
    functionExpressionRule,
    {
      selector: "JSXOpeningElement[name.name='button']",
      message:
        "Use Button or IconButton from @/components/ui instead of a raw <button>, so every button looks and behaves the same.",
    },
  ],
};

// Where code may import from. The folders under `src` are layers, and a layer only reaches down:
// `app` may import anything, a feature imports `components`, `hooks` and `lib` but never another
// feature, `components` import `hooks` and `lib`, and `lib` imports only `lib`. Imports across
// folders use the `@/` alias, so these patterns can see where one leads.
const FEATURES = ["editor", "repo-setup", "settings"];

// Every layer lists this too, because a later config replaces the rule's options instead of adding to them.
const upwardImports = {
  group: ["../**"],
  message: "Import across folders with the @/ alias, so the folder rules can see where it goes.",
};

/**
 * Builds the options of the import rule for one place in the tree.
 * @param {string[]} groups - The import paths, as patterns, that are not allowed there.
 * @param {string} message - Why they are not, shown with the error.
 * @param {object[]} [paths] - Single modules that are not allowed, with the same shape ESLint takes.
 * @returns {object} The rule's configuration.
 */
const restrictImports = (groups, message, paths = []) => ({
  "no-restricted-imports": [
    "error",
    { patterns: [...groups.map((group) => ({ group: [group], message })), upwardImports], paths },
  ],
});

// How big a piece of code may get. Small files and functions are easier to read, test and reuse,
// and a component that has outgrown these limits is usually doing logic that belongs in a hook or
// in `lib`. Lengths count code only, not blank lines or comments.
const structure = {
  "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
  "react/no-multi-comp": ["error", { ignoreStateless: false }],
};

const layers = [
  {
    files: ["src/lib/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/**", "@/hooks/**", "react-dom", "react-dom/**"],
      "lib holds logic only, so it imports nothing from the UI or the routes.",
      [
        {
          name: "react",
          message: "lib holds logic only, so it uses no React components or hooks.",
        },
      ],
    ),
  },
  {
    files: ["src/hooks/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/**"],
      "A hook is shared by components and features, so it imports only lib and other hooks.",
    ),
  },
  {
    files: ["src/components/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**"],
      "components are shared by features, so they import only hooks and lib.",
    ),
  },
  {
    files: ["src/components/ui/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/shell/**"],
      "ui holds the building blocks the rest of components are made of, so it imports none of them.",
    ),
  },
  ...FEATURES.map((feature) => ({
    files: [`src/features/${feature}/**`],
    rules: restrictImports(
      [
        "@/app/**",
        ...FEATURES.filter((other) => other !== feature).map((other) => `@/features/${other}/**`),
      ],
      "A feature never imports another feature. What two of them need belongs in components or lib.",
    ),
  })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    ...jsdoc.configs["flat/recommended-typescript-error"],
    files: ["**/*.{ts,tsx,mts}"],
  },
  {
    files: ["**/*.{ts,tsx,mts}"],
    rules: requireJsdoc,
  },
  // Plain JavaScript files describe their types in JSDoc, so they use the preset that
  // requires parameter and return types.
  {
    ...jsdoc.configs["flat/recommended-typescript-flavor-error"],
    files: ["**/*.{js,mjs,cjs}"],
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    rules: requireJsdoc,
  },
  {
    files: ["**/*.{ts,tsx,mts,js,mjs,cjs}"],
    rules: functionStyle,
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [upwardImports] }],
    },
  },
  ...layers,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: structure,
  },
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**"],
    rules: noRawButton,
  },
  // The accessibility rules for JSX. Next.js turns on six of them; this turns on the rest of the
  // plugin's recommended set. Only the rules are taken, because Next.js already registers the plugin
  // and a second registration would be refused.
  {
    files: ["src/**/*.tsx", "scripts/**/*.tsx"],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  // A test suite is one long function by nature: a `describe` block holds many cases, and a
  // longer file means more cases.
  {
    files: ["src/**/*.test.{ts,tsx}"],
    rules: { "max-lines": "off", "max-lines-per-function": "off" },
  },
  // Last, so it overrides any formatting rule enabled above.
  prettier,
]);

export default eslintConfig;
