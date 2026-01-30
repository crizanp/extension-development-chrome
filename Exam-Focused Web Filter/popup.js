const enableFilter = document.getElementById('enableFilter');
const examName = document.getElementById('examName');
const customExamGroup = document.getElementById('customExamGroup');
const customExamName = document.getElementById('customExamName');
const subject = document.getElementById('subject');
const focusLevel = document.getElementById('focusLevel');
const applyBtn = document.getElementById('applyBtn');
const resetBtn = document.getElementById('resetBtn');
const settingsBtn = document.getElementById('settingsBtn');
const configSection = document.getElementById('configSection');
const statsSection = document.getElementById('statsSection');
const statusIndicator = document.getElementById('statusIndicator');

chrome.storage.local.get(['filterEnabled', 'examName', 'customExamName', 'subject', 'focusLevel', 'stats'], (data) => {
  if (data.filterEnabled) {
    enableFilter.checked = true;
    statusIndicator.classList.remove('inactive');
    configSection.style.display = 'none';
    statsSection.style.display = 'grid';
    
    if (data.stats) {
      document.getElementById('relevanceScore').textContent = data.stats.relevanceScore || '--';
      document.getElementById('highlightCount').textContent = data.stats.highlightCount || '--';
      document.getElementById('blurCount').textContent = data.stats.blurCount || '--';
    }
  } else {
    statusIndicator.classList.add('inactive');
  }
  
  if (data.examName) {
    examName.value = data.examName;
    if (data.examName === 'custom') {
      customExamGroup.style.display = 'flex';
      customExamName.value = data.customExamName || '';
    }
  }
  
  if (data.subject) {
    subject.value = data.subject;
  }
  
  if (data.focusLevel) {
    focusLevel.value = data.focusLevel;
  }
});

examName.addEventListener('change', () => {
  if (examName.value === 'custom') {
    customExamGroup.style.display = 'flex';
    customExamName.focus();
  } else {
    customExamGroup.style.display = 'none';
  }
});

enableFilter.addEventListener('change', () => {
  if (enableFilter.checked) {
    const exam = examName.value;
    const subjectValue = subject.value.trim();
    
    if (!exam || !subjectValue) {
      enableFilter.checked = false;
      alert('Please configure your exam and subject first!');
      return;
    }
    
    if (exam === 'custom' && !customExamName.value.trim()) {
      enableFilter.checked = false;
      alert('Please enter your custom exam name!');
      return;
    }
    
    statusIndicator.classList.remove('inactive');
    configSection.style.display = 'none';
    statsSection.style.display = 'grid';
    
    const settings = {
      filterEnabled: true,
      examName: exam,
      customExamName: exam === 'custom' ? customExamName.value.trim() : '',
      subject: subjectValue,
      focusLevel: parseInt(focusLevel.value)
    };
    
    chrome.storage.local.set(settings, () => {
      applyFilterToCurrentTab(settings);
    });
  } else {
    statusIndicator.classList.add('inactive');
    configSection.style.display = 'flex';
    statsSection.style.display = 'none';
    
    chrome.storage.local.set({ filterEnabled: false }, () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'disableFilter' });
        }
      });
    });
  }
});

applyBtn.addEventListener('click', () => {
  const exam = examName.value;
  const subjectValue = subject.value.trim();
  
  if (!exam) {
    alert('Please select an exam!');
    return;
  }
  
  if (exam === 'custom' && !customExamName.value.trim()) {
    alert('Please enter your custom exam name!');
    return;
  }
  
  if (!subjectValue) {
    alert('Please enter a subject!');
    return;
  }
  
  const settings = {
    filterEnabled: true,
    examName: exam,
    customExamName: exam === 'custom' ? customExamName.value.trim() : '',
    subject: subjectValue,
    focusLevel: parseInt(focusLevel.value)
  };
  
  chrome.storage.local.set(settings, () => {
    enableFilter.checked = true;
    statusIndicator.classList.remove('inactive');
    configSection.style.display = 'none';
    statsSection.style.display = 'grid';
    
    applyFilterToCurrentTab(settings);
  });
});

resetBtn.addEventListener('click', () => {
  if (confirm('Reset all settings?')) {
    chrome.storage.local.clear(() => {
      examName.value = '';
      customExamName.value = '';
      subject.value = '';
      focusLevel.value = '2';
      enableFilter.checked = false;
      customExamGroup.style.display = 'none';
      statusIndicator.classList.add('inactive');
      configSection.style.display = 'flex';
      statsSection.style.display = 'none';
      
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'disableFilter' });
        }
      });
    });
  }
});

settingsBtn.addEventListener('click', () => {
  alert('Advanced settings coming soon!');
});

function applyFilterToCurrentTab(settings) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'applyFilter',
        settings: settings
      }, (response) => {
        if (response && response.stats) {
          document.getElementById('relevanceScore').textContent = response.stats.relevanceScore;
          document.getElementById('highlightCount').textContent = response.stats.highlightCount;
          document.getElementById('blurCount').textContent = response.stats.blurCount;
          
          chrome.storage.local.set({ stats: response.stats });
        }
      });
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateStats' && message.stats) {
    document.getElementById('relevanceScore').textContent = message.stats.relevanceScore;
    document.getElementById('highlightCount').textContent = message.stats.highlightCount;
    document.getElementById('blurCount').textContent = message.stats.blurCount;
    
    chrome.storage.local.set({ stats: message.stats });
  }
});