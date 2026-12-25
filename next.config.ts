/**
 * @file Next.js configuration.
 *
 * Tailwind CSS 4 is compiled by its Turbopack loader, and Serwist builds the service worker. Vue's build
 * flags, which the editor's interface needs, are defined here. The security headers that never change are
 * sent from here so they reach every response, including static files.
 */

import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The editor's built-in interface is written with Vue, whose bundler build expects these flags to be
  // defined at build time. Left undefined it logs a warning and keeps code for features the app does
  // not use. The options API stays on because Vue's own default has it on and the editor's
  // components may rely on it, while the two debugging aids are switched off.
  compiler: {
    define: {
      __VUE_OPTIONS_API__: true,
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Adds the headers every response carries.
   * @returns The header rules.
   */
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        {
          key: "Permissions-Policy",
          value: "camera=(self), microphone=(), geolocation=(), payment=()",
        },
      ],
    },
  ],
};

export default withSerwist(nextConfig);
