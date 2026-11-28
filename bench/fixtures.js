/**
 * Inputs for the benchmarks, built in memory so the repository carries no
 * binary fixtures. Each one is sized like a real document a user would scan:
 * a long web page, a report with pictures and tables, a slide deck, a
 * multi-page PDF.
 */

import { readFileSync } from "node:fs";
import { writeZip } from "../mcp-server/lib/zip.js";

const ROOT = new URL("..", import.meta.url);

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "base64",
);

/** The example page, repeated into a long page with headings, links and forms. */
export function largeHtml(copies = 20) {
  const page = readFileSync(new URL("example/index.html", ROOT), "utf8");
  const body = page.replace(/^[\s\S]*?<body[^>]*>/i, "").replace(/<\/body>[\s\S]*$/i, "");
  const extra = (i) =>
    `<section><h2>Section ${i}</h2><h4>Skipped level ${i}</h4>` +
    `<p><a href="/a/${i}">click here</a> <a href="/b/${i}"><img src="x.png" alt=""></a> ` +
    `<a href="/c/${i}" aria-label="Annual report ${i}">PDF</a></p>` +
    `<form><label for="q${i}">Search</label><input id="q${i}" type="search">` +
    `<input type="email" placeholder="Email ${i}"><select name="s${i}"><option>1</option></select>` +
    `<textarea aria-label="Comment ${i}"></textarea><input type="submit"></form></section>`;
  const parts = [];
  for (let i = 0; i < copies; i++) parts.push(body, extra(i));
  return `<!doctype html><html lang="en"><head><title>Long page</title></head><body>${parts.join("\n")}</body></html>`;
}

const entry = (name, data) => ({ name, method: 8, raw: Buffer.from(data), crc: 0, cSize: 0, uSize: 0 });
const stored = (name, data) => ({ name, method: 0, raw: Buffer.from(data), crc: 0, cSize: 0, uSize: 0 });

function zip(parts) {
  // writeZip computes CRCs and sizes for replaced parts, so mark them all replaced.
  return writeZip(parts, new Map(parts.map((p) => [p.name, p.raw])));
}

const CORE = (title) =>
  `<?xml version="1.0"?><cp:coreProperties xmlns:cp="cp" xmlns:dc="dc">` +
  `${title ? `<dc:title>${title}</dc:title>` : ""}</cp:coreProperties>`;

/** A Word report: headings (one skipped level), paragraphs, pictures with and without alt text, tables. */
export function wordFile({ paragraphs = 400, pictures = 40, tables = 20 } = {}) {
  const drawing = (id, descr) =>
    `<w:p><w:r><w:drawing><wp:inline><wp:docPr id="${id}" name="Picture ${id}"${descr ? ` descr="${descr}"` : ""}/>` +
    `<a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rId9"/></pic:blipFill></pic:pic>` +
    `</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  const heading = (level, text) =>
    `<w:p><w:pPr><w:pStyle w:val="Heading${level}"/></w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`;
  const para = (i) =>
    `<w:p><w:r><w:t>Paragraph ${i}: enrollment rose in every term, with the largest change in the spring.</w:t></w:r></w:p>`;
  const table = (i) =>
    `<w:tbl><w:tr>${i % 2 ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}<w:tc><w:p><w:r><w:t>Term</w:t></w:r></w:p></w:tc>` +
    `<w:tc><w:p><w:r><w:t>Count</w:t></w:r></w:p></w:tc></w:tr>` +
    `<w:tr><w:tc><w:p><w:r><w:t>Fall</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>${i}</w:t></w:r></w:p></w:tc></w:tr></w:tbl>`;
  const body = [heading(1, "Annual report")];
  for (let i = 0; i < paragraphs; i++) {
    if (i % 20 === 0) body.push(heading(i % 60 === 0 ? 3 : 2, `Part ${i}`));
    body.push(para(i));
    if (i % Math.ceil(paragraphs / pictures) === 0) body.push(drawing(i + 1, i % 3 ? "" : `Chart ${i}`));
    if (i % Math.ceil(paragraphs / tables) === 0) body.push(table(i));
  }
  const doc =
    `<?xml version="1.0"?><w:document xmlns:w="w" xmlns:wp="wp" xmlns:a="a" xmlns:pic="pic" xmlns:r="r">` +
    `<w:body>${body.join("")}</w:body></w:document>`;
  const rels = `<?xml version="1.0"?><Relationships><Relationship Id="rId9" Target="media/image1.png"/></Relationships>`;
  return zip([
    entry("[Content_Types].xml", "<Types/>"),
    entry("docProps/core.xml", CORE("")),
    entry("word/document.xml", doc),
    entry("word/styles.xml", "<w:styles/>"),
    entry("word/_rels/document.xml.rels", rels),
    stored("word/media/image1.png", PNG),
  ]);
}

/** A slide deck: some slides without a title, pictures with and without alt text. */
export function powerPointFile({ slides = 40 } = {}) {
  const parts = [entry("[Content_Types].xml", "<Types/>"), entry("docProps/core.xml", CORE("Quarterly review"))];
  parts.push(entry("ppt/presentation.xml", "<p:presentation/>"));
  for (let i = 1; i <= slides; i++) {
    const title = i % 4 ? `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr></p:sp>` : "";
    const pics = [1, 2, 3]
      .map((n) => `<p:pic><p:nvPicPr><p:cNvPr id="${n + 3}" name="Picture ${n}"${n === 1 ? ` descr="Logo"` : ""}/></p:nvPicPr></p:pic>`)
      .join("");
    parts.push(entry(`ppt/slides/slide${i}.xml`, `<?xml version="1.0"?><p:sld xmlns:p="p"><p:cSld><p:spTree>${title}${pics}</p:spTree></p:cSld></p:sld>`));
  }
  return zip(parts);
}

/** A workbook with default and descriptive sheet names. */
export function excelFile({ sheets = 30 } = {}) {
  const list = Array.from({ length: sheets }, (_, i) =>
    `<sheet name="${i % 2 ? `Sheet${i}` : `Budget ${i}`}" sheetId="${i + 1}"/>`).join("");
  return zip([
    entry("[Content_Types].xml", "<Types/>"),
    entry("docProps/core.xml", CORE("Budget")),
    entry("xl/workbook.xml", `<?xml version="1.0"?><workbook><sheets>${list}</sheets></workbook>`),
  ]);
}

/** A multi-page PDF, untagged, with text, fonts and a form. Large enough that parsing is the cost. */
export function pdfFile({ pages = 200 } = {}) {
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [] >> >>",
    `<< /Type /Pages /Count ${pages} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = "BT /F1 12 Tf 72 712 Td (Enrollment by term, fall and spring, with totals.) Tj ET\n".repeat(40);
  for (let i = 0; i < pages; i++) {
    objs.push(`<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 3 0 R >> >> /Contents ${objs.length + 2} 0 R >>`);
    objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  const body = objs.map((o, i) => `${i + 1} 0 obj\n${o}\nendobj\n`).join("");
  return Buffer.from(`%PDF-1.7\n${body}trailer\n<< /Root 1 0 R >>\n%%EOF\n`, "latin1");
}

/** Findings payloads from several specialists, overlapping the way a real audit's do. */
export function findingsPayloads({ skills = 6, perSkill = 60 } = {}) {
  const severities = ["critical", "serious", "moderate", "minor"];
  const rules = [
    ["ARIA-002", "4.1.2 A", "Dialog has no accessible name."],
    ["KBD-001", "2.1.2 A", "Focus is not trapped inside the open dialog."],
    ["CON-001", "1.4.3 AA", "Text contrast is below 4.5:1."],
    ["FORM-003", "3.3.2 A", "Input has no visible label."],
    ["IMG-001", "1.1.1 A", "Image has no text alternative."],
    ["HEAD-002", "1.3.1 A", "Heading level skipped."],
  ];
  const components = ["Modal", "Card", "Nav", "Footer", "Table", "Form"];
  return Array.from({ length: skills }, (_, s) => ({
    skill: `specialist-${s}`,
    scope: ["src/App.tsx", `src/part${s}.tsx`],
    findings: Array.from({ length: perSkill }, (_, i) => {
      const [rule, wcag, summary] = rules[(i + s) % rules.length];
      return {
        rule,
        wcag,
        severity: severities[(i * 7 + s) % severities.length],
        // Half the locations repeat across specialists, so deduplication has work to do.
        location: `src/${components[i % components.length]}.tsx:${i % 2 ? i : i + s * 1000}`,
        summary,
        fix: "Apply the fix the rule describes.",
        component: components[i % components.length],
        ...(i % 5 === 0 ? { confidence: "low" } : {}),
      };
    }),
    passed: [`Check ${s} passed`],
    notes: s % 2 ? [`Note from specialist ${s}.`] : [],
  }));
}
