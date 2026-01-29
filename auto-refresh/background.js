
const activeRefreshers = new Map();

chrome.runtime.onStartup.addListener(async () => {
  await restoreAllUrls();
});

chrome.runtime.onInstalled.addListener(async () => {
  await restoreAllUrls();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const urlKey = getUrlKey(tab.url);
    if (!urlKey) return;
    
    const result = await chrome.storage.local.get([urlKey, 'activeUrls']);
    const urlData = result[urlKey];
    const activeUrls = result.activeUrls || {};
    
    if (activeUrls[urlKey] && urlData && !activeRefreshers.has(urlKey)) {
      startUrlRefresh({
        interval: urlData.interval,
        urls: urlData.urls || [],
        loop: urlData.loop,
        tabId: tabId,
        urlKey: urlKey,
        currentIndex: activeUrls[urlKey].currentIndex || 0
      });
      
      activeUrls[urlKey].tabId = tabId;
      chrome.storage.local.set({ activeUrls });
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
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
    
    try {
      const tab = await chrome.tabs.get(activeData.tabId);
      
      const tabUrlKey = getUrlKey(tab.url);
      if (tabUrlKey === urlKey) {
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
  
  updateBadge(tabId, refresher.secondsRemaining);
  
  refresher.countdownInterval = setInterval(() => {
    refresher.secondsRemaining--;
    updateBadge(tabId, refresher.secondsRemaining);
    
    if (refresher.secondsRemaining <= 0) {
      refresher.secondsRemaining = refresher.totalSeconds;
    }
  }, 1000);
  
  // Refresh immediately
  refreshPage(refresher);
  
  refresher.intervalId = setInterval(() => {
    refreshPage(refresher);
  }, interval * 1000);
  
  activeRefreshers.set(urlKey, refresher);
}

function refreshPage(refresher) {
  const { tabId, urlKey, urls } = refresher;
  
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError) {
      stopUrlRefresh(urlKey);
      return;
    }
    
    if (urls.length === 0) {
      chrome.tabs.reload(tabId);
      return;
    }
    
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
      
      chrome.storage.local.get(['activeUrls'], (result) => {
        const activeUrls = result.activeUrls || {};
        if (activeUrls[urlKey]) {
          activeUrls[urlKey].currentIndex = refresher.currentIndex;
          chrome.storage.local.set({ activeUrls });
        }
      });
      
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
  
  chrome.storage.local.get(['activeUrls'], (result) => {
    const activeUrls = result.activeUrls || {};
    delete activeUrls[urlKey];
    chrome.storage.local.set({ activeUrls });
  });
}
