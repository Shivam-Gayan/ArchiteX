/**
 * @deprecated
 *
 * ⚠️  THIS FILE IS DEAD CODE — DO NOT USE OR IMPORT FROM THIS DIRECTORY.
 *
 * This entire `src/interfaces/http/` directory is an orphaned first draft.
 * It is NOT wired to `server.ts` and has NO runtime effect.
 *
 * The production API layer lives in:
 *   src/api/routes/api.routes.ts        ← router (used by server.ts)
 *   src/api/controllers/               ← all controllers with engine integration
 *   src/api/middleware/errorHandler.ts  ← 400 / 500 handlers
 *   src/api/dto/                        ← typed response shapes
 *
 * The production rule category data lives in:
 *   src/shared/ruleCategories.ts        ← RULE_CATEGORIES, isValidRuleCategory()
 *
 * Rule categories (ApiContract.md §4 RuleCategory enum):
 *   "security" | "availability" | "performance" | "scalability"
 *
 * See also: ArchQL_v3_2.md §24 for the full catalogue of detectable
 * anti-patterns organised by category.
 */

// Re-export from the canonical shared module so any accidental import
// still resolves to correct values rather than causing a build error.
export {
  RULE_CATEGORIES,
  RULE_CATEGORY_SET,
  isValidRuleCategory,
} from "../../../shared/ruleCategories";

export type { RuleCategory } from "../../../shared/ruleCategories";
