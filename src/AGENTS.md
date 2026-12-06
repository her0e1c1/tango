# Source Instructions

## Page-first Architecture

- Keep screen-specific presentation, state connections, and composition in the corresponding `pages` slice.
- Keep a `features` slice only when it represents an independently meaningful user action or workflow. Do not create Features merely to host presentational components.
- Keep reusable domain state, rules, and visual representations in `entities`, and preserve FSD dependency direction and slice public APIs when Pages consume lower layers.
- In the Page component that calls `useParams()`, check that required route parameters exist and handle missing or invalid parameters as errors before passing them to the Page model hook. Do not delegate these checks or their error handling to the model.

## Storybook

- Cover private rendering helpers through their owner component's stories; do not export or promote a helper solely to give it standalone Storybook coverage.
- Reproduce visual and interaction states through props, including empty, loading, error, dialog, feedback, responsive, and theme states when the component owns them.
- Do not add a `*View` or wrapper only to make Storybook setup easier.
- Put stories that require routes, providers, or stores under App or route-level integration/smoke stories and name them clearly as integration coverage.

## Store Compatibility

- The product is under active development. Do not preserve backward compatibility for store state unless explicitly requested.
- Breaking changes to store state shape and behavior are allowed. Prefer the simplest current design over compatibility layers.
- Do not add migrations or retain legacy Zustand `persist` formats unless explicitly requested.
- Keep the Preferences persist version at 1 unless a dedicated task explicitly changes it.
- Do not bump a persist version solely because an additive field was introduced.
- Additive fields that the current schema can safely default must remain compatible with the current version.
- If existing state must be invalidated, document the reason and impact in a dedicated Issue.
- Invalidate or discard persisted state that is genuinely incompatible with the current schema.
