/**
 * Turning specialists' findings into the audit report, and the edit gate's
 * reading of shell commands, which runs on every tool call in a session.
 */

import { describe, test } from "vitest";
import { mergeFindings } from "../skills/a11y-core/scripts/merge-findings.mjs";
import { renderReport } from "../skills/a11y-core/scripts/render-report.mjs";
import { shellWriteTargets } from "../hooks/guard.mjs";
import { findingsPayloads } from "./fixtures.js";

const payloads = findingsPayloads();
const merged = mergeFindings(payloads);

describe("findings report", () => {
  test("mergeFindings across six specialists", async ({ bench }) => {
    await bench("mergeFindings across six specialists", () => {
      mergeFindings(payloads);
    }).run();
  });

  test("renderReport web template", async ({ bench }) => {
    await bench("renderReport web template", () => {
      renderReport({ merged, template: "web", scope: merged.scope, previous: null, toolVersions: "bench", configs: [] });
    }).run();
  });
});

const commands = [
  "npm run build > build.log 2>&1",
  "echo '<button>Save</button>' >> src/components/Save.tsx",
  "cat <<'EOF' > src/pages/index.html\n<h1>Home</h1>\nEOF",
  "sed -i 's/div role=\"button\"/button/' src/App.jsx && git diff",
  "cp templates/base.ejs views/layout.ejs; mv old.css styles/site.css",
  "git status && git log --oneline -5 | head -3",
  "Set-Content -Path src/App.vue -Value $html",
  "python -c \"open('templates/page.jinja', 'w').write(t)\"",
  "find . -name '*.md' | xargs grep -l TODO | tee todo.txt",
  "node scripts/verify.mjs --json > verify-report.json || true",
];

describe("edit gate", () => {
  test("shellWriteTargets on typical commands", async ({ bench }) => {
    await bench("shellWriteTargets on typical commands", () => {
      for (const c of commands) shellWriteTargets(c);
    }).run();
  });
});
