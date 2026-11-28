/**
 * The MCP server's static web checks, called the way a client calls them:
 * through the server's tool dispatch, so argument validation is measured too.
 */

import { describe, test } from "vitest";
import { createServer } from "../mcp-server/server-core.js";
import { largeHtml } from "./fixtures.js";

const server = createServer();
const call = (name, args) => server._callTool({ name, arguments: args }, {});

const html = largeHtml();

// Text and background pairs from a typical design system, light and dark.
const pairs = [
  ["#767676", "#ffffff"], ["#1a1a1a", "#f5f5f5"], ["#0055cc", "#ffffff"], ["#ffffff", "#d93025"],
  ["#fff", "#000"], ["#9e9e9e", "#fafafa"], ["#e8eaed", "#202124"], ["#188038", "#e6f4ea"],
];

const passage =
  "Accessibility is about people. When a page is built well, a screen reader user can move by heading, " +
  "find the form they need, and fill it in without help. Plain words and short sentences help everyone, " +
  "including readers of a second language. ".repeat(40);

describe("web checks", () => {
  test("check_heading_structure on a long page", async ({ bench }) => {
    await bench("check_heading_structure on a long page", async () => {
      await call("check_heading_structure", { html });
    }).run();
  });

  test("check_link_text on a long page", async ({ bench }) => {
    await bench("check_link_text on a long page", async () => {
      await call("check_link_text", { html });
    }).run();
  });

  test("check_form_labels on a long page", async ({ bench }) => {
    await bench("check_form_labels on a long page", async () => {
      await call("check_form_labels", { html });
    }).run();
  });

  test("check_contrast on a palette", async ({ bench }) => {
    await bench("check_contrast on a palette", async () => {
      for (const [foreground, background] of pairs) await call("check_contrast", { foreground, background });
    }).run();
  });

  test("check_apca_contrast on a palette", async ({ bench }) => {
    await bench("check_apca_contrast on a palette", async () => {
      for (const [foreground, background] of pairs) await call("check_apca_contrast", { foreground, background });
    }).run();
  });

  test("check_color_blindness on a palette", async ({ bench }) => {
    await bench("check_color_blindness on a palette", async () => {
      await call("check_color_blindness", { colors: ["#d73027", "#fc8d59", "#fee08b", "#91cf60", "#1a9850", "#4575b4"] });
    }).run();
  });

  test("check_reading_level", async ({ bench }) => {
    await bench("check_reading_level", async () => {
      await call("check_reading_level", { text: passage });
    }).run();
  });
});
