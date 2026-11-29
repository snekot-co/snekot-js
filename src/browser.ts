/**
 * How the React and Vue entry points talk to the browser script, `snekot.js`. Not part of the public API.
 */

/** The browser script's methods, by name. */
export type Command = 'setConfig' | 'setDebug' | 'setUserId' | 'clearUserId' | 'track' | 'identify' | 'group' | 'experiment' | 'flag' | 'subscribe' | 'remember' | 'trackPageView';

/** `window.snekot`: the script once it is in the page, or the stand-in a snippet put there before it. */
export type Snekot = ((command: Command, ...args: unknown[]) => unknown) & { loaded?: boolean } & Partial<Record<Command, (...args: unknown[]) => unknown>>;

declare global {
  interface Window {
    snekot?: Snekot;
    snekotq?: { push: (args: unknown[]) => void } | unknown[][];
  }
}

/**
 * Hands one call to the browser script. Once the script is in the page it is called by its method,
 * `snekot.track(…)`; a script older than this package has no methods, and is called as `snekot('track', …)`, which
 * every version understands. Before the script has loaded, the call waits in `window.snekotq` and runs in order
 * when it arrives.
 */
export function send(command: Command, ...args: unknown[]): void {
  if (typeof window === 'undefined') return;
  const snekot = window.snekot;
  if (snekot && snekot.loaded === true) {
    const method = snekot[command];
    if (typeof method === 'function') method(...args);
    else snekot(command, ...args);
    return;
  }
  // A page may already have a stand-in from a snippet; this one is only for a page with none, and it takes the older
  // form, snekot('track', …), the way it always has.
  if (!snekot) window.snekot = ((...queued: unknown[]) => void (window.snekotq as unknown[][]).push(queued)) as Snekot;
  window.snekotq = window.snekotq || [];
  window.snekotq.push([command, ...args]);
}
