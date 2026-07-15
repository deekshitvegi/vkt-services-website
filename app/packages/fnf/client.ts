/* Local self-host stub for `@higgsfield/fnf/client`.
 *
 * The only consumer (src/lib/higgsfield-generation-results.ts) is Higgsfield
 * platform-generation tooling that is never imported by the site runtime. The
 * types are kept permissive (`any`) so that file type-checks without pulling in
 * the real, platform-only package. */
export type Generation = any;
export type JobPhase = any;
export type OutputType = any;

export function getJobPhase(_gen: any): any {
  return undefined;
}
export function getMediaType(_gen: any): any {
  return undefined;
}
export function getPreviewUrl(_gen: any): any {
  return undefined;
}
export function getRawUrl(_gen: any): any {
  return undefined;
}
export function hasResult(_gen: any): boolean {
  return false;
}
export function isTerminalJobStatus(_status: any): boolean {
  return false;
}
