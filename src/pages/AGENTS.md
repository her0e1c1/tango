# Pages Instructions

## Placement

- Follow FSD v2.1 page-first for screen-specific code. Entity-owned API access follows the repository API placement policy even when only one Page uses it.
- Do not create `api/` directories under `src/pages`, or put domain HTTP, Firestore, or persistence implementations in other Page segments. Consume the owning Entity through its public API instead.
- Move a workflow to Features only when multiple Pages actually reuse it.
- Move reusable domain concepts, rules, and visual representations to Entities.
- Do not keep lower-layer slices only to preserve an architectural label when Steiger considers them insignificant.
- Keep routes and exported Pages one-to-one: one route renders one dedicated Page, and one Page serves one route.
- Name the route entry component `*Page.tsx`.
- Organize `ui/` by UI meaning, such as `toolbar`, not by technical categories such as `component` or `container`.
- Do not create `types.ts` under `src/pages`. Define each type in the module that owns it, and export it only when another module needs it.

## Page and UI

- A Page and its private composition helpers may only:
  - call the Page model hooks for the UI they compose,
  - compose UI,
  - pass prepared values and callbacks to components through props.
- When a Page needs route parameters, import and call `useParams()` in the Page component under `ui/`, and pass the required parameters to its Page model hooks.
- Keep other route inputs, screen shortcuts and `useKey` registration, application-state connections, form submission wiring, and page-specific navigation in `model/`.
- Reuse Shared guard primitives for navigation guards.
- Read application and domain data, constants, and behavior through Page model hooks. UI must not access stores, queries, actions, APIs, or application/domain hooks directly.
- Keep rendering concerns in UI. This includes JSX, display conditions, translations, locale-dependent formatting, `Link` / `NavLink`, and guard UI.
- UI may import reusable components, types, and presentation helpers from lower layers through their public APIs. Do not create a Feature only to avoid such imports.
- Do not create separate `*Container.tsx` files. Keep a single Page as the composition boundary for each route.
- If composition helpers are needed, define them as non-exported components at module scope in the same `*Page.tsx` file. Preserve keyed component boundaries when they control Page model state lifetimes.
- Other components under `ui/` are presentational by default. They receive prepared data through props and report user intent through callbacks.
- UI-only local state and React or library hooks used only for presentation are allowed.

## Page model

- Split Page model hooks when different UI consumes disjoint results, one file per hook. A screen with a single consumer keeps one hook.
- Call each hook in the lowest composition helper that needs its result. Call hooks that hold mount-scoped state once, in a component whose lifetime matches that state.
- Keep screen-wide concerns, such as store reset, entry effects, shortcuts, and layout flags, in the Page-level hook. Do not use it to forward other hooks' results.
- Child hooks must not write the Page store on mount. A child's layout effects run before the Page-level hook's layout effects, such as a store reset, and its effects before the Page-level hook's effects.
- When sibling UI shares store state, let each hook select what it needs. When consumers share hook-local state or results, call the owning hook once in their common parent and pass only the needed values, to UI or to another model hook.
- When several hooks need the same operation, put it in a trigger hook under `model/actions/` that each of them calls.
- Use Page model hooks only for wiring route inputs, shortcuts, stores, state hooks, queries, actions, forms, and navigation.
- Do not put business rules, validation, derived-data calculations beyond such expressions, state transitions, or async workflow sequencing in Page model hooks.
- A single expression, such as a comparison, a boolean combination, or a one-step filter, may be written inline in a Page model hook or store selector. Put other derived-data calculations, domain rules, and non-trivial logic used in several places in `model/queries/`. Do not create a query file only to name such an expression.
- Put state-changing operations and workflows in `model/actions/`.
- Compose Entity API operations in Page actions through `@/entities/<entity>`, never deep imports into an Entity's `api/`. Keep Page-specific workflow sequencing, state, navigation, and notifications out of Entity API modules.
- Keep Page-owned action interfaces simple. Do not define unnecessary parameters or make arguments complex merely because the implementation needs data or dependencies.
- Accept only caller-selected inputs, such as target IDs, validated form values, or an intentional selection snapshot. Read other current data through existing public queries or the owning store instead of passing it through callers.
- Do not pass navigation functions, completion callbacks, or dependency objects to ordinary Page-owned actions. Return the operation result and connect navigation in the Page model. Preserve identities and snapshots that are necessary for pending work and retries.
- Actions may read and update Page-owned store state directly. Do not pass that store's snapshots, pending flags, or setters through the Page model or UI.
- Expose ready-to-use callbacks as named Page model properties. Do not expose an actions object.
- UI must not wire form submission, sequence actions, or provide workflow-completion callbacks.
- Connect form submission and navigation based on action results inside the Page model.
- Add stores, hooks, and modules only when they have a real responsibility. Do not add them only to match another Page's structure.
