#!/usr/bin/env node
// PlatFarm Market Index Validator, GHCR Digest Syncer & Static Feed Compiler.
//
// Modes:
//   node scripts/build-market.mjs                 -> validate YAML + emit web/src/generated/market-data.json
//   node scripts/build-market.mjs --validate-only -> strict CI validation only
//   node scripts/build-market.mjs --sync-digests  -> query GHCR public manifests and pin sha256 digests in index.yaml
//   node scripts/build-market.mjs --copy-static   -> copy catalog.yaml, plugins/<id>/index.yaml & market-data.json into dist/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));

function fail(msg) {
  console.error(`❌ [market-index] ${msg}`);
  process.exit(1);
}

function computePermissionTier(manifest) {
  const p = manifest?.permissions || {};
  if ((Array.isArray(p.calls) && p.calls.length > 0) || (Array.isArray(p.egress) && p.egress.length > 0)) {
    return "orange";
  }
  if (p.needs_identity) {
    return "yellow";
  }
  return "green";
}

async function resolveGHCRDigest(image, version) {
  // Supports ghcr.io/<owner>/<repo>
  const m = /^ghcr\.io\/([^/]+\/[^:@]+)$/.exec(image.trim());
  if (!m) return null;
  const repoPath = m[1];
  try {
    const tokenRes = await fetch(`https://ghcr.io/token?scope=repository:${repoPath}:pull`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!tokenRes.ok) return null;
    const { token } = await tokenRes.json();
    if (!token) return null;

    const manRes = await fetch(`https://ghcr.io/v2/${repoPath}/manifests/${version}`, {
      method: "HEAD",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: [
          "application/vnd.oci.image.index.v1+json",
          "application/vnd.docker.distribution.manifest.list.v2+json",
          "application/vnd.oci.image.manifest.v1+json",
          "application/vnd.docker.distribution.manifest.v2+json",
        ].join(", "),
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!manRes.ok) return null;
    const digest = manRes.headers.get("docker-content-digest");
    if (digest && /^sha256:[0-9a-f]{64}$/.test(digest)) {
      return digest;
    }
  } catch {
    return null;
  }
  return null;
}

async function main() {
  const catalogPath = path.join(ROOT, "catalog.yaml");
  if (!fs.existsSync(catalogPath)) {
    fail("catalog.yaml not found");
  }
  const catalogDoc = YAML.parse(fs.readFileSync(catalogPath, "utf8"));
  if (!catalogDoc || !Array.isArray(catalogDoc.plugins) || catalogDoc.plugins.length === 0) {
    fail("catalog.yaml must contain a non-empty `plugins` list");
  }

  const seenIds = new Set();
  const seenMounts = new Map();
  const compiledPlugins = [];
  let updatedDigests = 0;

  for (const item of catalogDoc.plugins) {
    const id = String(item.id || "").trim();
    if (!id || !/^svc-[a-z0-9-]+$/.test(id)) {
      fail(`Invalid plugin id "${id}" in catalog.yaml (must match ^svc-[a-z0-9-]+$)`);
    }
    if (seenIds.has(id)) {
      fail(`Duplicate plugin id "${id}" in catalog.yaml`);
    }
    seenIds.add(id);

    const pluginDir = path.join(ROOT, "plugins", id);
    const indexPath = path.join(pluginDir, "index.yaml");
    if (!fs.existsSync(indexPath)) {
      fail(`Missing plugins/${id}/index.yaml for catalog entry "${id}"`);
    }
    let rawIndex = fs.readFileSync(indexPath, "utf8");
    const entry = YAML.parse(rawIndex);
    if (!entry || entry.id !== id) {
      fail(`plugins/${id}/index.yaml id ("${entry?.id}") must match directory "${id}"`);
    }
    if (!Array.isArray(entry.versions) || entry.versions.length === 0) {
      fail(`plugins/${id}/index.yaml must declare at least one version`);
    }

    if (args.has("--sync-digests")) {
      let changed = false;
      for (const v of entry.versions) {
        const realDigest = await resolveGHCRDigest(v.image, v.version);
        if (realDigest && v.digest !== realDigest) {
          console.log(`🔒 Locked ${id}@${v.version} -> ${realDigest}`);
          v.digest = realDigest;
          changed = true;
          updatedDigests++;
        }
      }
      if (changed) {
        rawIndex = YAML.stringify(entry, { lineWidth: 0 });
        fs.writeFileSync(indexPath, rawIndex, "utf8");
      }
    }

    for (const v of entry.versions) {
      if (!v.version || !v.image || !v.digest) {
        fail(`${id}@${v.version}: version, image, and digest ("sha256:..." or "auto") are required`);
      }
      if (v.digest !== "auto" && !/^sha256:[0-9a-f]{64}$/.test(v.digest)) {
        fail(`${id}@${v.version}: invalid digest "${v.digest}" (must be sha256:<64hex> or "auto")`);
      }
      const m = v.manifest;
      if (!m || m.id !== id) {
        fail(`${id}@${v.version}: manifest.id must equal "${id}"`);
      }
      const mountPath = m.mount?.path || "";
      if (!mountPath.startsWith("/api/")) {
        fail(`${id}@${v.version}: manifest.mount.path ("${mountPath}") must start with /api/`);
      }
      if (m.data?.database && !m.data.database.startsWith("pf_")) {
        fail(`${id}@${v.version}: manifest.data.database ("${m.data.database}") must start with pf_`);
      }
      const exposedScopes = new Set((m.exposes?.scopes || []).map((s) => s.name));
      for (const oa of m.open_api || []) {
        if (!exposedScopes.has(oa.scope)) {
          fail(`${id}@${v.version}: open_api route "${oa.route}" references undeclared scope "${oa.scope}"`);
        }
      }
      if (m.roles?.bootstrap) {
        const roleName = String(m.roles.bootstrap).replace(/^platform-admin=/, "");
        const vocab = new Set((m.roles?.vocabulary || []).map((r) => r.name));
        if (!vocab.has(roleName)) {
          fail(`${id}@${v.version}: roles.bootstrap "${m.roles.bootstrap}" not in roles.vocabulary`);
        }
      }
    }

    const sortedVersions = [...entry.versions].sort((a, b) =>
      String(b.published || "").localeCompare(String(a.published || ""))
    );
    const latest = sortedVersions[0];
    const latestMount = latest.manifest.mount.path;
    if (seenMounts.has(latestMount)) {
      fail(`Mount path conflict on "${latestMount}" between "${id}" and "${seenMounts.get(latestMount)}"`);
    }
    seenMounts.set(latestMount, id);

    const readmePath = path.join(pluginDir, "README.md");
    const readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, "utf8") : "";
    const manifestYAML = YAML.stringify(latest.manifest, { lineWidth: 0 });

    compiledPlugins.push({
      id,
      title: entry.title || item.title || id,
      desc: entry.desc || item.desc || "",
      category: entry.category || item.category || "通用扩展",
      icon: entry.icon || item.icon || "box",
      author: entry.author || "PlatFarm Official",
      license: entry.license || "Apache-2.0",
      repo: entry.repo || item.repo || "",
      gitInstall: entry.git_install || item.git_install || "",
      tags: entry.tags || item.tags || [],
      highlights: entry.highlights || [],
      latestVersion: latest.version,
      published: latest.published,
      image: latest.image,
      digest: latest.digest,
      mountPath: latestMount,
      permissionTier: computePermissionTier(latest.manifest),
      hasAdminUI: Boolean(latest.manifest.admin_ui?.path),
      adminUITitle: latest.manifest.admin_ui?.title || "",
      openAPICount: (latest.manifest.open_api || []).length,
      manifest: latest.manifest,
      manifestYAML,
      versions: sortedVersions.map((v) => ({
        version: v.version,
        published: v.published,
        image: v.image,
        digest: v.digest,
        permissionTier: computePermissionTier(v.manifest),
      })),
      readme,
    });
  }

  // Ensure no orphan directory in plugins/*
  const pluginsRoot = path.join(ROOT, "plugins");
  if (fs.existsSync(pluginsRoot)) {
    for (const dirent of fs.readdirSync(pluginsRoot, { withFileTypes: true })) {
      if (dirent.isDirectory() && !seenIds.has(dirent.name)) {
        fail(`Directory plugins/${dirent.name} exists on disk but is missing from catalog.yaml`);
      }
    }
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    pluginCount: compiledPlugins.length,
    categories: [...new Set(compiledPlugins.map((p) => p.category))],
    plugins: compiledPlugins,
  };

  if (args.has("--validate-only")) {
    console.log(`✅ Validated ${compiledPlugins.length} plugins in catalog.yaml without errors.`);
    return;
  }

  if (args.has("--copy-static")) {
    const distDir = path.join(ROOT, "dist");
    fs.mkdirSync(distDir, { recursive: true });
    fs.copyFileSync(catalogPath, path.join(distDir, "catalog.yaml"));
    for (const p of compiledPlugins) {
      const dstPluginDir = path.join(distDir, "plugins", p.id);
      fs.mkdirSync(dstPluginDir, { recursive: true });
      fs.copyFileSync(path.join(ROOT, "plugins", p.id, "index.yaml"), path.join(dstPluginDir, "index.yaml"));
      const srcReadme = path.join(ROOT, "plugins", p.id, "README.md");
      if (fs.existsSync(srcReadme)) {
        fs.copyFileSync(srcReadme, path.join(dstPluginDir, "README.md"));
      }
    }
    fs.writeFileSync(path.join(distDir, "market-data.json"), JSON.stringify(payload, null, 2), "utf8");
    fs.writeFileSync(path.join(distDir, ".nojekyll"), "", "utf8");
    console.log(`📦 Copied raw YAML index & market-data.json into dist/ (${compiledPlugins.length} plugins).`);
    return;
  }

  const genDir = path.join(ROOT, "web", "src", "generated");
  fs.mkdirSync(genDir, { recursive: true });
  fs.writeFileSync(path.join(genDir, "market-data.json"), JSON.stringify(payload, null, 2), "utf8");
  console.log(
    `✅ Compiled ${compiledPlugins.length} plugins -> web/src/generated/market-data.json` +
      (updatedDigests > 0 ? ` (${updatedDigests} digests synced)` : "")
  );
}

main().catch((err) => fail(err?.stack || String(err)));
