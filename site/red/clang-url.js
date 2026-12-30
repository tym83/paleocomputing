// Where the page takes clang from. GitHub Pages takes it from jsDelivr. The image
// of the Cozystack application carries its own copy and replaces this file
// (impl/deploy/Containerfile.labs), so nothing there comes from outside.
import { CLANG_VERSION } from './flags.js';

export const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;
