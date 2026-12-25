// Public files sit one level above both src/ and the built assets/ folder, so this
// module must stay directly inside src/. Resolving from the module rather than the
// page keeps paths right under any hosting prefix.
export const assetUrl=path=>new URL(/* @vite-ignore */ `../${path}`,import.meta.url).href;
