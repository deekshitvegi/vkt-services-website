/* Preview-only stand-in for @tanstack/react-start. With no server, a "server
 * function" simply runs its handler in the browser (the only one the public
 * pages use is the products loader, whose store is shimmed to the bundled
 * catalog in ./store.ts). */
/* eslint-disable @typescript-eslint/no-explicit-any */
export function createServerFn(_options?: unknown) {
  const builder: any = {
    validator: () => builder,
    inputValidator: () => builder,
    middleware: () => builder,
    handler: (fn: (ctx: any) => any) => (ctx?: any) => fn(ctx ?? {}),
  };
  return builder;
}

export function createMiddleware() {
  const mw: any = { server: () => mw, client: () => mw };
  return mw;
}

export function createStart(factory: () => unknown) {
  return factory;
}
