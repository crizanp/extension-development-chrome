
let urls = [];
let isRunning = false;
let currentIndex = 0;
let currentTabId = null;
let currentUrl = '';

// Get URL domain/origin for storage key
function getUrlKey(url) {
  try {
    const urlObj = new URL(url);
    // Use origin (protocol + domain) as key
    return `url_${urlObj.origin}`;
  } catch (e) {
    return null;
  }
}

// Get current tab and load its settings based on URL
async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab.id;
  currentUrl = tab.url;
  
  // Display current URL
  document.getElementById('currentUrl').textContent = currentUrl;
  
  const urlKey = getUrlKey(currentUrl);
  if (!urlKey) return;
  
  // Load settings for this URL
  chrome.storage.local.get([urlKey, 'activeUrls'], (result) => {
    const urlData = result[urlKey];
    const activeUrls = result.activeUrls || {};
    
    if (urlData) {
      urls = urlData.urls || [];
      
      if (urlData.interval) {
        document.getElementById('interval').value = urlData.interval;
      }
      if (urlData.loop !== undefined) {
        document.getElementById('loopCheckbox').checked = urlData.loop;
      }
      
      renderUrlList();
    }
    
    // Check if this URL is currently running
    if (activeUrls[urlKey]) {
      isRunning = true;
      currentIndex = activeUrls[urlKey].currentIndex || 0;
      updateStatus();
    }
  });
}

init();

document.getElementById('addUrlBtn').addEventListener('click', addUrl);
document.getElementById('newUrl').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addUrl();
});

document.getElementById('startBtn').addEventListener('click', startRefresh);
document.getElementById('stopBtn').addEventListener('click', stopRefresh);

function addUrl() {
  const urlInput = document.getElementById('newUrl');
  let url = urlInput.value.trim();
  
  if (!url) return;
  
  // Add https:// if no protocol specified
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  
  try {
    new URL(url); // Validate URL
    urls.push(url);
    urlInput.value = '';
    renderUrlList();
    saveUrlSettings();
  } catch (e) {
    alert('Please enter a valid URL');
  }
}

function removeUrl(index) {
  urls.splice(index, 1);
  renderUrlList();
  saveUrlSettings();
}

function renderUrlList() {
  const urlList = document.getElementById('urlList');
  
  if (urls.length === 0) {
    urlList.innerHTML = '<div style="text-align: center; color: #999; font-size: 12px;">No URLs added - will refresh current page</div>';
    return;
  }
  
  urlList.innerHTML = '';
  urls.forEach((url, index) => {
    const div = document.createElement('div');
    div.className = 'url-item';
    
    const span = document.createElement('span');
    span.className = 'url-text';
    span.textContent = `${index + 1}. ${url}`;
    span.title = url;
    
    const btn = document.createElement('button');
    btn.className = 'remove-btn';
    btn.textContent = 'Remove';
    btn.addEventListener('click', () => removeUrl(index));
    
    div.appendChild(span);
    div.appendChild(btn);
    urlList.appendChild(div);
  });
}

function saveUrlSettings() {
  const urlKey = getUrlKey(currentUrl);
  if (!urlKey) return;
  
  const interval = parseInt(document.getElementById('interval').value);
  const loop = document.getElementById('loopCheckbox').checked;
  
  const urlData = {
    urls,
    interval,
    loop,
    originalUrl: currentUrl
  };
  
  chrome.storage.local.set({ [urlKey]: urlData });
}

async function startRefresh() {
  const interval = parseInt(document.getElementById('interval').value);
  if (interval < 1) {
    alert('Interval must be at least 1 second');
    return;
  }

  const loop = document.getElementById('loopCheckbox').checked;
  const urlKey = getUrlKey(currentUrl);
  
  if (!urlKey) {
    alert('Invalid URL');
    return;
  }

  isRunning = true;
  currentIndex = 0;

  // Save settings for this URL
  saveUrlSettings();
  
  // Mark this URL as active
  chrome.storage.local.get(['activeUrls'], (result) => {
    const activeUrls = result.activeUrls || {};
    activeUrls[urlKey] = {
      tabId: currentTabId,
      currentIndex: 0,
      timestamp: Date.now()
    };
    chrome.storage.local.set({ activeUrls });
  });

  // Send message to background script to start
  await chrome.runtime.sendMessage({
    action: 'start',
    interval,
    urls,
    loop,
    tabId: currentTabId,
    urlKey: urlKey,
    originalUrl: currentUrl
  });

  updateStatus();
}

function stopRefresh() {
  isRunning = false;
  const urlKey = getUrlKey(currentUrl);
  
  // Remove from active URLs
  chrome.storage.local.get(['activeUrls'], (result) => {
    const activeUrls = result.activeUrls || {};
    delete activeUrls[urlKey];
    chrome.storage.local.set({ activeUrls });
  });
  
  chrome.runtime.sendMessage({ 
    action: 'stop',
    tabId: currentTabId,
    urlKey: urlKey
  }).catch(err => console.log(err));
  
  document.getElementById('status').className = 'status';
  document.getElementById('status').innerHTML = 'Stopped';
  document.getElementById('currentInfo').textContent = '';
}

function updateStatus() {
  if (isRunning) {
    document.getElementById('status').className = 'status active';
    document.getElementById('status').innerHTML = 'Running';
    if (urls.length > 0) {
      document.getElementById('currentInfo').textContent = `Next: ${urls[currentIndex] || 'N/A'}`;
    } else {
      document.getElementById('currentInfo').textContent = 'Refreshing current page';
    }
  }
}

// Listen for updates from background script
chrome.runtime.onMessage.addListener((message) => {
  const urlKey = getUrlKey(currentUrl);
  if (message.action === 'updateIndex' && message.urlKey === urlKey) {
    currentIndex = message.index;
    updateStatus();
  }
});

