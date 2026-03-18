# 💊 Truth Serum

*The internet's first universal antidote to digital bullsh*t*

---

## 🎯 The Problem (MARKETING)

Let's be honest. Every time you open LinkedIn, X (Twitter), or Instagram, you're bombarded by:

- People celebrating "exciting news!" that is literally just them posting "I'm still employed!"
- Founders who "pivoted" (fired everyone)
- "Thought leaders" who read one article and suddenly have "deep insights"
- The eternal "Good morning! ☕" crew with their motivational sunrise pics
- humble brags disguised as "journey updates"
- Corporate buzzwords that mean absolutely nothing

It's exhausting. It's虚假. And frankly, it's making the internet unusable.

**That's where Truth Serum comes in.**

We're building the world's first universal BS detection system that works everywhere:
- 📱 LinkedIn (Phase 1 - MVP live!)
- 🐦 X / Twitter (Coming Soon)
- 📸 Instagram (Coming Soon)
- 📰 News Websites (Roadmap)
- 📝 Blog Posts (Roadmap)
- 🌐 The Entire Internet (Dream)

### Vision

> *A world where what you see is what you get. Where "disrupted" means you broke something. Where "hustle" means you're scared. Where "excited announcement" means they need validation.*

We're not just building a chrome extension. We're building **a movement**. A **cultural shift**. The **digital truth revolution**.

*Sky is the limit. Bullshit is the enemy.*

---

## ⚙️ What It Does (MARKETING)

Truth Serum uses AI (Google Gemini, because we're fancy) to translate internet speak into plain English. But we don't stop there - we offer multiple **flavors** of truth:

| Flavor | What It Does | Example |
|--------|--------------|---------|
| **Plain English** | Just the facts, ma'am | "Excited to share I'm looking for new opportunities!" → "I got fired and need a job" |
| **Funny** | Comedy gold, served fresh | → "My LinkedIn algorithm just realized I'm mediocrity" |
| **Angry** | For those who've had enough | → "Another week, another person pretending to work" |
| **Sarcastic** | For the chronically online | → "Wow, another motivational quote. I almost felt something" |
| **Gen Z** | No cap, this is fire | → "fr fr this is giving unemployed era" |
| **Boomer** | Back in my day... | → "Kids these days and their LinkedIn nonsense" |
| **Elon** | 🚀🔭 Mars or something | → "This will either change everything or nothing" |
| **Hacker** | 01001001 00100000 | → "Executable BS detected. Initiating truth protocol." |
| **In Front of Dad** | Honest, simple | → "I'm trying to figure out what to do with my career" |
| **Different Perspective** | Flip the script | → From an employer's POV: "We need someone who won't quit in 6 months" |

### Current Features

✅ **Auto-translate** - Instantly convert BS to truth on any LinkedIn post
✅ **Translation Modes** - Always On / Hover / Click / Off
✅ **Keyboard Shortcut** - `Ctrl+Shift+T` to toggle (or `Cmd+Shift+T` on Mac)
✅ **Translation Stats** - Track how much truth you've consumed
✅ **Dark Mode Popup** - Easy on the eyes, harsh on the BS

### Coming Soon

🚀 **Remove the "Good Morning" Crew** - Auto-blur or hide those coffee-mug sunrise selfies
🚀 **X/Twitter Support** - Because one platform's BS is another platform's pain
🚀 **Instagram Stories Filter** - No more "taking a break to find myself" posts
🚀 **News Site Integration** - "Breaking News!" → "We need clicks"
🚀 **Batch Mode** - Translate entire feeds at once
🚀 **Custom Prompts** - Create your own BS translation styles

---

## 🛠️ How It Works (DEVELOPMENT)

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Chrome Extension                       │
├─────────────┬──────────────────────┬────────────────────────┤
│  content.js │     background.js    │       popup.html      │
│   (injected)│   (service worker)   │     (UI, settings)   │
└──────┬──────┴─────────┬────────────┴─────────┬─────────────┘
       │                │                       │
       ▼                ▼                       ▼
   DOM Walker      Gemini API              Storage
   Post Detection  Translation             Settings
   Text Replace    Presets                 Stats
```

### Core Components

#### 1. `content.js` - The Frontlines
- Injected into LinkedIn pages
- Uses XPath selectors (brutal but effective) to find posts
- Fallback to CSS selectors when LinkedIn changes their DOM (which is often)
- MutationObserver to catch lazy-loaded posts
- Three modes:
  - `always` - Instant translation (aggressive)
  - `hover` - Translate on mouseover (polite)
  - `click` - Translate on click (lazy)

#### 2. `background.js` - The Brain
- Service worker that handles API calls
- Stores presets (translation styles)
- Talks to Gemini API
- Tracks stats (translation count)

#### 3. `popup.html` / `popup.js` - The Control Center
- Toggle translation on/off
- Choose translation style
- Set API key (you need your own Gemini key - sorry, we can't pay for everyone's API)
- View stats (bragging rights)

### Technical Details

- **Manifest**: V3 (Chrome's latest, greatest, most annoying API)
- **Storage**: `chrome.storage.local` for settings
- **API**: Google Gemini (uses their new model naming convention, so that's fun)
- **No server needed** - Runs entirely client-side

### Setup

```bash
# Clone (or download this repo)
git clone https://github.com/yourusername/truth-serum.git

# Open Chrome
# Go to chrome://extensions/

# Enable "Developer mode" (top right, you can't miss it)
# Click "Load unpacked"
# Select the truth-serum folder

# Get a Gemini API key:
# 1. Go to https://makersuite.google.com/app/apikey
# 2. Create a key
# 3. Paste it in the extension popup
# 4. Click "Save" (not "Test" unless you want to spend API credits)
```

### API Key Warning

⚠️ **IMPORTANT**: This extension uses your own Google Gemini API key. The API has a free tier, but if you go viral (please don't), you might get charged. Keep an eye on your usage at https://console.cloud.google.com/

---

## 📊 Stats

As of today, we've translated approximately **0 posts** (you're the first user!).

If you're the developer checking these numbers:
- `translation_stats` = total translated
- `scanned_count` = posts seen (includes the ones we were too lazy to translate)

---

## 🤝 Contributing

Found a bug? LinkedIn changed their DOM again? Want to add support for X?

**We welcome contributions!**

1. Fork it
2. Break it
3. Fix it
4. PR it
5. We'll probably merge it

### Known Issues

- LinkedIn's DOM is a nightmare (not our problem, but it affects us)
- XPath selectors break frequently (we patch weekly, LinkedIn breaks daily)
- Sometimes the API returns weird stuff (Gemini is still learning)
- The "Always On" mode might get you fired if your boss is watching

### Roadmap

- [x] MVP - LinkedIn support
- [ ] X/Twitter support
- [ ] Instagram support
- [ ] News site support
- [ ] Blog post support
- [ ] Auto-hide "Good Morning" posts
- [ ] Export translated posts
- [ ] Share translated posts (for maximum embarrassment)
- [ ] Browser extension for other browsers (Firefox, Safari)
- [ ] Mobile app (because suffering on the go)
- [ ] AI-powered "Reply Generator" - respond to BS with more BS

---

## 📜 License

MIT. Use it, abuse it, make it yours.

---

## 💬 The Fine Print

**Disclaimer**: Truth Serum is for entertainment purposes only. We are not responsible if you:
- Get fired for laughing at translated posts in a meeting
- Accidentally send a "funny" translation to your boss
- Realize your own posts are BS (they probably are, we're sorry)
- Use this to actually understand things (novel concept)

**Philosophy**: The internet was better when people said what they meant. This extension is our small contribution to that vision.

*One truth at a time. One post at a time. One broken LinkedIn DOM selector at a time.*

---

<p align="center">
  <b>Made with 💊 and excessive amounts of caffeine</b><br>
  <sub>Truth Serum: Because someone has to call BS</sub>
</p>