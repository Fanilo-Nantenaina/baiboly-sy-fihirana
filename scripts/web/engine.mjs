/** Compile le moteur en WebAssembly, au plus petit : bibliothèque standard recompilée, sans messages de panique. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const TARGET = "wasm32-unknown-unknown";
const CARGO = [
  ...[
    "build",
    "--quiet",
    "--locked",
    "--package",
    "fihirana-web",
    "--profile",
    "web",
    "--target",
    TARGET,
  ],
  ...["-Zbuild-std=std,panic_abort", "-Zbuild-std-features=optimize_for_size"],
];
const RUSTFLAGS = "-Zunstable-options -Cpanic=immediate-abort -Zlocation-detail=none";

/** Une passe légère : les suivantes réduisent le module, mais il se compresse moins bien. */
const SLIMMING = [
  "-O1",
  "--enable-bulk-memory",
  "--enable-multivalue",
  "--enable-mutable-globals",
  "--enable-nontrapping-float-to-int",
  "--enable-reference-types",
  "--enable-sign-ext",
];

export function buildEngine(root) {
  const env = { ...process.env, RUSTC_BOOTSTRAP: "1", RUSTFLAGS };
  const target = join(root, "target", "web-engine");
  execFileSync("cargo", [...CARGO, "--target-dir", target], { cwd: root, env, stdio: "inherit" });
  const slim = join(target, "engine.wasm");
  const optimizer = join(root, "node_modules", "binaryen", "bin", "wasm-opt");
  const compiled = join(target, TARGET, "web", "fihirana_web.wasm");
  execFileSync(process.execPath, [optimizer, ...SLIMMING, compiled, "-o", slim]);
  return readFileSync(slim);
}
