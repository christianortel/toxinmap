// OpenNext adapter config for deploying this Next.js app to Cloudflare Workers.
// Default config (no ISR queue / tag cache) is enough to build and deploy.
// See https://opennext.js.org/cloudflare
//
// Without DATABASE_URL, the public explorer reads the versioned snapshot
// from the ASSETS binding. See docs/SNAPSHOT.md for refresh instructions.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
