/** Native: Skia is linked into the app, so it is ready before the first render. */
export function useSkiaReady(): boolean {
  return true;
}
