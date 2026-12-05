# Code style (all packages)

Applies to `be/`, `fe/`, `mobile/` and `landing/`. **Readability and maintainability come first.** A reader should be able to locate the business rule, identify its inputs and change it in one place.

## 1. Names explain the code

- A variable says **what it holds**, a function says **what it does** (verb + object): `pendingWrite`, `serverHasSet`, `queueDeleteForSet()`.
- No abbreviations: `operation` not `op`, `revision` not `rev`, `temporaryFile` not `tmp`, `total` not `acc`.
- Booleans read as a yes/no question: `isDone`, `hasSets`, `serverHasSet`.
- Name domain thresholds and intermediate decisions when their names explain the rule. For example, `expiresWithinRenewalWindow` explains what the bounds on `daysLeft` mean. Keep a direct property read inline when an alias adds no meaning.

```ts
// No
if (log.sets[key]?.onServer ?? log.pending[key]?.kind === "delete") { … }

// Yes
const deleteIsQueued = log.pending[key]?.kind === "delete";
const serverHasSet = log.sets[key]?.onServer ?? deleteIsQueued;
if (serverHasSet) { … }
```

## 2. One idea per line

- Name intermediate results instead of nesting calls or object spreads.
- No nested ternaries. No ternary inside an object literal or a JSX prop when it does not fit on one short line: use an `if` or a named `const`.
- Early `return` instead of deep `if` / `else` nesting.

## 3. Pragmatic functional

- Logic lives in **pure functions**: same input → same output, no I/O, never mutate an argument. Return a new value.
- Side effects (disk, network, React state, timers) stay at the edges, in thin functions that call the pure ones.
- Express read-only collection inputs with types such as `readonly Session[]`. This protects the collection at compile time. Its elements have their own mutability contract.

| Intent | Construct |
| --- | --- |
| Transform each session into a feed row | `map` |
| Select clients due for renewal | `filter` |
| Get the first incomplete meal | `find` |
| Check whether any or all sets are complete | `some` / `every` |
| Notify each listener synchronously | `forEach` |
| Sum payment amounts in cents | `reduce` with a named accumulator and an initial value of zero |
| Stop at the first validation error or replay dependent offline writes in order | `for…of` with an early return or an awaited operation |

A `forEach` caller does not await asynchronous callbacks. For independent writes, choose concurrency explicitly according to the API contract.

## 4. No clever syntax

Readable beats short. Avoid:

| Instead of | Write |
| --- | --- |
| `const { [key]: _drop, ...rest } = record` | a named helper: `withoutKey(record, key)` |
| `items[0]!` (non-null assertion) | a check with a clear error, or a type that cannot be empty |
| `cond && doSomething()` as a statement | `if (cond) { doSomething(); }` |
| long `a?.b ?? c?.d === e` chains | named `const`s (rule 1) |
| `.reduce(fn, start)` to replay steps | a `for` loop with a named variable |

## 5. Small functions, comments say why

- One function, one job. Many branches or a long body → split into named steps.
- A comment explains **why** (a rule, a race, a platform limit), not what the next line does. If you need a comment to explain *what*, rename or split instead.

## 6. Keep accumulators local

Use `const` by default. A fresh array, object or `Set` can accumulate results inside a pure function. Keep changes local to that invocation and leave inputs, props and shared state untouched. Prefer an array transformation for ordinary mapping. Use a single pass when validation can stop early or repeated searches or copies would add work.

For example, validating sets can return the first error immediately:

```ts
const sets: CloseSetInput[] = [];
for (const entry of value) {
  const parsed = validateCloseSet(entry);
  if (!parsed.ok) return parsed;
  sets.push(parsed.value);
}
```
