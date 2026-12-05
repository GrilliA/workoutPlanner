// Metro config: adds ../packages/shared (code shared with the web panel).
// See docs/guidelines/modules.md.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const sharedSource = path.resolve(__dirname, "../packages/shared/src");

// Watch and bundle files outside the app folder.
config.watchFolders = [...(config.watchFolders ?? []), sharedSource];

// packages/shared has no node_modules: its "zod" resolves to this app's copy,
// so there is one zod (and never a second React) in the bundle.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;
