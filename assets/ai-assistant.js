// Shreyash Verma Portfolio AI Assistant
// Auto-injects UI, handles Gemini API serverless chat with instant local fallback

(function () {
  // Prevent duplicate initialization
  if (window.ShreyashAIInitialized) return;
  window.ShreyashAIInitialized = true;

  // History tracking for multi-turn conversation
  const chatHistory = [];

  // Local fallback knowledge matcher
  function getLocalResponse(msg) {
    const q = msg.toLowerCase();

    if (q.includes('project') || q.includes('built') || q.includes('work') || q.includes('typemind') || q.includes('cluster') || q.includes('spark')) {
      return "Shreyash has built several standout initiatives:\n\n• **TypeMind Spark**: An AI-powered smart typing productivity platform with real-time feedback and speed analytics (Live at [tmspark.vercel.app](https://tmspark.vercel.app)).\n• **Cluster Studio / Labs Spark**: An independent software lab exploring creative engineering and modular systems ([GitHub Repository](https://github.com/Shreyash-Verma16/labs-spark)).\n• **Spark Intelligence**: AI/LLM experimentation platform with cognitive agents (currently in active production).\n• **Algorithms & DSA**: Active problem solver on LeetCode and HackerRank.";
    }

    if (q.includes('skill') || q.includes('stack') || q.includes('language') || q.includes('python') || q.includes('react') || q.includes('tech') || q.includes('java')) {
      return "Shreyash's core technical stack includes:\n\n• **Languages**: Java, Python, JavaScript, TypeScript, C, SQL.\n• **Frameworks & Frontend**: React, Next.js, Node.js, Express, Tailwind CSS, HTML5 Canvas, GSAP.\n• **Platforms & Tools**: Git, GitHub, VS Code, Linux, Vercel, Supabase, Firebase.\n\nHis primary focus is backend engineering and building AI-powered software.";
    }

    if (q.includes('education') || q.includes('college') || q.includes('bca') || q.includes('student') || q.includes('degree') || q.includes('academic')) {
      return "Shreyash is currently a **2nd-year BCA (Bachelor of Computer Applications)** student. He balances academic computer science (Data Structures, OOP, Database Systems) with continuous real-world product engineering and algorithm practice.";
    }

    if (q.includes('creator') || q.includes('youtube') || q.includes('instagram') || q.includes('video') || q.includes('content') || q.includes('edit')) {
      return "As a tech creator, Shreyash produces cinematic short-form software deconstructions and developer stories:\n\n• **YouTube**: [youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA](https://www.youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA)\n• **Instagram**: [@techwith_shreyash](https://www.instagram.com/techwith_shreyash/)\n• **Production Tools**: Premiere Pro, DaVinci Resolve, CapCut, and Blender.";
    }

    if (q.includes('cricket') || q.includes('sport') || q.includes('gym') || q.includes('fitness') || q.includes('hobby') || q.includes('interest')) {
      return "Beyond software, Shreyash is an athlete:\n\n• **Cricket**: Top-order batsman at an academy near his colony, having played 25 matches with 1,196 runs and a **47.84 batting average**.\n• **Fitness**: Daily gym resistance training for posture, stamina, and mental grit.\n• **Focus & Clarity**: Lo-fi/ambient soundscapes for deep flow states, plus reading biographies and mental models.";
    }

    if (q.includes('contact') || q.includes('email') || q.includes('hire') || q.includes('message') || q.includes('linkedin') || q.includes('reach') || q.includes('collaborat')) {
      return "You can get in touch with Shreyash directly:\n\n• **Email**: shreyashverma1000@gmail.com\n• **LinkedIn**: [linkedin.com/in/shreyash-verma-9b791b400](https://www.linkedin.com/in/shreyash-verma-9b791b400)\n• **GitHub**: [github.com/Shreyash-Verma16](https://github.com/Shreyash-Verma16)\n• **Direct Message**: You can also use the contact form at the bottom of the page!";
    }

    if (q.includes('who is') || q.includes('about') || q.includes('shreyash') || q.includes('bio') || q.includes('intro')) {
      return "Shreyash Verma is a BCA student, software developer, and content creator based in India. He builds AI-powered software products like **TypeMind Spark**, trains consistently as an athlete, and documents his journey building software.";
    }

    // STRICT GUARDRAIL: Refuse off-topic questions
    return "I am specifically trained to answer questions about **Shreyash Verma's portfolio**, projects, skills, education, and background.\n\nFeel free to ask about his software builds, tech stack, cricket & fitness, or how to get in touch with him!";
  }

  // Helper to format text with Markdown links and bold text safely (no attribute injection)
  function formatMarkdown(text) {
    if (!text) return '';
    let escaped = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    // Bold text: **text**
    escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Markdown Links: [text](url) — strictly allow http(s) URLs with no quotes/spaces
    escaped = escaped.replace(/\[([^\]]+)\]\((https?:\/\/[^\s"'<>()]+)\)/g, (_, label, url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    // Raw URLs: https://... (skip URLs already inside href="...")
    escaped = escaped.replace(/(^|[\s(>])(https?:\/\/[^\s"'<>]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');

    // Newlines to line breaks
    escaped = escaped.replace(/\n\n/g, '<div class="h-2"></div>');
    escaped = escaped.replace(/\n/g, '<br/>');

    return escaped;
  }

  // Inject UI into DOM once DOM is ready
  function initChatWidget() {
    // 1. Create floating trigger button
    const launcher = document.createElement('div');
    launcher.id = 'shreyash-ai-launcher';
    launcher.setAttribute('role', 'button');
    launcher.setAttribute('aria-label', 'Open Portfolio AI Assistant');
    launcher.innerHTML = `
      <div class="ai-launcher-avatar">
        <img src="https://i.ibb.co/mrk9d9TV/channels4-profile.jpg" alt="Shreyash Avatar" />
        <span class="ai-pulse-dot"></span>
      </div>
      <div class="ai-launcher-text">
        <span class="ai-launcher-title">
          <span>Ask AI</span>
          <i class="fa-solid fa-wand-magic-sparkles text-[10px] text-amber-400"></i>
        </span>
        <span class="ai-launcher-subtitle">Portfolio Guide</span>
      </div>
    `;
    document.body.appendChild(launcher);

    // 2. Create Modal Window
    const modal = document.createElement('div');
    modal.id = 'shreyash-ai-modal';
    modal.innerHTML = `
      <!-- Header -->
      <div class="ai-modal-header">
        <div class="ai-header-info">
          <div class="ai-launcher-avatar" style="width:30px; height:30px;">
            <img src="https://i.ibb.co/mrk9d9TV/channels4-profile.jpg" alt="Shreyash" />
            <span class="ai-pulse-dot" style="width:8px; height:8px;"></span>
          </div>
          <div class="ai-header-titles">
            <span class="ai-header-name">
              <span>Shreyash AI</span>
              <i class="fa-solid fa-sparkles text-amber-400 text-[10px]"></i>
            </span>
            <span class="ai-header-badge">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
              Online • Portfolio Guardrails Active
            </span>
          </div>
        </div>
        <div class="ai-header-actions">
          <button id="ai-clear-btn" class="ai-action-btn" title="Clear Conversation" aria-label="Clear Conversation">
            <i class="fa-solid fa-rotate-right"></i>
          </button>
          <button id="ai-close-btn" class="ai-action-btn" title="Close Assistant" aria-label="Close Assistant">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <!-- Quick Suggestion Chips -->
      <div class="ai-suggestions-bar">
        <button class="ai-chip" data-query="What are Shreyash's top projects?">🚀 Top Projects</button>
        <button class="ai-chip" data-query="What technical skills and languages does he use?">💻 Tech Stack</button>
        <button class="ai-chip" data-query="Tell me about his BCA education">🎓 BCA Journey</button>
        <button class="ai-chip" data-query="What are his sports and fitness habits?">🏏 Cricket & Fitness</button>
        <button class="ai-chip" data-query="How can I contact Shreyash?">📬 Contact Info</button>
      </div>

      <!-- Messages Stream -->
      <div class="ai-messages-container" id="ai-messages-list">
        <div class="ai-msg bot">
          Hi! 👋 I'm Shreyash's portfolio AI assistant. Ask me anything about his projects (like <strong>TypeMind Spark</strong>), coding skills, BCA journey, or how to connect!
        </div>
      </div>

      <!-- Input Footer -->
      <div class="ai-modal-footer">
        <form class="ai-input-form" id="ai-chat-form">
          <input type="text" id="ai-user-input" class="ai-input-field" maxlength="1000" placeholder="Ask about projects, skills, background..." autocomplete="off" />
          <button type="submit" id="ai-send-button" class="ai-send-btn" title="Send message" aria-label="Send message">
            <i class="fa-solid fa-arrow-up"></i>
          </button>
        </form>
        <div class="ai-guardrail-notice">
          Strictly trained on Shreyash Verma's portfolio
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Elements
    const closeBtn = document.getElementById('ai-close-btn');
    const clearBtn = document.getElementById('ai-clear-btn');
    const messagesList = document.getElementById('ai-messages-list');
    const form = document.getElementById('ai-chat-form');
    const input = document.getElementById('ai-user-input');
    const sendBtn = document.getElementById('ai-send-button');
    const chips = modal.querySelectorAll('.ai-chip');

    // Toggle Open/Close
    function toggleModal() {
      const isOpen = modal.classList.contains('is-open');
      if (isOpen) {
        modal.classList.remove('is-open');
      } else {
        modal.classList.add('is-open');
        setTimeout(() => input.focus(), 200);
      }
    }

    launcher.addEventListener('click', toggleModal);
    closeBtn.addEventListener('click', () => modal.classList.remove('is-open'));

    // Clear Conversation
    clearBtn.addEventListener('click', () => {
      chatHistory.length = 0;
      messagesList.innerHTML = `
        <div class="ai-msg bot">
          Conversation refreshed! What would you like to know about Shreyash?
        </div>
      `;
    });

    // Auto-scroll
    function scrollToBottom() {
      messagesList.scrollTop = messagesList.scrollHeight;
    }

    // Append Message
    function appendMessage(text, role) {
      const msgDiv = document.createElement('div');
      msgDiv.className = `ai-msg ${role}`;
      msgDiv.innerHTML = formatMarkdown(text);
      messagesList.appendChild(msgDiv);
      scrollToBottom();
      return msgDiv;
    }

    // Show Typing Indicator
    function showTyping() {
      const typingDiv = document.createElement('div');
      typingDiv.className = 'ai-typing-indicator';
      typingDiv.id = 'ai-typing';
      typingDiv.innerHTML = `
        <span class="ai-typing-dot"></span>
        <span class="ai-typing-dot"></span>
        <span class="ai-typing-dot"></span>
      `;
      messagesList.appendChild(typingDiv);
      scrollToBottom();
    }

    function removeTyping() {
      const typingEl = document.getElementById('ai-typing');
      if (typingEl) typingEl.remove();
    }

    // Handle Send
    async function handleSendMessage(userText) {
      const text = userText || input.value.trim();
      if (!text) return;

      appendMessage(text, 'user');
      if (!userText) input.value = '';
      sendBtn.disabled = true;
      showTyping();

      chatHistory.push({ role: 'user', text: text });

      let aiReply = '';

      try {
        // Attempt Serverless API Call to Vercel Gemini endpoint
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history: chatHistory })
        });

        if (response.ok) {
          const data = await response.json();
          if (data && data.reply) {
            aiReply = data.reply;
          }
        }
      } catch (err) {
        // Network / Local file error - seamless fallback below
      }

      // If API didn't return (e.g. testing locally, offline, or key not added in Vercel yet)
      if (!aiReply) {
        // Simulate natural response latency
        await new Promise(r => setTimeout(r, 450));
        aiReply = getLocalResponse(text);
      }

      removeTyping();
      appendMessage(aiReply, 'bot');
      chatHistory.push({ role: 'model', text: aiReply });
      sendBtn.disabled = false;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSendMessage();
    });

    // Chip Click Handlers
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        const query = chip.getAttribute('data-query');
        if (query) handleSendMessage(query);
      });
    });
  }

  // Initialize on DOMContentLoaded or immediately if already loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatWidget);
  } else {
    initChatWidget();
  }
})();
