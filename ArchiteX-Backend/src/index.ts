import path from "path";
import { createApp } from "./server";
import { ArchQLEngine } from "./engine/ArchQLEngine";

const PORT = 4000;

/**
 * Rule files shipped with the backend.
 *
 * Each file is a collection of ArchQL rules (see ArchQL_v3_2.md §1–§24).
 * All four categories defined in ApiContract.md §4 (RuleCategory enum) must
 * have a corresponding .arch file here:
 *
 *   security     → security_rules.arch
 *   availability → availability_rules.arch
 *   performance  → performance_rules.arch
 *   scalability  → scalability_rules.arch
 *
 * The RuleLoader (compiler/loader/RuleLoader.ts) runs Lexer → Parser →
 * SemanticAnalyser on every file at startup and stores the compiled AST.
 * Rules are never re-parsed per request (ArchQL_v3_2.md §8 Engine Lifecycle).
 *
 * Engine readiness is surfaced via GET /health (ApiContract.md §8).
 */
const RULES_DIR = path.join(__dirname, "..", "rules");
const RULE_FILES = [
  path.join(RULES_DIR, "availability_rules.arch"),
  path.join(RULES_DIR, "performance_rules.arch"),
  path.join(RULES_DIR, "security_rules.arch"),
  path.join(RULES_DIR, "scalability_rules.arch"),
];

async function bootstrap() {
  const engine = new ArchQLEngine();

  // Load and compile all .arch rule files at startup.
  // The engine logs warnings for any files with diagnostics but does not throw.
  await engine.loadRules(RULE_FILES);

  const app = createApp(engine);

  app.listen(PORT, () => {
    console.log(`[ArchiteX] Server running on http://localhost:${PORT}/api/v1`);
    console.log(`[ArchiteX] Engine ready: ${engine.isReady()}, rules loaded: ${engine.getLoadedRules().length}`);
  });
}

bootstrap().catch((err) => {
  console.error("[ArchiteX] Fatal startup error:", err);
  process.exit(1);
});