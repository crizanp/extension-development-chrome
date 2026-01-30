chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default settings
    chrome.storage.local.set({
      filterEnabled: false,
      focusLevel: 2
    });
    
    chrome.tabs.create({
      url: 'https://github.com/yourusername/examfocus-extension'
    });
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    chrome.storage.local.get(['filterEnabled', 'examName', 'customExamName', 'subject', 'focusLevel'], (data) => {
      if (data.filterEnabled && data.subject) {
        chrome.tabs.sendMessage(tabId, {
          action: 'applyFilter',
          settings: {
            examName: data.examName,
            customExamName: data.customExamName,
            subject: data.subject,
            focusLevel: data.focusLevel
          }
        }).catch(() => {
          console.log('Could not send message to tab', tabId);
        });
      }
    });
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-filter') {
    chrome.storage.local.get(['filterEnabled'], (data) => {
      const newState = !data.filterEnabled;
      chrome.storage.local.set({ filterEnabled: newState }, () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            if (newState) {
              chrome.storage.local.get(['examName', 'customExamName', 'subject', 'focusLevel'], (settings) => {
                chrome.tabs.sendMessage(tabs[0].id, {
                  action: 'applyFilter',
                  settings: settings
                });
              });
            } else {
              chrome.tabs.sendMessage(tabs[0].id, {
                action: 'disableFilter'
              });
            }
          }
        });
      });
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getSettings') {
    chrome.storage.local.get(['filterEnabled', 'examName', 'customExamName', 'subject', 'focusLevel'], (data) => {
      sendResponse(data);
    });
    return true; 
  }
  
  if (message.action === 'saveStats') {
    chrome.storage.local.set({ stats: message.stats }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});