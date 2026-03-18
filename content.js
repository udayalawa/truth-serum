// LinkedIn BS Translator - Content Script
console.log('%c[LinkedInBS] Content script loaded v1.3', 'background: #22c55e; color: #000; padding: 4px 8px; border-radius: 4px;');
console.log('[LinkedInBS] URL:', window.location.href);

const API_KEY_ID = 'gemini_api_key';
const PRESET_ID = 'translation_preset';
const MODE_ID = 'translation_mode';
const ENABLED_ID = 'translation_enabled';
const STATS_ID = 'translation_stats';
const SCANNED_ID = 'scanned_count';

let processedPosts = new Map();
let isProcessing = false;
let currentPreset = 'plain';
let currentMode = 'always';
let isEnabled = true;
let apiKeyLoaded = false;

console.log('[LinkedInBS] Vars initialized');

// ============ STORAGE ============
async function loadSettings() {
  console.log('[LinkedInBS] >>> loadSettings called');
  try {
    const result = await chrome.storage.local.get([API_KEY_ID, PRESET_ID, MODE_ID, ENABLED_ID]);
    console.log('[LinkedInBS] Storage result:', result);

    if (result[PRESET_ID]) currentPreset = result[PRESET_ID];
    if (result[MODE_ID]) currentMode = result[MODE_ID];
    if (result[ENABLED_ID] !== undefined) isEnabled = result[ENABLED_ID];

    const hasKey = !!result[API_KEY_ID];
    apiKeyLoaded = hasKey;

    console.log('[LinkedInBS] Settings loaded - Mode:', currentMode, 'Enabled:', isEnabled, 'Preset:', currentPreset, 'HasKey:', hasKey);

    return hasKey;
  } catch (err) {
    console.error('[LinkedInBS] Error loading settings:', err);
    return false;
  }
}

async function saveSetting(key, value) {
  console.log('[LinkedInBS] Saving:', key, '=', value);
  await chrome.storage.local.set({ [key]: value });
}

// ============ PAGE DETECTION ============
function getPageType() {
  const url = window.location.href;
  console.log('[LinkedInBS] Checking page type for:', url);

  if (url.includes('/search/')) { console.log('[LinkedInBS] Page: SEARCH'); return 'search'; }
  if (url.includes('/feed/')) { console.log('[LinkedInBS] Page: FEED'); return 'feed'; }
  if (url.includes('linkedin.com/') && !url.includes('/in/') && !url.includes('/jobs') && !url.includes('/messaging') && !url.includes('/notifications')) {
    console.log('[LinkedInBS] Page: FEED (home)'); return 'feed';
  }
  console.log('[LinkedInBS] Page: UNKNOWN');
  return null;
}

// ============ POST FINDING ============
function findPostsByXPath(baseXPath, postXPathTemplate) {
  console.log('[LinkedInBS] Finding with XPath - base:', baseXPath);

  const baseElement = document.evaluate(baseXPath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;

  if (!baseElement) {
    console.log('[LinkedInBS] Base element NOT FOUND');
    return [];
  }

  console.log('[LinkedInBS] Base element FOUND, scanning posts...');
  const posts = [];

  for (let i = 1; i <= 50; i++) {
    const postXPath = postXPathTemplate.replace('${index}', i);
    const postElement = document.evaluate(postXPath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;

    if (postElement) {
      const text = postElement.textContent?.trim();
      if (text && text.length > 30 && !processedPosts.has(text)) {
        console.log(`[LinkedInBS] Post ${i} found:`, text.substring(0, 40) + '...');
        posts.push({ index: i, element: postElement, originalText: text });
      }
    }
  }

  console.log('[LinkedInBS] Total new posts:', posts.length);
  return posts;
}

function findPostsFallback() {
  console.log('[LinkedInBS] Using fallback post detection');
  const posts = [];

  // Try multiple selectors
  const selectors = [
    '.feed-shared-update-v2',
    '.feed-shared-text',
    '.update-components-text',
    '.scaffold-finite-scroll',
    '[data-test-id="main-feed-activity"]'
  ];

  for (const sel of selectors) {
    const elements = document.querySelectorAll(sel);
    console.log(`[LinkedInBS] Selector "${sel}" found:`, elements.length);
    if (elements.length > 0) break;
  }

  // Get all potential post text elements
  const textSelectors = 'span[dir="ltr"], .feed-shared-text span, .update-components-text__content span';

  document.querySelectorAll(textSelectors).forEach(el => {
    const text = el.textContent?.trim();
    if (text && text.length > 30 && text.length < 5000 && !processedPosts.has(text)) {
      // Filter out very short texts and obvious non-posts
      if (!text.startsWith('http') && !text.includes('·') && !text.includes('follow')) {
        posts.push({ element: el, originalText: text });
      }
    }
  });

  console.log('[LinkedInBS] Fallback found:', posts.length, 'posts');
  return posts;
}

function findPostElements(pageType) {
  console.log('[LinkedInBS] >>> findPostElements called, pageType:', pageType);

  if (!pageType) {
    return findPostsFallback();
  }

  // Try search page XPath
  if (pageType === 'search') {
    const baseXPath = '/html/body/div/div[2]/div[2]/div[2]/main/div/div/div/div[2]/div/div/div[1]/div/div[2]/div[2]';
    const postXPath = './div[${index}]/div/div/div/div/div/div[1]/div/p/span';
    let posts = findPostsByXPath(baseXPath, postXPath);
    if (posts.length > 0) return posts;
  }

  // Try feed page XPath
  if (pageType === 'feed') {
    // Try multiple possible XPath patterns
    const xpathPatterns = [
      { base: '/html/body/div[6]/div[3]/div/div/div[2]/div/div/main', post: './div[${index}]/div/div[1]/div[3]/div/div/div/div/div/div/div/div[1]/div[2]/div/div/span/span' },
      { base: '/html/body/div[5]/div[3]/div/div/div[2]/div/div/main', post: './div[${index}]/div/div[1]/div[3]/div/div/div/div/div/div/div/div[1]/div[2]/div/div/span/span' },
      { base: '/html/body/div[4]/div[3]/div/div/div[2]/div/div/main', post: './div[${index}]/div/div[1]/div[3]/div/div/div/div/div/div/div/div[1]/div[2]/div/div/span/span' },
    ];

    for (const pattern of xpathPatterns) {
      const posts = findPostsByXPath(pattern.base, pattern.post);
      if (posts.length > 0) return posts;
    }
  }

  // Fallback
  console.log('[LinkedInBS] All XPath failed, using fallback');
  return findPostsFallback();
}

// ============ TRANSLATION ============
async function translatePost(text) {
  console.log('[LinkedInBS] >>> translatePost called, text:', text.substring(0, 40) + '...');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'TRANSLATE',
      text: text,
      preset: currentPreset
    });

    console.log('[LinkedInBS] Translation response:', response);

    if (response && response.success) {
      console.log('[LinkedInBS] Translation SUCCESS:', response.translation.substring(0, 40) + '...');
      return response.translation;
    }

    console.error('[LinkedInBS] Translation FAILED:', response?.error);
    return null;
  } catch (err) {
    console.error('[LinkedInBS] Translation ERROR:', err);
    return null;
  }
}

// ============ TEXT REPLACEMENT ============
function replaceTextSilently(element, originalText, translatedText) {
  console.log('[LinkedInBS] Replacing text');

  element.dataset.originalText = originalText;
  element.dataset.translatedText = translatedText;
  element.textContent = translatedText;
  element.style.borderBottom = '2px dashed #22c55e';
  element.style.background = 'rgba(34, 197, 94, 0.1)';
  element.style.padding = '2px 4px';
  element.style.borderRadius = '3px';
  element.title = 'Original: ' + originalText;

  console.log('[LinkedInBS] Text replaced');
}

function addClickHandler(element, originalText) {
  if (element.dataset.bsClickHandler) return;
  element.dataset.bsClickHandler = 'true';

  element.style.cursor = 'pointer';
  element.style.borderBottom = '2px dotted #22c55e';

  element.addEventListener('click', async (e) => {
    e.preventDefault();

    if (processedPosts.has(originalText)) {
      const data = processedPosts.get(originalText);
      if (element.textContent === data.translated) {
        element.textContent = originalText;
        return;
      }
    }

    const translated = await translatePost(originalText);
    if (translated) {
      element.textContent = translated;
      processedPosts.set(originalText, { translated, element });
    }
  });
}

function addHoverHandler(element, originalText) {
  if (element.dataset.bsHoverHandler) return;
  element.dataset.bsHoverHandler = 'true';

  element.style.cursor = 'help';

  element.addEventListener('mouseenter', async () => {
    if (processedPosts.has(originalText)) {
      const data = processedPosts.get(originalText);
      element.textContent = data.translated;
      return;
    }

    const translated = await translatePost(originalText);
    if (translated) {
      element.textContent = translated;
      element.style.borderBottom = '2px dashed #22c55e';
      processedPosts.set(originalText, { translated, element });
    }
  });

  element.addEventListener('mouseleave', () => {
    element.textContent = originalText;
    element.style.borderBottom = '';
  });
}

// ============ MAIN PROCESS ============
async function processPosts() {
  console.log('[LinkedInBS] >>> processPosts called, isProcessing:', isProcessing, 'enabled:', isEnabled, 'mode:', currentMode);

  if (isProcessing) {
    console.log('[LinkedInBS] Already processing, skip');
    return;
  }

  if (!isEnabled || currentMode === 'off') {
    console.log('[LinkedInBS] Disabled, skip');
    return;
  }

  const hasApiKey = await loadSettings();
  if (!hasApiKey) {
    console.log('[LinkedInBS] NO API KEY - skipping');
    return;
  }

  isProcessing = true;
  console.log('[LinkedInBS] Starting post processing...');

  const pageType = getPageType();
  const posts = findPostElements(pageType);

  console.log('[LinkedInBS] Processing', posts.length, 'posts');

  for (const post of posts) {
    console.log('[LinkedInBS] Processing post:', post.originalText.substring(0, 30) + '...');

    if (currentMode === 'click') {
      addClickHandler(post.element, post.originalText);
      continue;
    }

    if (currentMode === 'hover') {
      addHoverHandler(post.element, post.originalText);
      continue;
    }

    if (currentMode === 'always') {
      const translated = await translatePost(post.originalText);

      if (translated) {
        replaceTextSilently(post.element, post.originalText, translated);
        processedPosts.set(post.originalText, { translated, element: post.element });

        // Update stats
        try {
          const result = await chrome.storage.local.get(STATS_ID);
          const count = (result[STATS_ID] || 0) + 1;
          await chrome.storage.local.set({ [STATS_ID]: count });
          console.log('[LinkedInBS] Stats updated:', count);
        } catch (e) {
          console.log('[LinkedInBS] Stats update error:', e);
        }
      }

      await new Promise(r => setTimeout(r, 500));
    }
  }

  // Update scanned count
  if (posts.length > 0) {
    try {
      const result = await chrome.storage.local.get(SCANNED_ID);
      const scanned = (result[SCANNED_ID] || 0) + posts.length;
      await chrome.storage.local.set({ [SCANNED_ID]: scanned });
      console.log('[LinkedInBS] Scanned count updated:', scanned);
    } catch (e) {}
  }

  isProcessing = false;
  console.log('[LinkedInBS] >>> processPosts complete');
}

// ============ INITIALIZATION ============
function startScanning() {
  console.log('[LinkedInBS] Starting scan...');

  // Initial scan after delay
  setTimeout(() => {
    console.log('[LinkedInBS] Running initial scan');
    processPosts();
  }, 3000);

  // Continuous scan
  setInterval(() => {
    console.log('[LinkedInBS] Continuous scan tick');
    if (isEnabled && currentMode !== 'off') {
      processPosts();
    }
  }, 5000);
}

function setupObserver() {
  console.log('[LinkedInBS] Setting up DOM observer');

  const observer = new MutationObserver((mutations) => {
    if (!isEnabled || currentMode === 'off') return;

    clearTimeout(observer.timeout);
    observer.timeout = setTimeout(() => {
      console.log('[LinkedInBS] DOM changed');
      processPosts();
    }, 2000);
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

// Handle messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[LinkedInBS] Message from popup:', message.type);

  if (message.type === 'TOGGLE') {
    isEnabled = message.enabled;
    console.log('[LinkedInBS] Toggled to:', isEnabled);

    if (!isEnabled) {
      processedPosts.forEach((data, original) => {
        if (data.element) {
          data.element.textContent = original;
          data.element.style.borderBottom = '';
          data.element.style.background = '';
        }
      });
    }
  }

  if (message.type === 'SETTINGS_CHANGED') {
    loadSettings().then(() => processPosts());
  }
});

// Keyboard shortcut
document.addEventListener('keydown', async (e) => {
  if (e.ctrlKey && e.shiftKey && e.key === 'T') {
    console.log('[LinkedInBS] Keyboard toggle');
    e.preventDefault();

    isEnabled = !isEnabled;
    await chrome.storage.local.set({ [ENABLED_ID]: isEnabled });

    if (!isEnabled) {
      processedPosts.forEach((data, original) => {
        if (data.element) {
          data.element.textContent = original;
          data.element.style.borderBottom = '';
        }
      });
    }
  }
});

// Scroll handler
let scrollTimeout;
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    if (isEnabled && currentMode !== 'off') {
      console.log('[LinkedInBS] Scroll trigger');
      processPosts();
    }
  }, 1000);
});

// URL change
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    console.log('[LinkedInBS] URL changed:', lastUrl, '->', location.href);
    lastUrl = location.href;
    processedPosts.clear();
    setTimeout(processPosts, 3000);
  }
}).observe(document.body, { childList: true, subtree: true });

// Start
console.log('[LinkedInBS] Setting up...');

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[LinkedInBS] DOM ready');
    setupObserver();
    startScanning();
  });
} else {
  setupObserver();
  startScanning();
}

console.log('[LinkedInBS] Script loaded, waiting for LinkedIn...');
