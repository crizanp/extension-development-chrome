
// Store active refreshers by URL key
const activeRefreshers = new Map();

// Restore all active URLs on startup
chrome.runtime.onStartup.addListener(async () => {
  await restoreAllUrls();
});

chrome.runtime.onInstalled.addListener(async () => {
  await restoreAllUrls();
});

// When a tab is updated, check if it matches an active URL
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const urlKey = getUrlKey(tab.url);
    if (!urlKey) return;
    
    // Check if this URL should be auto-refreshing
    const result = await chrome.storage.local.get([urlKey, 'activeUrls']);
    const urlData = result[urlKey];
    const activeUrls = result.activeUrls || {};
    
    if (activeUrls[urlKey] && urlData && !activeRefreshers.has(urlKey)) {
      // Start refreshing this tab
      startUrlRefresh({
        interval: urlData.interval,
        urls: urlData.urls || [],
        loop: urlData.loop,
        tabId: tabId,
        urlKey: urlKey,
        currentIndex: activeUrls[urlKey].currentIndex || 0
      });
      
      // Update active URLs with new tab ID
      activeUrls[urlKey].tabId = tabId;
      chrome.storage.local.set({ activeUrls });
    }
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  // Find and stop any refresher using this tab
  for (const [urlKey, refresher] of activeRefreshers.entries()) {
    if (refresher.tabId === tabId) {
      stopUrlRefresh(urlKey);
    }
  }
});

function getUrlKey(url) {
  try {
    const urlObj = new URL(url);
    return `url_${urlObj.origin}`;
  } catch (e) {
    return null;
  }
}

async function restoreAllUrls() {
  const storage = await chrome.storage.local.get(null);
  const activeUrls = storage.activeUrls || {};
  
  for (const [urlKey, activeData] of Object.entries(activeUrls)) {
    const urlData = storage[urlKey];
    
    if (!urlData) continue;
    
    // Check if the tab still exists
    try {
      const tab = await chrome.tabs.get(activeData.tabId);
      
      // Verify the tab URL matches
      const tabUrlKey = getUrlKey(tab.url);
      if (tabUrlKey === urlKey) {
        // Restart refresher
        startUrlRefresh({
          interval: urlData.interval,
          urls: urlData.urls || [],
          loop: urlData.loop,
          tabId: activeData.tabId,
          urlKey: urlKey,
          currentIndex: activeData.currentIndex || 0
        });
      }
    } catch (e) {
      // Tab doesn't exist, keep the URL in activeUrls
      // It will auto-start when user visits that URL again
    }
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'start') {
    startUrlRefresh(message);
    sendResponse({ success: true });
  } else if (message.action === 'stop') {
    stopUrlRefresh(message.urlKey);
    sendResponse({ success: true });
  }
  return true;
});

function startUrlRefresh({ interval, urls, loop, tabId, urlKey, currentIndex = 0 }) {
  // Stop existing refresher for this URL
  stopUrlRefresh(urlKey);
  
  const refresher = {
    intervalId: null,
    countdownInterval: null,
    currentIndex: currentIndex,
    urls: urls || [],
    loop: loop,
    totalSeconds: interval,
    secondsRemaining: interval,
    tabId: tabId,
    urlKey: urlKey
  };
  
  // Update badge
  updateBadge(tabId, refresher.secondsRemaining);
  
  // Start countdown
  refresher.countdownInterval = setInterval(() => {
    refresher.secondsRemaining--;
    updateBadge(tabId, refresher.secondsRemaining);
    
    if (refresher.secondsRemaining <= 0) {
      refresher.secondsRemaining = refresher.totalSeconds;
    }
  }, 1000);
  
  // Refresh immediately
  refreshPage(refresher);
  
  // Then set interval
  refresher.intervalId = setInterval(() => {
    refreshPage(refresher);
  }, interval * 1000);
  
  activeRefreshers.set(urlKey, refresher);
}

function refreshPage(refresher) {
  const { tabId, urlKey, urls } = refresher;
  
  // Check if tab still exists
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError) {
      stopUrlRefresh(urlKey);
      return;
    }
    
    // If no URLs, just reload the tab
    if (urls.length === 0) {
      chrome.tabs.reload(tabId);
      return;
    }
    
    // Otherwise, cycle through URLs
    const url = urls[refresher.currentIndex];
    
    chrome.tabs.update(tabId, { url }, (updatedTab) => {
      if (chrome.runtime.lastError) {
        console.error('Error:', chrome.runtime.lastError);
        stopUrlRefresh(urlKey);
        return;
      }
      
      refresher.currentIndex++;
      
      if (refresher.currentIndex >= urls.length) {
        if (refresher.loop) {
          refresher.currentIndex = 0;
        } else {
          stopUrlRefresh(urlKey);
          return;
        }
      }
      
      // Update active URLs storage
      chrome.storage.local.get(['activeUrls'], (result) => {
        const activeUrls = result.activeUrls || {};
        if (activeUrls[urlKey]) {
          activeUrls[urlKey].currentIndex = refresher.currentIndex;
          chrome.storage.local.set({ activeUrls });
        }
      });
      
      // Notify popup
      chrome.runtime.sendMessage({ 
        action: 'updateIndex', 
        index: refresher.currentIndex,
        urlKey: urlKey
      }).catch(() => {});
    });
  });
}

function updateBadge(tabId, seconds) {
  const text = seconds > 0 ? seconds.toString() : '';
  chrome.action.setBadgeText({ text, tabId });
  chrome.action.setBadgeBackgroundColor({ color: '#2ecc71', tabId });
}

function stopUrlRefresh(urlKey) {
  const refresher = activeRefreshers.get(urlKey);
  
  if (refresher) {
    if (refresher.intervalId) {
      clearInterval(refresher.intervalId);
    }
    if (refresher.countdownInterval) {
      clearInterval(refresher.countdownInterval);
    }
    
    chrome.action.setBadgeText({ text: '', tabId: refresher.tabId });
    activeRefreshers.delete(urlKey);
  }
  
  // Remove from active URLs
  chrome.storage.local.get(['activeUrls'], (result) => {
    const activeUrls = result.activeUrls || {};
    delete activeUrls[urlKey];
    chrome.storage.local.set({ activeUrls });
  });
}
