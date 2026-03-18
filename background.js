// LinkedIn BS Translator - Background
console.log('[LinkedInBS] Background loaded v1.3');

const API_KEY_ID = 'gemini_api_key';
const PRESET_ID = 'translation_preset';
const STATS_ID = 'translation_stats';
const SCANNED_ID = 'scanned_count';
const GEMINI_MODEL = 'gemini-3-flash-preview';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const PRESETS = {
  plain: 'Translate this LinkedIn post from corporate buzzword speak to plain English. Keep it brief (1-2 sentences max). Remove hashtags.',
  funny: 'Translate in a funny, comedic way. Make it hilarious. Keep it brief.',
  angry: 'Translate as an annoyed, cynical observer. Keep it brief.',
  sarcastic: 'Rewrite with heavy sarcasm and irony. Keep it brief.',
  different_perspective: 'Rewrite from the opposite perspective. Keep it brief.',
  in_front_of_father: 'Explain as if telling your dad. Simple, honest language. Keep it brief.',
  gen_z: 'Translate to Gen Z slang. Use "no cap", "slay", "fire". Keep it brief.',
  boomer: 'Translate as a boomer. "Back in my day", "kids these days". Keep it brief.',
  hacker: 'Translate to hacker speak. Keep it brief.',
  elon: 'Translate like Elon Musk. Keep it brief.'
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[LinkedInBS] Background received:', message.type);

  if (message.type === 'TRANSLATE') {
    handleTranslation(message.text, message.preset)
      .then(async result => {
        // Update translated count
        const result2 = await chrome.storage.local.get(STATS_ID);
        const count = (result2[STATS_ID] || 0) + 1;
        await chrome.storage.local.set({ [STATS_ID]: count });
        console.log('[LinkedInBS] Translated count:', count);

        sendResponse({ success: true, translation: result });
      })
      .catch(err => {
        console.error('[LinkedInBS] Translation error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  if (message.type === 'TEST_API') {
    handleTranslation('Say "WORKS!"', message.preset, message.apiKey)
      .then(result => sendResponse({ success: true, translation: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleTranslation(text, preset, explicitApiKey = null) {
  console.log('[LinkedInBS] handleTranslation:', { preset, textLength: text.length });

  let apiKey = explicitApiKey;

  if (!apiKey) {
    const result = await chrome.storage.local.get(API_KEY_ID);
    apiKey = result[API_KEY_ID];
    console.log('[LinkedInBS] Got API key from storage:', apiKey ? 'YES' : 'NO');

    if (!apiKey) throw new Error('No API key. Set in popup.');
  }

  if (!preset) {
    const result = await chrome.storage.local.get(PRESET_ID);
    preset = result[PRESET_ID] || 'plain';
  }

  console.log('[LinkedInBS] Using preset:', preset);

  const systemPrompt = PRESETS[preset] || PRESETS.plain;
  const fullPrompt = `${systemPrompt}\n\nOriginal: "${text}"`;

  console.log('[LinkedInBS] Calling Gemini...');

  const response = await fetch(`${API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: fullPrompt }] }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 500 }
    })
  });

  console.log('[LinkedInBS] Response status:', response.status);

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[LinkedInBS] API error:', errorText);
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('[LinkedInBS] Response keys:', Object.keys(data));

  if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
    return data.candidates[0].content.parts[0].text;
  }

  console.error('[LinkedInBS] Bad response:', data);
  throw new Error('Bad API response');
}

console.log('[LinkedInBS] Background ready');
