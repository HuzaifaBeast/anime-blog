# 🤖 AniPulse Auto-Blog — FREE Setup (15 minutes)

## Cost Breakdown
| Service       | What it does           | Cost    |
|---------------|------------------------|---------|
| OpenRouter    | AI blog writing        | FREE    |
| Groq          | AI blog writing        | FREE    |
| Unsplash      | Images                 | FREE    |
| Jikan/MAL     | Trending anime data    | FREE    |
| GitHub Actions| Daily automation       | FREE    |
| **TOTAL**     |                        | **$0**  |

---

## Step 1 — Get Free API Keys (10 min)

### A) OpenRouter — MAIN AI (Best Quality)
1. openrouter.ai → Sign Up (no credit card)
2. API Keys → Create Key
3. Copy key (starts with sk-or-)
> Uses: Llama 3.3 70B, Gemini Flash, DeepSeek — all free
> Limit: 200 requests/day (more than enough for 1 post/day)

### B) Groq — BACKUP AI (Fastest)
1. console.groq.com → Sign Up (free)
2. API Keys → Create New Key
3. Copy key (starts with gsk_)
> Used automatically if OpenRouter fails
> Limit: 14,400 tokens/minute — very generous

### C) Unsplash — Images (Free)
1. unsplash.com/developers → Your Apps → New Application
2. Fill form (any project name/description)
3. Copy "Access Key"
> Limit: 50 requests/hour (more than enough)

---

## Step 2 — GitHub Setup (5 min)

### Upload your files:
```
Your GitHub repo structure:
anipulse-blog/
├── index.html
├── js/posts.js
├── scripts/generate_blog.js
├── .github/workflows/daily_blog.yml
└── last_generated.json  ← auto-created
```

### Add Secrets (repo → Settings → Secrets → Actions):

| Secret Name          | Where to get it          | Required? |
|---------------------|--------------------------|-----------|
| OPENROUTER_API_KEY  | openrouter.ai            | YES       |
| GROQ_API_KEY        | console.groq.com         | Backup    |
| UNSPLASH_ACCESS_KEY | unsplash.com/developers  | YES       |
| FTP_SERVER          | ftp.yourdomain.com       | YES       |
| FTP_USERNAME        | cPanel username          | YES       |
| FTP_PASSWORD        | cPanel password          | YES       |
| FTP_REMOTE_DIR      | /public_html/            | YES       |

---

## Step 3 — Test It (2 min)

Go to GitHub → Actions → Daily AI Blog Generator → Run workflow

Leave topic empty = auto picks trending anime
OR type: "Best romance anime 2026" for custom topic

Watch the logs — should complete in 2-3 minutes.

---

## Daily Schedule

Runs automatically every day at 2 PM Pakistan time (9 AM UTC).
You can also trigger manually anytime from GitHub Actions tab.

---

## Troubleshooting

**"No AI key found"**
→ Check secret names match exactly (caps sensitive)

**"All AI providers failed"**
→ OpenRouter free tier might be at daily limit (200/day)
→ Add GROQ_API_KEY as backup

**"POSTS array not found"**
→ Make sure js/posts.js has `const POSTS = [` exactly

**FTP fails**
→ Test credentials in FileZilla first
→ FTP_REMOTE_DIR is usually /public_html/ on Hostinger/GoDaddy

---

## How to Run Locally (test on your PC)

```cmd
set OPENROUTER_API_KEY=sk-or-your-key
set UNSPLASH_ACCESS_KEY=your-unsplash-key
node scripts/generate_blog.js
```

Or with custom topic:
```cmd
node scripts/generate_blog.js "Solo Leveling Season 2 Full Review"
```
