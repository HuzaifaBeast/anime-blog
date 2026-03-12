// AniPulse — AI Blog Generator (100% FREE)
// OpenRouter free models + Groq + Pixabay + Pexels
// Cost: $0.00

const https  = require('https');
const http   = require('http');
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

const CONFIG = {
  OPENROUTER_KEY : process.env.OPENROUTER_API_KEY,
  GROQ_KEY       : process.env.GROQ_API_KEY,
  PIXABAY_KEY    : process.env.PIXABAY_API_KEY,   // pixabay.com/api/docs → free signup
  PEXELS_KEY     : process.env.PEXELS_API_KEY,    // pexels.com/api → free signup
  POSTS_FILE     : path.join(__dirname, '../js/posts.js'),
};

const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemini-2.0-flash-exp:free',
  'deepseek/deepseek-r1:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'openrouter/auto',
];
const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama3-70b-8192'];

const log   = msg => console.log(`[AniPulse] ${msg}`);
const slug  = str => str.toLowerCase().replace(/[^a-z0-9\s-]/g,'').trim().replace(/\s+/g,'-').slice(0,60);
const today = ()  => new Date().toISOString().slice(0,10);
const uid   = ()  => crypto.randomBytes(3).toString('hex');
const sleep = ms  => new Promise(r => setTimeout(r, ms));

function httpRequest(url, options={}, body=null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib    = parsed.protocol === 'https:' ? https : http;
    const req = lib.request({
      hostname: parsed.hostname,
      path    : parsed.pathname + parsed.search,
      method  : options.method || 'GET',
      headers : options.headers || {},
      timeout : 45000,
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end',  () => {
        try   { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error',   reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

// ══════════════════════════════════════════════
// STEP 1 — Trending Anime (Jikan/MAL — free)
// ══════════════════════════════════════════════
async function getTrending() {
  log('Fetching trending from MyAnimeList...');
  try {
    await sleep(300);
    const res = await httpRequest('https://api.jikan.moe/v4/top/anime?filter=airing&limit=10');
    if (res.status === 200 && res.body?.data?.length) {
      const list = res.body.data.slice(0,8).map(a => ({
        title   : a.title_english || a.title,
        score   : a.score || 8.0,
        members : a.members || 0,
        synopsis: (a.synopsis||'').slice(0,400),
        genre   : a.genres?.map(g=>g.name).join(', ') || 'Action',
        episodes: a.episodes || 12,
        studio  : a.studios?.[0]?.name || 'Unknown',
        year    : a.year || new Date().getFullYear(),
      }));
      log(`Got: ${list.slice(0,3).map(a=>a.title).join(', ')}...`);
      return list;
    }
  } catch(e) { log(`MAL error: ${e.message}`); }

  return [
    { title:'Solo Leveling', score:8.8, members:2500000, synopsis:'Weak hunter becomes worlds strongest.', genre:'Action, Fantasy', episodes:12, studio:'A-1 Pictures', year:2026 },
    { title:'Jujutsu Kaisen', score:8.7, members:2800000, synopsis:'Student fights cursed spirits.', genre:'Action, Horror', episodes:24, studio:'MAPPA', year:2026 },
  ];
}

// ══════════════════════════════════════════════
// STEP 2 — Pick Topic
// ══════════════════════════════════════════════
function pickTopic(list, custom=null) {
  if (custom) return { title:custom, synopsis:'', genre:'Anime', score:8.5, studio:'', year:new Date().getFullYear(), blogAngle:custom };
  const top = [...list].sort((a,b)=>(b.members||0)-(a.members||0))[0];
  const yr  = new Date().getFullYear();
  const angles = [
    `Why ${top.title} Is the Most Addictive Anime of ${yr}`,
    `${top.title} Complete Review: Is It Worth Your Time?`,
    `${top.title}: The Anime Everyone Is Talking About Right Now`,
    `${top.title} Explained: Story, Characters, and Why It Slaps`,
    `Is ${top.title} the Best ${top.genre?.split(',')[0]} Anime Right Now?`,
    `${top.title} Season Guide — Everything You Need to Know`,
  ];
  const angle = angles[new Date().getDay() % angles.length];
  log(`Topic: ${angle}`);
  return { ...top, blogAngle: angle };
}

// ══════════════════════════════════════════════
// STEP 3 — Generate Blog (Free AI)
// ══════════════════════════════════════════════
async function generateBlog(topic) {
  const prompt = `You are an expert anime blogger writing for AniPulse — a top English anime website.

Write a complete blog post about: "${topic.blogAngle || topic.title}"

Anime info:
- Title: ${topic.title}
- Genre: ${topic.genre}
- Score: ${topic.score}/10 on MyAnimeList
- Studio: ${topic.studio}
- Synopsis: ${topic.synopsis}

STRICT REQUIREMENTS:
1. Minimum 1500 words
2. First sentence = powerful hook (urgency or curiosity, not generic)
3. 5-6 H2 sections with engaging headings
4. Mention anime title naturally 6-8 times
5. Tone: passionate fan who writes well — opinionated, specific, real
6. Cover: plot (no spoilers), characters, animation quality, comparisons, who should watch
7. End: strong call to action — "watch it tonight" energy
8. NEVER write: "in conclusion", "in this article", "I hope you", filler phrases

Return ONLY valid JSON (absolutely no text outside the JSON):
{
  "title": "SEO title 55-65 chars with keyword",
  "excerpt": "Meta description 150-160 chars with keyword and curiosity",
  "category": "Reviews",
  "tags": ["${topic.title.toLowerCase().replace(/\s+/g,'-')}", "anime-review", "2026"],
  "readTime": 9,
  "body": "<p>Full blog HTML — minimum 1500 words, h2 headings, p tags</p>"
}`;

  if (CONFIG.OPENROUTER_KEY) {
    for (const model of FREE_MODELS) {
      try {
        log(`Trying OpenRouter: ${model}`);
        const res = await httpRequest(
          'https://openrouter.ai/api/v1/chat/completions',
          { method:'POST', headers:{
            'Content-Type' :'application/json',
            'Authorization':`Bearer ${CONFIG.OPENROUTER_KEY}`,
            'HTTP-Referer'  :'https://anipulse.com',
            'X-Title'       :'AniPulse',
          }},
          { model, max_tokens:4000, temperature:0.8, messages:[{role:'user',content:prompt}] }
        );
        if (res.status === 429) { log('Rate limited, waiting 12s...'); await sleep(12000); continue; }
        if (res.status !== 200) { log(`HTTP ${res.status}`); continue; }
        const parsed = parseJSON(res.body?.choices?.[0]?.message?.content || '');
        if (parsed) { log(`✅ Blog ready (${model})`); return parsed; }
      } catch(e) { log(`${model}: ${e.message}`); await sleep(1500); }
    }
  }

  if (CONFIG.GROQ_KEY) {
    for (const model of GROQ_MODELS) {
      try {
        log(`Trying Groq: ${model}`);
        const res = await httpRequest(
          'https://api.groq.com/openai/v1/chat/completions',
          { method:'POST', headers:{
            'Content-Type' :'application/json',
            'Authorization':`Bearer ${CONFIG.GROQ_KEY}`,
          }},
          { model, max_tokens:4000, temperature:0.8, messages:[{role:'user',content:prompt}] }
        );
        if (res.status !== 200) { log(`Groq ${res.status}`); continue; }
        const parsed = parseJSON(res.body?.choices?.[0]?.message?.content || '');
        if (parsed) { log(`✅ Blog ready (Groq/${model})`); return parsed; }
      } catch(e) { log(`Groq ${model}: ${e.message}`); }
    }
  }

  throw new Error('All AI providers failed. Check GitHub Secrets.');
}

function parseJSON(text) {
  if (!text) return null;
  const clean = text.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const p = JSON.parse(match[0]);
    return (p.title && p.body) ? p : null;
  } catch(e) { return null; }
}

// ══════════════════════════════════════════════
// STEP 4 — Images: Pixabay + Pexels mix
// ══════════════════════════════════════════════

// Pixabay — has anime illustrations, vector art, fan art style
// Free signup: pixabay.com/api/docs
async function searchPixabay(query) {
  if (!CONFIG.PIXABAY_KEY) return null;
  try {
    // Try anime art / illustration style
    const queries = [
      `${query} anime`,
      `${query} manga`,
      'anime wallpaper',
      'anime art',
      'japanese animation',
    ];
    for (const q of queries) {
      await sleep(200);
      const url = `https://pixabay.com/api/?key=${CONFIG.PIXABAY_KEY}&q=${encodeURIComponent(q)}&image_type=illustration&orientation=horizontal&min_width=800&per_page=10&safesearch=true`;
      const res = await httpRequest(url);
      if (res.status === 200 && res.body?.hits?.length > 0) {
        const pool = res.body.hits.slice(0, 5);
        const img  = pool[Math.floor(Math.random() * pool.length)];
        log(`✅ Pixabay image: "${q}"`);
        return img.webformatURL || img.largeImageURL;
      }
    }
    // Also try photos (cinematic, dark scenes)
    const photoUrl = `https://pixabay.com/api/?key=${CONFIG.PIXABAY_KEY}&q=${encodeURIComponent(query + ' fantasy')}&image_type=photo&orientation=horizontal&min_width=800&per_page=10&safesearch=true&category=backgrounds`;
    const photoRes = await httpRequest(photoUrl);
    if (photoRes.status === 200 && photoRes.body?.hits?.length > 0) {
      const img = photoRes.body.hits[0];
      log(`✅ Pixabay photo fallback`);
      return img.webformatURL;
    }
  } catch(e) { log(`Pixabay error: ${e.message}`); }
  return null;
}

// Pexels — high quality photos, cinematic dark fantasy
// Free signup: pexels.com/api
async function searchPexels(query) {
  if (!CONFIG.PEXELS_KEY) return null;
  try {
    const queries = [
      `${query} anime`,
      'anime fantasy dark',
      'japanese culture night',
      'fantasy warrior dark',
      'neon city night anime',
    ];
    for (const q of queries) {
      await sleep(200);
      const res = await httpRequest(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=10&orientation=landscape`,
        { headers: { 'Authorization': CONFIG.PEXELS_KEY } }
      );
      if (res.status === 200 && res.body?.photos?.length > 0) {
        const pool  = res.body.photos.slice(0, 5);
        const photo = pool[Math.floor(Math.random() * pool.length)];
        log(`✅ Pexels image: "${q}"`);
        return photo.src.large || photo.src.original;
      }
    }
  } catch(e) { log(`Pexels error: ${e.message}`); }
  return null;
}

async function getImage(topic) {
  // Alternate between Pixabay and Pexels daily for variety
  const usePixabayFirst = new Date().getDate() % 2 === 0;

  if (usePixabayFirst) {
    const img = await searchPixabay(topic.title) || await searchPexels(topic.title);
    if (img) return img;
  } else {
    const img = await searchPexels(topic.title) || await searchPixabay(topic.title);
    if (img) return img;
  }

  // Curated fallback pool — dark cinematic images that suit anime blogs
  log('Using curated fallback image');
  const fallbacks = [
    // Dark fantasy / cinematic (suit any anime blog post)
    'https://images.pexels.com/photos/1261728/pexels-photo-1261728.jpeg?w=800',
    'https://images.pexels.com/photos/3075993/pexels-photo-3075993.jpeg?w=800',
    'https://images.pexels.com/photos/2387793/pexels-photo-2387793.jpeg?w=800',
    'https://images.pexels.com/photos/1366957/pexels-photo-1366957.jpeg?w=800',
    'https://images.pexels.com/photos/924824/pexels-photo-924824.jpeg?w=800',
    'https://cdn.pixabay.com/photo/2022/01/11/17/18/anime-6930783_1280.jpg',
    'https://cdn.pixabay.com/photo/2016/11/22/19/15/anime-1850646_1280.jpg',
    'https://cdn.pixabay.com/photo/2020/05/12/15/09/anime-5163498_1280.jpg',
    'https://cdn.pixabay.com/photo/2017/08/30/01/05/milky-way-2695569_1280.jpg',
    'https://cdn.pixabay.com/photo/2021/08/25/20/42/field-6574455_1280.jpg',
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

// ══════════════════════════════════════════════
// STEP 5 — Save to posts.js
// ══════════════════════════════════════════════
function saveToPosts(post) {
  log('Writing to posts.js...');
  let content  = fs.readFileSync(CONFIG.POSTS_FILE, 'utf8');
  const marker = 'const POSTS = [';
  const idx    = content.indexOf(marker);
  if (idx === -1) throw new Error('POSTS array not found in posts.js');

  const safeBody = post.body.replace(/`/g,"'").replace(/\${/g,'\\${');
  const entry = `
  {
    id: ${Date.now()},
    slug: "${post.slug}",
    title: ${JSON.stringify(post.title)},
    excerpt: ${JSON.stringify(post.excerpt)},
    category: ${JSON.stringify(post.category)},
    tags: ${JSON.stringify(post.tags)},
    date: "${post.date}",
    readTime: ${post.readTime || 8},
    image: ${JSON.stringify(post.image)},
    featured: false,
    body: \`${safeBody}\`
  },`;

  const updated = content.slice(0, idx + marker.length) + entry + content.slice(idx + marker.length);
  fs.writeFileSync(CONFIG.POSTS_FILE, updated, 'utf8');
  log('✅ posts.js updated');
}

// ══════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════
async function main() {
  const customTopic = process.argv[2] || null;

  log('══════════════════════════════════');
  log('AniPulse Auto-Blog  |  Cost: $0');
  log(`Date: ${today()}`);
  log('══════════════════════════════════');

  if (!CONFIG.OPENROUTER_KEY && !CONFIG.GROQ_KEY) {
    throw new Error(
      'No AI key!\n' +
      'Add to GitHub Secrets:\n' +
      '  OPENROUTER_API_KEY → openrouter.ai (free)\n' +
      '  GROQ_API_KEY       → console.groq.com (free)'
    );
  }

  const trending = await getTrending();
  const topic    = pickTopic(trending, customTopic);
  const blog     = await generateBlog(topic);
  const image    = await getImage(topic);

  const post = {
    slug    : slug(blog.title) + '-' + uid(),
    title   : blog.title,
    excerpt : blog.excerpt,
    category: blog.category || 'Reviews',
    tags    : blog.tags     || [topic.title.toLowerCase(), 'anime', '2026'],
    date    : today(),
    readTime: blog.readTime || 8,
    image,
    body    : blog.body,
  };

  saveToPosts(post);

  fs.writeFileSync(
    path.join(__dirname, '../last_generated.json'),
    JSON.stringify({ title: post.title, slug: post.slug, date: today(), cost: '$0.00' }, null, 2)
  );

  log('');
  log(`✅ DONE  —  $0 spent`);
  log(`📝 ${post.title}`);
  log(`🖼️  ${post.image.slice(0,60)}...`);
}

main().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
