# Allmanga API

JS provider for AllManga/AllAnime streams with search, episode listing, and stream extraction.

## Run as HTTP Server

### Node 18+

```bash
node -e "
import index from './src/index.js';
import { createServer } from 'http';
const server = createServer((req, res) => {
  const url = 'http://' + (req.headers.host || 'localhost:8787') + req.url;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach(x => headers.append(k, x));
    else headers.set(k, v);
  }
  const request = new Request(url, { method: req.method, headers });
  index.fetch(request).then(r => {
    r.headers.forEach((v, k) => res.setHeader(k, v));
    res.writeHead(r.status);
    r.text().then(b => res.end(b));
  });
});
server.listen(8787, () => console.log('http://localhost:8787'));
"
```

### Cloudflare Workers

```bash
npx wrangler dev src/index.js --port 8787
```

### Bun

```bash
bun run --http 8787 src/index.js
```

## Use as Provider (in your own project)

```js
import { AllmangaProvider } from './src/provider.js';

const p = new AllmangaProvider();

const results = await p.search('One Piece');
const episodes = await p.getEpisodes(21);
const streams = await p.getStreams(21, 1, 'sub');
const info = await p.getInfo(21);
```

## HTTP Endpoints

```bash
curl "http://localhost:8787/search?q=one+piece"
curl "http://localhost:8787/anime/21/episodes"
curl "http://localhost:8787/anime/21/1/sub"
curl "http://localhost:8787/anime/21/1/dub"
curl "http://localhost:8787/anime/21/info"
```

All responses are JSON with `Access-Control-Allow-Origin: *`.

## Provider Methods

```
.search(query)           -> [{ slug, title, titles: { en, jp }, year, type, thumbnail, url }]
.getEpisodes(anilistId)  -> { meta: { anilistId, allAnimeId, title }, episodes: { sub: [...], dub: [...] } }
.getStreams(anilistId, ep, audio) -> { anilistId, allAnimeId, episode, audio, intro, outro, streams }
.getInfo(anilistId)      -> { mappings: { id, malId, kitsuId, tmdbId, tvdbId, imdbId, franchise, ... } }
```

- **search** queries AllAnime directly (~0.4s)
- **getEpisodes** fetches from AniZip + sub/dub status from AllAnime (~1.5s)
- **getStreams** returns HLS/MP4 sources with extracted URLs, intro/outro skip timing (~6s, depends on embed site responsiveness)
- **getInfo** returns cross-site ID mappings (MyAnimeList, Kitsu, TMDB, TVDB, IMDB) and franchise relations (~0.5s)

Response times can vary. The provider scrapes multiple third-party sites (AllAnime, AniZip, mp4upload, streamsb, etc.) with a 5s timeout per external request. Slow or unresponsive embed servers will delay the response until their timeout expires.
