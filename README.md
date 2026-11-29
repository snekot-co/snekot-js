# @snekot/sdk

The [Snekot](https://snekot.co) SDK for TypeScript and JavaScript. Post product events, get them as push notifications, identify users and set insights.

Runs on Node 18+, Deno, Bun and edge runtimes. No dependencies. Works with `import` and with `require`.

```bash
npm install @snekot/sdk
```

It works the same with pnpm, yarn and bun.

## Use

```ts
import { Client } from '@snekot/sdk';

const events = new Client({ token: process.env.SNEKOT_TOKEN, project: 'acme-store' });

await events.track({ channel: 'payments', event: 'New subscription', icon: '💰', notify: true, tags: { plan: 'pro' } });
await events.identify({ user_id: 'user-123', properties: { plan: 'pro' } });
await events.group({ group_id: 'acme', user_id: 'user-123', properties: { name: 'Acme' } });
await events.subscribe({ email: 'jane@example.com', name: 'Jane Park', language: 'sv-SE', timezone: 'Europe/Stockholm' });
await events.insight.track({ title: 'MRR', value: '$1,289' });
await events.insight.increment({ title: 'Orders', value: 1 });
```

Use a private key (`sk_…`) on a server. Keys are made in the app under Setup; see [Keys](https://snekot.co/docs/keys).

`experiment` asks which variant of an A/B test a person gets:

```ts
const variant = await events.experiment('pricing-page', ['control', 'annual-first'], { user_id: 'user-123' });
```

`flag` asks whether a [feature flag](https://snekot.co/docs/flags) is on for a person. A key with no flag answers `false`:

```ts
const on = await events.flag('new-checkout', { user_id: 'user-123' });
```

Before 0.5.0 both took one object: `experiment({ experiment, variants, user_id })` and `flag({ flag, user_id })`. That still works.

### Behaviour

- One attempt may take 10 seconds (`timeout`, in milliseconds).
- A network failure or a server error is retried once, after a quarter of a second.
- A refusal (a 4xx, such as a bad channel name) is never retried. It throws `HTTPResponseError` with the status and the server's own sentence for what to fix.
- `disableTracking: true`, or `events.disableTracking()`, makes every call succeed without sending anything, for tests and local runs. An experiment is then its first variant and a flag is off.
- `endpoint` defaults to `https://api.snekot.co`. Pass another only if you [proxy the API through your own domain](https://snekot.co/docs/proxy).

## Effect

`@snekot/sdk/effect` is the same client as an [Effect](https://effect.website) service, with layers and typed failures. It needs `effect` 3.19 or newer.

```ts
import { Effect } from 'effect';
import { Events } from '@snekot/sdk/effect';

const program = Effect.gen(function* () {
  const events = yield* Events;
  yield* events.track({ channel: 'payments', event: 'New subscription', notify: true });
}).pipe(Effect.catchTag('PublishRefused', (refusal) => Effect.logWarning(refusal.message)));

program.pipe(Effect.provide(Events.layerConfig), Effect.runPromise);
```

`Events.layerConfig` reads `SNEKOT_TOKEN`, `SNEKOT_PROJECT` and, optionally, `SNEKOT_ENDPOINT`. The token is redacted, so it never prints in a log or a trace. `Events.layer(options)` takes the values directly and `Events.layerDisabled` sends nothing.

A call fails with `PublishRefused`, when the server said no, or `PublishFailed`, when there was no usable answer after one retry. `events.experiment(…)` answers with the variant and `events.flag(…)` with `true` or `false`.

## React, Next.js and Vue

These load the [browser script](https://github.com/snekot-co/snekot-browser) and wrap it. Use a **public** key (`pk_…`) with them: anything in a web page can be read by the people who open it.

```tsx
import { EventsProvider, useEvents } from '@snekot/sdk/react';

<EventsProvider token="pk_…" project="acme-store">{children}</EventsProvider>;

const { track, identify, group, subscribe, setUserId } = useEvents();
const ok = await subscribe(email);
```

The provider also takes the script's options: `remember`, `outbound`, `downloads` and `channel`. They are described in the [script's docs](https://snekot.co/docs/browser).

`useExperiment(name, variants)` gives the visitor's variant, or `null` until it is known. `useFlag(key)` gives `true` or `false` for a feature flag, or `null` until it is known; in the browser a flag is off when the answer cannot be had. The module is marked `'use client'`, so in Next's App Router the provider can go straight into a server layout.

```ts
import Events, { track, subscribe } from '@snekot/sdk/vue';

app.use(Events, { token: 'pk_…', project: 'acme-store' });
```

## Develop

```bash
pnpm install
pnpm test     # type-check, then the conformance cases with a recording fetch
pnpm build    # ES modules to dist/, CommonJS to dist/cjs/, types for both
```

Publishing a release here publishes its version to npm; the release's tag must be the version in `package.json`.

`test/conformance.json` is the wire contract every Snekot SDK is tested against. `pnpm smoke` runs every method against the real API; it needs `SNEKOT_TOKEN` and `SNEKOT_PROJECT`.

## Licence

MIT
