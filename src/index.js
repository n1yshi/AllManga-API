import { AllmangaProvider } from './provider.js';

const provider = new AllmangaProvider();

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300"
    }
  });
}

function matchRoute(pathname) {
  let m = pathname.match(/^\/search\/?$/);
  if (m) return { handler: "search" };
  m = pathname.match(/^\/anime\/(\d+)\/episodes\/?$/);
  if (m) return { handler: "episodes", anilistId: m[1] };
  m = pathname.match(/^\/anime\/(\d+)\/(\d+)\/(sub|dub)\/?$/);
  if (m) return { handler: "watch", anilistId: m[1], audio: m[3], ep: m[2] };
  m = pathname.match(/^\/anime\/(\d+)\/info\/?$/);
  if (m) return { handler: "info", anilistId: m[1] };
  return null;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "*"
        }
      });
    }

    const route = matchRoute(url.pathname);

    if (!route) {
      return json({
        error: "Not found",
        routes: [
          "GET /search?q=one+piece",
          "GET /anime/:anilistId/episodes",
          "GET /anime/:anilistId/:ep/:audio",
          "GET /anime/:anilistId/info"
        ]
      }, 404);
    }

    try {
      if (route.handler === "search") {
        const q = url.searchParams.get("q");
        if (!q) return json({ error: "Missing ?q= query parameter" }, 400);
        const data = await provider.search(q);
        return json({ results: data });
      }

      if (route.handler === "episodes") {
        const data = await provider.getEpisodes(route.anilistId);
        return json(data);
      }

      if (route.handler === "watch") {
        const data = await provider.getStreams(route.anilistId, route.ep, route.audio);
        return json(data);
      }

      if (route.handler === "info") {
        const data = await provider.getInfo(route.anilistId);
        return json(data);
      }
    } catch (err) {
      return json({ error: err.message, stack: err.stack }, 500);
    }
  }
};
