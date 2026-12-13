import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { voidSvelte } from "@void/svelte/plugin";

export default defineConfig({
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      "**/dist/**",
      "**/.void/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
    ],
    overrides: [
      {
        "files": [
          "**/*.svelte"
        ],
        "rules": {
          "no-undef": "off",
          "prefer-const": "off"
        }
      }
    ],
  },
  plugins: [voidPlugin(), voidSvelte()],
});
