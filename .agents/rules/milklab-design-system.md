# Milklab Design System Rules

These rules dictate how design tokens, UI components, and their associated documentation should be developed in the Milklab design system. These guidelines are based on past failure cases to ensure a robust, strict, and highly accessible framework.

## 1. Strict DTCG Schema Compliance
All design tokens (`contracts/tokens/*.json`) must rigidly follow the Design Token Community Group (DTCG) specification.
- You MUST NOT use shorthand or plain strings/numbers for token values (except for structural keys).
- Every token MUST be an object containing at least `$value` and `$type`.
  - Bad: `"fontSize": "16px"`
  - Good: `"fontSize": { "$value": "16px", "$type": "dimension" }`
- This is strictly verified by `harness/validator.ts`.

## 2. Advanced Component Schema (Slots are Mandatory)
All UI components (`contracts/components/*.json`) use the Advanced Component Schema to support responsive and contextual states.
- Even if a component consists of only a single HTML element (like `Button`, `Stack`, `Grid`), **you MUST declare `"slots": ["container"]`**.
- You MUST nest all styles within the declared slots under `base`, `variants`, `modifiers`, `contexts`, and `states`.
  - Bad: `"base": { "display": { "$value": "flex", "$type": "string" } }`
  - Good: `"base": { "container": { "display": { "$value": "flex", "$type": "string" } } }`
- Any deviation will cause the `harness/validator.ts` build step to fail and the CSS transpiler (`harness/transpilers/css-variables.ts`) to output invalid CSS properties (like `.stack__display`).

## 3. DOM Scoping in Documentation JS
When writing JavaScript to dynamically parse or render UI components in the design guidelines (`design/guideline/app.js`):
- Assume that components can contain heading tags (e.g., `<h3>`, `<h4>`) for display purposes.
- When generating the sidebar navigation, you MUST limit your `querySelectorAll` to the direct children of the target section using `:scope >`.
  - Bad: `section.querySelectorAll('div[id]')` (This captures internal component wrappers).
  - Good: `section.querySelectorAll(':scope > div[id]')` (This safely captures only the main subsections).

## 4. Execution Protocol
Whenever you modify tokens or components in `contracts/`, you MUST ALWAYS run:
1. `npm run validate` (inside `design/harness/`) to ensure schema compliance.
2. `npm run build` (inside `design/harness/`) to update `tokens.css`.
Do not skip these steps.
