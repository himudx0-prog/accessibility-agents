/**
 * The document scanners and the alt text round trip, on documents sized like
 * the ones users send: a Word report with pictures and tables, a slide deck, a
 * workbook, a long PDF, and this repository's changelog.
 *
 * The scanners are called directly on the bytes. Their MCP tools also read the
 * file and look for a config file in every parent directory; that is file
 * system work, which CPU simulation does not measure, so it is left out.
 */

import { describe, test } from "vitest";
import { readFileSync } from "node:fs";
import { createServer, scanOfficeDocument, scanPdf } from "../mcp-server/server-core.js";
import { scanMarkdown } from "../mcp-server/tools/markdown-tools.js";
import { excelFile, pdfFile, powerPointFile, wordFile } from "./fixtures.js";

const server = createServer();
const call = (name, args) => server._callTool({ name, arguments: args }, {});

const config = { disabledRules: [], severityFilter: ["error", "warning", "tip"] };
const docx = wordFile();
const pptx = powerPointFile();
const xlsx = excelFile();
const pdf = pdfFile();
const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");

const word = docx.toString("base64");
const alts = Object.fromEntries(
  Array.from({ length: 40 }, (_, i) => [`docx:${i + 1}`, `Chart ${i}: enrollment by term, fall above spring`]),
);

describe("document scans", () => {
  test("scanOfficeDocument docx", async ({ bench }) => {
    await bench("scanOfficeDocument docx", () => {
      scanOfficeDocument(docx, ".docx", config);
    }).run();
  });

  test("scanOfficeDocument pptx", async ({ bench }) => {
    await bench("scanOfficeDocument pptx", () => {
      scanOfficeDocument(pptx, ".pptx", config);
    }).run();
  });

  test("scanOfficeDocument xlsx", async ({ bench }) => {
    await bench("scanOfficeDocument xlsx", () => {
      scanOfficeDocument(xlsx, ".xlsx", config);
    }).run();
  });

  test("scanPdf", async ({ bench }) => {
    await bench("scanPdf", () => {
      scanPdf(pdf, config);
    }).run();
  });

  test("scanMarkdown CHANGELOG.md", async ({ bench }) => {
    await bench("scanMarkdown CHANGELOG.md", () => {
      scanMarkdown(changelog, config);
    }).run();
  });
});

describe("document alt text", () => {
  test("extract_document_images docx", async ({ bench }) => {
    await bench("extract_document_images docx", async () => {
      await call("extract_document_images", { filename: "report.docx", content_base64: word });
    }).run();
  });

  test("write_document_alt_text docx", async ({ bench }) => {
    await bench("write_document_alt_text docx", async () => {
      await call("write_document_alt_text", { filename: "report.docx", content_base64: word, alts });
    }).run();
  });
});
