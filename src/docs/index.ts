export type { DocEntry, DocCategory } from "./types.js";
export {
  registerDoc,
  registerDocs,
  getDoc,
  getDocsByCategory,
  getAllDocs,
  listDocIds,
} from "./registry.js";
export {
  renderFunctionDoc,
  renderEventDoc,
  renderApiPage,
  renderDevicePage,
  renderBuiltinsPage,
  BUILTIN_SYNTAX,
} from "./runtime.js";
export type { RenderApiOptions } from "./runtime.js";
export { SDK_DOCS, registerSdkDocs } from "./content.js";
export { renderDocBody, resolveDocLinks } from "./render.js";
export type { RenderOptions } from "./render.js";
