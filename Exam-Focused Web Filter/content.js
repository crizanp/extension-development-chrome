// Content script for analyzing and filtering webpage content

let currentSettings = null;
let isFilterActive = false;
let pageStats = {
  relevanceScore: '--',
  highlightCount: 0,
  blurCount: 0
};

chrome.storage.local.get(['filterEnabled', 'examName', 'customExamName', 'subject', 'focusLevel'], (data) => {
  if (data.filterEnabled && data.subject) {
    currentSettings = {
      examName: data.examName,
      customExamName: data.customExamName,
      subject: data.subject,
      focusLevel: data.focusLevel || 2
    };
    applyFilter();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'applyFilter') {
    currentSettings = message.settings;
    applyFilter();
    sendResponse({ stats: pageStats });
  } else if (message.action === 'disableFilter') {
    removeFilter();
    sendResponse({ success: true });
  }
  return true;
});

function applyFilter() {
  if (!currentSettings) return;
  
  isFilterActive = true;
  pageStats = { relevanceScore: '--', highlightCount: 0, blurCount: 0 };
  
  removeFilter();
  
  const elements = getAllTextElements();
  
  analyzeAndFilterElements(elements);
  
  calculateRelevanceScore(elements);
  
  chrome.runtime.sendMessage({
    action: 'updateStats',
    stats: pageStats
  });
}

function removeFilter() {
  isFilterActive = false;
  
  document.querySelectorAll('.examfocus-highlight').forEach(el => {
    el.classList.remove('examfocus-highlight');
  });
  
  document.querySelectorAll('.examfocus-blur').forEach(el => {
    el.classList.remove('examfocus-blur');
  });
  
  const indicator = document.getElementById('examfocus-indicator');
  if (indicator) {
    indicator.remove();
  }
}

function getAllTextElements() {
  const elements = [];
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) => {
        const tagName = node.tagName.toLowerCase();
        if (['script', 'style', 'noscript', 'iframe', 'svg'].includes(tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        
        const text = node.textContent.trim();
        if (text.length > 20) {
          return NodeFilter.FILTER_ACCEPT;
        }
        
        return NodeFilter.FILTER_SKIP;
      }
    }
  );
  
  let node;
  while (node = walker.nextNode()) {
    if (!node.closest('.examfocus-highlight') && !node.closest('.examfocus-blur')) {
      elements.push(node);
    }
  }
  
  return elements;
}

function analyzeAndFilterElements(elements) {
  const examKeywords = getExamKeywords();
  const subjectKeywords = getSubjectKeywords();
  
  elements.forEach(element => {
    if (element.offsetWidth < 50 || element.offsetHeight < 20) return;
    
    const text = element.textContent.toLowerCase();
    const relevanceScore = calculateElementRelevance(text, examKeywords, subjectKeywords);
    
    const threshold = getRelevanceThreshold();
    
    if (relevanceScore >= threshold.highlight) {
      if (!element.classList.contains('examfocus-highlight')) {
        element.classList.add('examfocus-highlight');
        pageStats.highlightCount++;
      }
    } else if (relevanceScore < threshold.blur) {
      if (!element.classList.contains('examfocus-blur')) {
        element.classList.add('examfocus-blur');
        pageStats.blurCount++;
      }
    }
  });
  
  addRelevanceIndicator();
}

function getExamKeywords() {
  const examName = currentSettings.examName === 'custom' 
    ? currentSettings.customExamName 
    : currentSettings.examName;
  
  const examKeywordMap = {
    'SAT': ['sat', 'college board', 'reading', 'writing', 'math', 'score', 'percentile'],
    'ACT': ['act', 'english', 'math', 'reading', 'science', 'score', 'composite'],
    'GRE': ['gre', 'graduate', 'verbal', 'quantitative', 'analytical writing'],
    'GMAT': ['gmat', 'business school', 'mba', 'verbal', 'quantitative', 'integrated reasoning'],
    'MCAT': ['mcat', 'medical', 'biological', 'physical', 'psychological', 'critical analysis'],
    'LSAT': ['lsat', 'law school', 'logical reasoning', 'analytical reasoning', 'reading comprehension'],
    'TOEFL': ['toefl', 'english proficiency', 'reading', 'listening', 'speaking', 'writing'],
    'IELTS': ['ielts', 'english language', 'listening', 'reading', 'writing', 'speaking'],
    'AP': ['ap exam', 'advanced placement', 'college credit'],
    'IB': ['ib', 'international baccalaureate', 'diploma programme'],
    'GATE': ['gate', 'engineering', 'technical', 'aptitude'],
    'JEE': ['jee', 'iit', 'engineering entrance', 'physics', 'chemistry', 'mathematics'],
    'NEET': ['neet', 'medical entrance', 'biology', 'physics', 'chemistry'],
    'UPSC': ['upsc', 'civil services', 'ias', 'ips', 'general studies'],
    'Midterm': ['midterm', 'exam', 'test', 'quiz', 'study'],
    'Final': ['final exam', 'finals', 'semester', 'test']
  };
  
  return examKeywordMap[examName] || [examName.toLowerCase()];
}

function getSubjectKeywords() {
  const subject = currentSettings.subject.toLowerCase();
  const words = subject.split(/\s+/);
  
  const subjectExpansion = {
    'math': ['mathematics', 'algebra', 'geometry', 'calculus', 'equations', 'formulas'],
    'physics': ['mechanics', 'thermodynamics', 'electromagnetism', 'quantum', 'energy', 'force'],
    'chemistry': ['organic', 'inorganic', 'molecules', 'reactions', 'elements', 'compounds'],
    'biology': ['cells', 'genetics', 'ecology', 'evolution', 'anatomy', 'physiology'],
    'history': ['historical', 'century', 'war', 'revolution', 'civilization', 'ancient'],
    'literature': ['novel', 'poetry', 'author', 'theme', 'character', 'literary'],
    'english': ['grammar', 'vocabulary', 'writing', 'reading', 'comprehension', 'essay'],
    'economics': ['market', 'supply', 'demand', 'fiscal', 'monetary', 'gdp'],
    'programming': ['code', 'algorithm', 'function', 'variable', 'loop', 'array'],
    'psychology': ['behavior', 'cognitive', 'mental', 'development', 'research', 'theory']
  };
  
  let keywords = [...words];
  words.forEach(word => {
    if (subjectExpansion[word]) {
      keywords = keywords.concat(subjectExpansion[word]);
    }
  });
  
  return keywords;
}

function calculateElementRelevance(text, examKeywords, subjectKeywords) {
  let score = 0;
  
  examKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      score += 2;
    }
  });
  
  subjectKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      score += 3;
    }
  });
  
  const educationalTerms = ['learn', 'study', 'understand', 'concept', 'theory', 'practice', 
                            'example', 'definition', 'explain', 'solve', 'problem', 'question',
                            'answer', 'key', 'important', 'note', 'remember', 'tip'];
  
  educationalTerms.forEach(term => {
    if (text.includes(term)) {
      score += 1;
    }
  });
  
  return score;
}

function getRelevanceThreshold() {
  const level = currentSettings.focusLevel;
  
  const thresholds = {
    1: { highlight: 3, blur: 1 },    
    2: { highlight: 2, blur: 0 },   
    3: { highlight: 1, blur: -1 }   
  };
  
  return thresholds[level] || thresholds[2];
}

function calculateRelevanceScore(elements) {
  let totalRelevance = 0;
  let totalElements = elements.length;
  
  const examKeywords = getExamKeywords();
  const subjectKeywords = getSubjectKeywords();
  
  elements.forEach(element => {
    const text = element.textContent.toLowerCase();
    totalRelevance += calculateElementRelevance(text, examKeywords, subjectKeywords);
  });
  
  const avgRelevance = totalElements > 0 ? totalRelevance / totalElements : 0;
  
  let percentage = Math.min(Math.round((avgRelevance / 10) * 100), 100);
  pageStats.relevanceScore = percentage + '%';
}

function addRelevanceIndicator() {
  const existing = document.getElementById('examfocus-indicator');
  if (existing) existing.remove();
  
  const indicator = document.createElement('div');
  indicator.id = 'examfocus-indicator';
  indicator.innerHTML = `
    <div class="examfocus-indicator-content">
      <div class="examfocus-indicator-icon">🎯</div>
      <div class="examfocus-indicator-text">
        <strong>ExamFocus Active</strong>
        <span>${currentSettings.examName === 'custom' ? currentSettings.customExamName : currentSettings.examName} - ${currentSettings.subject}</span>
      </div>
    </div>
  `;
  
  document.body.appendChild(indicator);
  
  makeIndicatorDraggable(indicator);
}

function makeIndicatorDraggable(element) {
  let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  
  element.onmousedown = dragMouseDown;
  
  function dragMouseDown(e) {
    e.preventDefault();
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
  }
  
  function elementDrag(e) {
    e.preventDefault();
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    element.style.top = (element.offsetTop - pos2) + "px";
    element.style.right = "auto";
    element.style.bottom = "auto";
    element.style.left = (element.offsetLeft - pos1) + "px";
  }
  
  function closeDragElement() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}