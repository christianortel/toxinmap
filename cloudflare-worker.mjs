import app from "./.open-next/worker.js";
export * from "./.open-next/worker.js";

// Keep Cloudflare from adding an analytics beacon to the HTML. The site's
// policy intentionally permits only its own scripts. Retain Next's existing
// cache controls, including any private or no-store directives.
const handler = {
  async fetch(request, env, ctx) {
    const response = await app.fetch(request, env, ctx);
    if (!response.headers.get("content-type")?.startsWith("text/html")) {
      return response;
    }
    const result = new Response(response.body, response);
    result.headers.append("Cache-Control", "no-transform");
    return result;
  },
};

export default handler;
