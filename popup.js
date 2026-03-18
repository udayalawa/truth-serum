// LinkedIn BS Translator - Popup
console.log('[LinkedInBS] Popup loaded v1.3');

const API_KEY_ID = 'gemini_api_key';
const PRESET_ID = 'translation_preset';
const MODE_ID = 'translation_mode';
const ENABLED_ID = 'translation_enabled';
const STATS_ID = 'translation_stats';
const SCANNED_ID = 'scanned_count';

const MODE_LABELS = { always: 'AUTO', hover: 'HOVER', click: 'CLICK', off: 'OFF' };

document.addEventListener('DOMContentLoaded', () => {
  console.log('[LinkedInBS] DOM ready');
  loadSettings();
  setupEventListeners();
});

async function loadSettings() {
  console.log('[LinkedInBS] Loading settings...');
  try {
    const result = await chrome.storage.local.get([API_KEY_ID, PRESET_ID, MODE_ID, ENABLED_ID, STATS_ID, SCANNED_ID]);
    console.log('[LinkedInBS] Storage:', result);

    if (result[API_KEY_ID]) {
      document.getElementById('apiKey').value = result[API_KEY_ID];
      console.log('[LinkedInBS] API key loaded');
    }

    if (result[PRESET_ID]) {
      document.getElementById('preset').value = result[PRESET_ID];
      console.log('[LinkedInBS] Preset:', result[PRESET_ID]);
    }

    const mode = result[MODE_ID] || 'always';
    const enabled = result[ENABLED_ID] !== false;

    console.log('[LinkedInBS] Mode:', mode, 'Enabled:', enabled);

    setMode(mode);
    setEnabled(enabled);
    setStats(result[STATS_ID] || 0, result[SCANNED_ID] || 0);
  } catch (err) {
    console.error('[LinkedInBS] Error:', err);
  }
}

function setMode(mode) {
  console.log('[LinkedInBS] Setting mode:', mode);
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  document.getElementById('statMode').textContent = MODE_LABELS[mode] || 'AUTO';
}

function setEnabled(enabled) {
  console.log('[LinkedInBS] Setting enabled:', enabled);

  const badge = document.getElementById('statusBadge');
  const text = document.getElementById('statusText');
  const btn = document.getElementById('toggleBtn');
  const btnText = document.getElementById('toggleText');
  const logo = document.getElementById('logoBox');

  badge.classList.toggle('active', enabled);
  text.textContent = enabled ? 'ON' : 'OFF';
  btn.classList.toggle('off', !enabled);
  btnText.textContent = enabled ? 'Disable' : 'Enable';
  logo.classList.toggle('disabled', !enabled);
}

function setStats(translated, scanned) {
  console.log('[LinkedInBS] Stats:', translated, scanned);
  document.getElementById('statTranslated').textContent = translated;
  document.getElementById('statScanned').textContent = scanned;
}

function setupEventListeners() {
  console.log('[LinkedInBS] Setting up events');

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const mode = btn.dataset.mode;
      console.log('[LinkedInBS] Mode clicked:', mode);

      setMode(mode);
      await chrome.storage.local.set({ [MODE_ID]: mode });

      const enabled = mode !== 'off';
      setEnabled(enabled);
      await chrome.storage.local.set({ [ENABLED_ID]: enabled });

      notifyContent({ type: 'SETTINGS_CHANGED' });
    });
  });

  document.getElementById('toggleBtn').addEventListener('click', async () => {
    console.log('[LinkedInBS] Toggle clicked');

    const result = await chrome.storage.local.get(ENABLED_ID);
    const newEnabled = !(result[ENABLED_ID] !== false);

    console.log('[LinkedInBS] New enabled:', newEnabled);

    setEnabled(newEnabled);
    await chrome.storage.local.set({ [ENABLED_ID]: newEnabled });

    const mode = newEnabled ? 'always' : 'off';
    setMode(mode);
    await chrome.storage.local.set({ [MODE_ID]: mode });

    notifyContent({ type: 'TOGGLE', enabled: newEnabled });
  });

  document.getElementById('saveBtn').addEventListener('click', async () => {
    console.log('[LinkedInBS] Save clicked');
    const apiKey = document.getElementById('apiKey').value.trim();
    const preset = document.getElementById('preset').value;

    if (!apiKey) {
      showStatus('Enter API key first', 'error');
      return;
    }

    console.log('[LinkedInBS] Saving preset:', preset);

    await chrome.storage.local.set({
      [API_KEY_ID]: apiKey,
      [PRESET_ID]: preset
    });

    showStatus('Saved!', 'success');
    notifyContent({ type: 'SETTINGS_CHANGED' });
  });

  document.getElementById('testBtn').addEventListener('click', async () => {
    console.log('[LinkedInBS] Test clicked');
    const apiKey = document.getElementById('apiKey').value.trim();

    if (!apiKey) {
      showStatus('Enter API key first', 'error');
      return;
    }

    const preset = document.getElementById('preset').value;
    showStatus('Testing...', 'success');

    console.log('[LinkedInBS] Testing preset:', preset);

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TEST_API',
        apiKey: apiKey,
        preset: preset
      });

      console.log('[LinkedInBS] Test response:', response);

      if (response && response.success) {
        showStatus('Works: ' + response.translation.substring(0, 30), 'success');
      } else {
        showStatus('Error: ' + (response?.error || 'Unknown'), 'error');
      }
    } catch (err) {
      showStatus('Failed: ' + err.message, 'error');
    }
  });

  // Refresh stats
  setInterval(async () => {
    try {
      const result = await chrome.storage.local.get([STATS_ID, SCANNED_ID]);
      setStats(result[STATS_ID] || 0, result[SCANNED_ID] || 0);
    } catch (e) {
      console.log('[LinkedInBS] Stats refresh error:', e);
    }
  }, 2000);

  console.log('[LinkedInBS] Events ready');
}

async function notifyContent(message) {
  console.log('[LinkedInBS] Notify:', message);
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, message);
      console.log('[LinkedInBS] Sent to tab:', tab.id);
    }
  } catch (e) {
    console.log('[LinkedInBS] Send error:', e);
  }
}

function showStatus(message, type) {
  console.log('[LinkedInBS] Status:', type, message);
  const el = document.getElementById('statusMsg');
  el.textContent = message;
  el.className = 'status-msg show ' + type;
  setTimeout(() => el.classList.remove('show'), 4000);
}

console.log('[LinkedInBS] Popup init complete');
