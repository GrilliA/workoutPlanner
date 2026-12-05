#!/usr/bin/env node
/**
 * Checks the module rules of docs/guidelines/modules.md.
 * Fails (exit 1) when:
 *   1. code outside a module imports a file inside it instead of its index
 *      (or its mappers/ folder, the pure helpers)
 *      (web `fe/src/features/<module>`, mobile `mobile/src/features/<module>`,
 *      backend `be/src/modules/<module>`);
 *   2. `packages/shared` imports React, React Native, or a file outside itself.
 *
 * A folder counts as a module once it has a README.md: folders not moved yet
 * (for example mobile `features/session`) are not checked.
 *
 * Usage: node scripts/check-module-boundaries.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const APPS = [
  { name: "web", sources: ["fe/src"], modulesFolder: "fe/src/features", alias: { prefix: "@features/", folder: "fe/src/features" } },
  { name: "mobile", sources: ["mobile/app", "mobile/src"], modulesFolder: "mobile/src/features" },
  { name: "backend", sources: ["be/src"], modulesFolder: "be/src/modules" },
];
const SHARED_FOLDER = "packages/shared/src";
const SHARED_FORBIDDEN_PACKAGES = ["react", "react-native", "react-dom", "expo"];
const SOURCE_EXTENSIONS = [".ts", ".tsx"];
const IMPORT_SPECIFIER = /^\s*(?:import|export)\s+(?:type\s+)?(?:[^;]*?\s+from\s+)?["']([^"']+)["']/gm;

const listSourceFiles = (folder) => {
  if (!existsSync(folder)) {
    return [];
  }

  return readdirSync(folder).flatMap((entry) => {
    const path = join(folder, entry);
    if (entry === "node_modules") {
      return [];
    }
    if (statSync(path).isDirectory()) {
      return listSourceFiles(path);
    }
    return SOURCE_EXTENSIONS.some((extension) => entry.endsWith(extension)) ? [path] : [];
  });
};

const listModules = (modulesFolder) => {
  const folder = join(repositoryRoot, modulesFolder);
  if (!existsSync(folder)) {
    return [];
  }

  return readdirSync(folder)
    .map((name) => ({ name, path: join(folder, name) }))
    .filter((module) => existsSync(join(module.path, "README.md")));
};

const importSpecifiers = (file) =>
  [...readFileSync(file, "utf8").matchAll(IMPORT_SPECIFIER)].map((match) => match[1]);

const isInside = (path, folder) => path === folder || path.startsWith(folder + sep);

// A module has two public entries: its index, and mappers/ (pure helpers, safe in Node tests).
const PUBLIC_ENTRIES = ["", "mappers"];

const isModuleIndex = (target, module) =>
  PUBLIC_ENTRIES.some((entry) => {
    const folder = join(module.path, entry);
    return target === folder || SOURCE_EXTENSIONS.some((extension) => target === join(folder, "index" + extension));
  });

const resolveTarget = (file, specifier, app) => {
  if (specifier.startsWith(".")) {
    return resolve(dirname(file), specifier);
  }
  if (app.alias && specifier.startsWith(app.alias.prefix)) {
    return join(repositoryRoot, app.alias.folder, specifier.slice(app.alias.prefix.length));
  }
  return null;
};

const withoutExtension = (path) =>
  SOURCE_EXTENSIONS.reduce((current, extension) => (current.endsWith(extension) ? current.slice(0, -extension.length) : current), path);

const moduleViolations = (app) => {
  const modules = listModules(app.modulesFolder);
  const files = app.sources.flatMap((source) => listSourceFiles(join(repositoryRoot, source)));

  return files.flatMap((file) =>
    importSpecifiers(file).flatMap((specifier) => {
      const target = resolveTarget(file, specifier, app);
      if (!target) {
        return [];
      }

      const module = modules.find((candidate) => isInside(target, candidate.path));
      if (!module || isInside(file, module.path) || isModuleIndex(withoutExtension(target), module) || isModuleIndex(target, module)) {
        return [];
      }

      return [`${app.name}: ${relative(repositoryRoot, file)} imports "${specifier}" inside module "${module.name}": import its index instead`];
    }),
  );
};

const sharedViolations = () => {
  const sharedRoot = join(repositoryRoot, SHARED_FOLDER);
  const sharedPackageRoot = dirname(sharedRoot);

  return listSourceFiles(sharedRoot).flatMap((file) =>
    importSpecifiers(file).flatMap((specifier) => {
      const packageName = specifier.split("/")[0];
      if (SHARED_FORBIDDEN_PACKAGES.includes(packageName) || packageName.startsWith("expo-")) {
        return [`shared: ${relative(repositoryRoot, file)} imports "${specifier}": packages/shared holds only pure code`];
      }
      if (specifier.startsWith(".") && !isInside(resolve(dirname(file), specifier), sharedPackageRoot)) {
        return [`shared: ${relative(repositoryRoot, file)} imports "${specifier}" outside packages/shared`];
      }
      return [];
    }),
  );
};

const violations = [...APPS.flatMap(moduleViolations), sharedViolations()].flat();

if (violations.length > 0) {
  console.error(`Module boundaries: ${violations.length} problem(s)\n`);
  for (const violation of violations) {
    console.error(`  ✗ ${violation}`);
  }
  console.error("\nRules: docs/guidelines/modules.md");
  process.exit(1);
}

const checked = APPS.map((app) => `${app.name} ${listModules(app.modulesFolder).map((module) => module.name).join(", ") || "—"}`).join(" · ");
console.log(`Module boundaries ok (${checked})`);
