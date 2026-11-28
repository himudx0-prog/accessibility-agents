import { defineConfig } from "vitest/config";
import codspeedPlugin from "@codspeed/vitest-plugin";

// Only used by `npm run bench`. The tests run with node --test.
export default defineConfig({
  plugins: [codspeedPlugin()],
  test: {
    benchmark: {
      include: ["bench/**/*.bench.js"],
    },
  },
});
