# 🎯 ExamFocus - Smart Exam-Focused Web Filter

**Stop wasting time during study sessions!** ExamFocus is a Chrome extension that intelligently filters web content to highlight exam-relevant information and blur distractions, helping students stay focused on what matters.

![ExamFocus Demo](https://img.shields.io/badge/Status-Active-success)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

### 🎓 **Personalized Exam-Centric Browsing**
- Select your specific exam (SAT, GRE, JEE, NEET, AP, IB, UPSC, or custom)
- Choose your subject area
- Extension analyzes page content and highlights only relevant information

### 💡 **Smart Content Filtering**
- **Highlights** exam-relevant content with visual indicators
- **Blurs** irrelevant sections automatically
- Adjustable filter intensity (Mild, Medium, Strong)

### 📊 **Real-Time Statistics**
- Page relevance score
- Number of highlighted sections
- Number of blurred sections

### 🎨 **Beautiful, Student-Friendly Interface**
- Modern, vibrant design
- Easy-to-use popup controls
- Floating indicator shows filter status
- Drag-and-drop indicator positioning

### ⚡ **Smart Analysis**
- Context-aware content filtering
- Subject-specific keyword recognition
- Educational terminology detection
- Hover to reveal blurred content

## 🚀 Installation

### Option 1: Install from Chrome Web Store (Recommended)
*Coming soon!*

### Option 2: Install Manually (Developer Mode)

1. **Download the Extension**
   ```bash
   # Clone or download this repository
   git clone https://github.com/yourusername/examfocus-extension.git
   ```

2. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the `exam-filter-extension` folder
   - The extension icon should appear in your toolbar

4. **Pin the Extension** (Optional)
   - Click the puzzle icon in Chrome toolbar
   - Find "ExamFocus - Smart Study Filter"
   - Click the pin icon to keep it visible

## 📖 How to Use

### Initial Setup

1. **Click the Extension Icon**
   - Open the ExamFocus popup from your Chrome toolbar

2. **Configure Your Study Session**
   - Select your **Exam Name** from the dropdown (or choose "Custom Exam")
   - Enter your **Subject** (e.g., "Mathematics", "Biology", "Physics")
   - Adjust **Filter Intensity**:
     - **Mild**: Less aggressive filtering, gentle hints
     - **Medium**: Balanced approach (recommended)
     - **Strong**: Very aggressive, maximum focus

3. **Apply the Filter**
   - Click "Apply & Focus" button
   - Or toggle the "Focus Mode" switch

### Using the Filter

Once activated:

- ⭐ **Highlighted sections** = Exam-relevant content (golden glow)
- 👻 **Blurred sections** = Irrelevant content (hover to reveal)
- 🎯 **Floating indicator** = Shows current exam/subject (draggable)

### View Statistics

When the filter is active, you'll see:
- **Page Relevance**: How relevant the current page is to your exam
- **Highlighted**: Number of important sections found
- **Blurred**: Number of distracting sections hidden

### Turn Off the Filter

- Toggle the "Focus Mode" switch off
- Or click the "Reset" button to clear all settings

## 🎓 Supported Exams

ExamFocus comes pre-configured with keywords for popular exams:

**Standardized Tests:**
- SAT, ACT, GRE, GMAT, MCAT, LSAT
- TOEFL, IELTS

**Advanced Placement:**
- AP Exams
- IB (International Baccalaureate)

**Competitive Exams (India):**
- JEE (Joint Entrance Examination)
- NEET (National Eligibility Entrance Test)
- GATE (Graduate Aptitude Test in Engineering)
- UPSC (Civil Services)

**School Exams:**
- Midterm Exams
- Final Exams
- Custom Exams (enter your own)

## 🧠 How It Works

ExamFocus uses intelligent content analysis:

1. **Keyword Recognition**: Identifies exam-specific and subject-specific terms
2. **Context Analysis**: Evaluates surrounding content for relevance
3. **Educational Term Detection**: Recognizes study-related vocabulary
4. **Scoring System**: Assigns relevance scores to page elements
5. **Visual Feedback**: Applies highlighting or blurring based on scores

### Example Analysis

For a student studying **SAT Math**:
- ✅ Highlights: algebra problems, geometry formulas, test strategies
- ❌ Blurs: social media widgets, ads, unrelated news
- 🎯 Focuses: practice questions, concept explanations, tips

## 🎨 Customization

### Filter Intensity Levels

**Mild (Level 1)**
- Subtle highlighting
- Minimal blurring
- Best for: General browsing while studying

**Medium (Level 2)** - Default
- Balanced approach
- Moderate blur effect
- Best for: Focused study sessions

**Strong (Level 3)**
- Aggressive highlighting
- Heavy blur on irrelevant content
- Best for: Intense exam preparation, easily distracted students

### Custom Exams

Don't see your exam? No problem!
1. Select "Custom Exam" from dropdown
2. Enter your exam name
3. Add your subject
4. Extension will analyze content based on your inputs

## 💻 Technical Details

### Built With
- **Manifest V3**: Latest Chrome extension standard
- **Vanilla JavaScript**: No dependencies, lightweight
- **CSS3**: Modern animations and effects
- **Chrome Storage API**: Settings persistence

### Files Structure
```
exam-filter-extension/
├── manifest.json       # Extension configuration
├── popup.html          # Main interface
├── popup.css           # Interface styling
├── popup.js            # UI logic
├── content.js          # Content analysis script
├── content.css         # Content styling
├── background.js       # Background service worker
└── icons/              # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Permissions

ExamFocus requires:
- **storage**: Save your settings
- **activeTab**: Access current page content
- **scripting**: Apply filters to pages

Your privacy is important - we don't collect or transmit any data.

## 🔒 Privacy & Security

- ✅ **No data collection**: Your settings stay on your device
- ✅ **No external servers**: Everything runs locally
- ✅ **No tracking**: We don't monitor your browsing
- ✅ **Open source**: Code is transparent and auditable

## 🐛 Troubleshooting

### Extension Not Working?

1. **Refresh the page** after enabling the filter
2. **Check settings**: Ensure exam and subject are selected
3. **Try different intensity**: Some pages work better with different levels
4. **Disable other extensions**: Check for conflicts

### No Content Highlighted?

- The page might not contain exam-relevant content
- Try adjusting the filter intensity to "Mild"
- Check if you're on an educational website

### Blurred Content Won't Reveal?

- Hover directly over blurred sections
- Try disabling and re-enabling the filter
- Check browser zoom level (should be 100%)

## 🚧 Future Enhancements

We're working on:
- [ ] AI-powered content analysis with Claude API
- [ ] Custom keyword lists
- [ ] Study session timer
- [ ] Progress tracking and analytics
- [ ] Whitelist/blacklist websites
- [ ] Export study notes from highlighted content
- [ ] Multi-subject simultaneous filtering
- [ ] Dark mode
- [ ] Keyboard shortcuts

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

Created with ❤️ for students everywhere

## 🌟 Support

If ExamFocus helps you study better:
- ⭐ Star this repository
- 🐛 Report bugs via Issues
- 💡 Suggest features
- 📢 Share with fellow students

## 📧 Contact

Have questions or suggestions?
- Open an issue on GitHub
- Email: support@examfocus.app (coming soon)

---

**Happy Studying! 🎓📚**

Remember: ExamFocus is a tool to help you focus, but success comes from your dedication and hard work. Use it wisely!