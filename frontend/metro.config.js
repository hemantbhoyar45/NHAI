const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Monorepo root (one level up from frontend/), where `shared/` lives.
const workspaceRoot = path.resolve(__dirname, '..');
const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);

// Let Metro watch files outside the project root (e.g. ../shared).
config.watchFolders = [workspaceRoot];

// Resolve node_modules from the project first, then the workspace root.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

config.resolver.assetExts.push(
  // Adds support for bundling TFLite models
  'tflite',
  'pth'
);

module.exports = config;