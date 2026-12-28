const BASE = process.env.SUPABASE_URL ||
  'https://xcdbglfngfcmjsgkwntd.supabase.co';

const { turn } = require('../news-intro-lines.js');
const { whoIs, can, samePassword } = require('./_konto');

// Utan inloggning lämnas bara helt nya nyheter ut: huvudsidan använder dem för att
// visa Breaking News på alla skärmar. Hela arkivet kräver ett eget inlogg (admin, August
// eller Jonatan) eller redaktionens gamla lösenord.
// latest=1 ger den senast visade nyheten till startsidan och kräver ett eget inlogg.
const LIVE_WINDOW_MS = 5 * 60 * 1000;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.SUPABASE_SECRET_KEY;

  if (!key) {
    return res.status(503).json({ error: 'Servern saknar konfiguration' });
  }

  // Vilken inspelad replik Niklas eller Glenn säger före en viss nyhet. Lämnar bara ut replikens nyckel.
  if (req.query.intro !== undefined) {
    const id = String(req.query.intro);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Ogiltigt id' });
    try {
      const get = async (path, body) => {
        const r = await fetch(BASE + path, {
          headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          ...(body ? { method: 'POST', body: JSON.stringify(body) } : {})
        });
        if (!r.ok) throw new Error('Supabase HTTP ' + r.status);
        return r.json();
      };
      const [shown, files] = await Promise.all([
        get('/rest/v1/babyboys_news_shown?select=news_id&order=shown_at.asc,id.asc'),
        get('/storage/v1/object/list/babyboys-voices', { prefix: 'ai-nyheter/', limit: 200 })
      ]);
      const n = shown.findIndex(row => row.news_id === id) + 1;
      const line = n ? turn(n, files.map(f => String(f.name || '').replace(/\.mp3$/, ''))) : null;
      return res.status(200).json({ key: line ? line.key : null });
    } catch (error) {
      console.error('Breaking News intro:', error.message);
      return res.status(500).json({ error: 'Repliken kunde inte väljas' });
    }
  }

  const supplied = req.headers['x-newsroom-password'];
  const secret = process.env.BREAKING_NEWS_PASSWORD;
  const latestOnly = req.query.latest === '1';
  const liveOnly = !latestOnly && req.query.live === '1';

  if (!liveOnly) {
    const byPassword = !latestOnly && samePassword(secret, supplied);
    const allowed = byPassword || can(await whoIs(req).catch(() => null), 'news');
    if (!allowed) {
      return res.status(401).json({ error: latestOnly || req.headers.authorization ? 'Logga in igen' : 'Fel lösenord' });
    }
  }

  const page = latestOnly || liveOnly ? 0 : Number(req.query.page ?? 0);

  if (!Number.isSafeInteger(page) || page < 0 || page > 10000) {
    return res.status(400).json({ error: 'Ogiltigt sidnummer' });
  }

  const headers = {
    apikey: key,
    Authorization: 'Bearer ' + key
  };

  async function read(path, options = {}) {
    const response = await fetch(BASE + path, {
      ...options,
      headers: { ...headers, ...options.headers }
    });

    if (!response.ok) {
      throw new Error('Supabase HTTP ' + response.status);
    }

    return response.json();
  }

  try {
    const limit = latestOnly ? 1 : 20;
    const offset = page * limit;

    // Endast artiklar som redan har visats.
    const shown = await read(
      '/rest/v1/babyboys_news_shown' +
      '?select=news_id,shown_at' +
      (liveOnly
        ? '&shown_at=gte.' + encodeURIComponent(new Date(Date.now() - LIVE_WINDOW_MS).toISOString())
        : '') +
      '&order=shown_at.desc' +
      '&limit=' + (limit + 1) +
      '&offset=' + offset
    );

    const hasMore = shown.length > limit;
    const visible = shown.slice(0, limit);

    const ids = [...new Set(
      visible.map(row => row.news_id).filter(id =>
        /^[0-9a-f-]{36}$/i.test(String(id))
      )
    )];

    if (!ids.length) {
      return res.status(200).json({
        articles: [],
        hasMore: false
      });
    }

    const articles = await read(
      '/rest/v1/babyboys_news' +
      '?select=id,headline,article,image_path,source' +
      '&is_active=eq.true' + // avaktivera en artikel i Supabase för att dölja den utan att radera
      '&id=in.(' + ids.join(',') + ')'
    );

    const byId = new Map(articles.map(a => [a.id, a]));

    const result = await Promise.all(
      visible.map(async row => {
        const item = byId.get(row.news_id);
        if (!item) return null;

        let imageUrl = /^site:ai\/news\/[a-z0-9-]+\.webp$/.test(String(item.image_path || ''))
          ? '/' + item.image_path.slice(5)
          : null;

        if (
          item.image_path && !imageUrl &&
          /^news\/[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(item.image_path)
        ) {
          const signed = await read(
            '/storage/v1/object/sign/babyboys-news/' +
            item.image_path,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ expiresIn: 600 })
            }
          );

          if (signed.signedURL) {
            const path = signed.signedURL;
            imageUrl = new URL(
              path.startsWith('/storage/v1/')
                ? path
                : '/storage/v1' +
                  (path.startsWith('/') ? '' : '/') + path,
              BASE
            ).toString();
          }
        }

        return {
          id: item.id,
          headline: item.headline,
          article: item.article,
          imageUrl,
          source: item.source || 'redaktionen',
          publishedAt: row.shown_at
        };
      })
    );

    return res.status(200).json({
      articles: result.filter(Boolean),
      hasMore
    });

  } catch (error) {
    console.error('Breaking News archive:', error.message);

    return res.status(500).json({
      error: 'Nyhetsarkivet kunde inte hämtas'
    });
  }
};
