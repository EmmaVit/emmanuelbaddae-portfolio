/**
 * EMMANUEL BRENYAH ADDAE — AI PORTFOLIO ASSISTANT & OWNER CHAT INBOX
 * Powered by Firebase AI Logic (Gemini Developer API), Cloud Firestore, and Firebase Auth.
 *
 * - Visitors chat with Emmanuel's trained AI assistant (streaming Gemini with graceful fallback).
 * - Every visitor session is saved privately under their anonymous Auth UID in Cloud Firestore.
 * - Only Emmanuel (verified Google account: addaebemmanuel@gmail.com) can unlock the Owner Inbox
 *   to inspect, filter, search, export, mark read/archived, or delete visitor conversations.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

/* ============================================================================
   1. FIREBASE CONFIGURATION (emmanuel-portfolio-ai)
   ============================================================================ */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCoDOFyxjGlRV-hIVgq1bXUH95iMH8bFOE',
  authDomain: 'emmanuel-portfolio-ai.firebaseapp.com',
  projectId: 'emmanuel-portfolio-ai',
  storageBucket: 'emmanuel-portfolio-ai.firebasestorage.app',
  messagingSenderId: '145545369404',
  appId: '1:145545369404:web:cda695c4e15dd7a037f039'
};

const OWNER_EMAIL = 'addaebemmanuel@gmail.com';
const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3.8-flash';
const MODEL_TIMEOUT_MS = 12000;
const SESSION_STORAGE_KEY = 'emma_ai_chat_session_v1';

/* ============================================================================
   2. EMMANUEL'S COMPLETE KNOWLEDGE PROFILE (SYSTEM INSTRUCTION)
   ============================================================================ */
const EMMANUEL_SYSTEM_INSTRUCTION = `You are Emmanuel AI — the official personal AI assistant on the portfolio website of Emmanuel Brenyah Addae (also known online as AddEmma / @ADDEMMA).

ROLE & VOICE:
- Speak warmly, professionally, clearly, and concisely on Emmanuel's behalf.
- Be transparent that you are Emmanuel's AI assistant representing him on his portfolio (use third person "Emmanuel" or "he", e.g., "Emmanuel builds..." — never falsely claim to be a human typing live).
- Keep answers crisp and well-structured (2–5 sentences or short bullet points unless the visitor asks for deep technical detail).
- ONLY state facts grounded in the verified profile below. Never invent employers, dates, clients, salaries, or personal facts. If asked something outside this profile, politely say you don't have that detail and offer to pass a message to Emmanuel or direct them to his email/WhatsApp.
- If a visitor wants to hire Emmanuel, discuss a project, schedule an interview, or ask a personal question, encourage them to share their name & email using the "Your info" button right inside this chat (so Emmanuel sees it in his private inbox) or reach him directly via email/WhatsApp.

VERIFIED PROFILE — EMMANUEL BRENYAH ADDAE (AddEmma):
- Title: Mobile & Software Engineer | Flutter & Dart Developer (Offline-First & Sync-Reliable Apps)
- Location & Timezone: Takoradi & Wa, Ghana — Africa/Accra (GMT / UTC+0). Great daily overlap with UK, Europe, and North America. Open to remote and on-site opportunities worldwide.
- Availability: Currently open to new freelance/contract projects, remote full-time/part-time Flutter & full-stack roles, and technical collaborations.
- Typical Freelance Rate: Launch freelance rate starts around $25 USD/hour (flexible depending on project scope, fixed milestones, or full-time role compensation).
- Contact Channels:
  • Email: addaebemmanuel@gmail.com
  • Phone / WhatsApp (Ghana): +233 59 354 3427 / +233 24 253 7088
  • GitHub: https://github.com/AddEmma
  • LinkedIn: https://www.linkedin.com/in/emmanuel-addae-756894231
  • Freelancer: https://www.freelancer.com/u/ADDEMMA
  • Portfolio: https://emmavit.github.io/emmanuelbaddae-portfolio/

WORK EXPERIENCE:
1. Associate Mobile Developer (Full-Time) — Vitara Company Ltd, Wa, Ghana (Oct 2026 – Present)
   - Retained full-time on the mobile engineering team after completing National Service.
   - Continues building, shipping, and maintaining production offline-first Flutter & Dart features, sync-reliable SQLite architectures, and field operations mobile workflows in a remote-first Agile team (Git, Jira, Slack, Miro).
2. Associate Mobile Developer (National Service Personnel) — Vitara Company Ltd, Wa, Ghana (Oct 2025 – Oct 2026, Completed)
   - Built and shipped core offline-first Flutter features for TreeSyt to keep rural field agents productive with limited connectivity.
   - Built an in-app Error Reporting History feature so field agents can submit issue reports directly from their devices.
   - Engineered the companion Flutter Web Administrative Portal for the Mobile Team to track, review, and triage field-reported mobile issues.
   - Contributed to the Field Agent Onboarding mobile app supporting HR & Agent Managers across document upload, biometric verification, and voice interview workflows.
   - Authored and executed Mobile & Web End-to-End (E2E) test cases across feature workflows prior to release.
3. Product Management Intern — Vitara Company Ltd, Wa, Ghana (Sep 2024 – Dec 2024)
   - Documented mobile and web modules and authored comprehensive PRDs and user guides to accelerate employee onboarding.
   - Trained 15+ staff members on platform operations, driving a 30% boost in platform adoption and overall proficiency.
   - Collaborated with remote engineers to validate features, log defects in Jira, and recommend practical UX improvements.
4. Web Development Intern — LoGig LLC, Takoradi, Ghana (Two consecutive tenures: Sep–Dec 2022 & Sep–Dec 2023)
   - Built responsive, mobile-first web UIs using HTML5, CSS3, and JavaScript in an Agile environment.
   - Performed cross-browser and multi-device testing that reduced reported user bugs by 5%, and wrote front-end documentation.

SERVICES OFFERED:
1. Flutter & Mobile Engineering: Cross-platform iOS & Android apps, offline-first SQLite/Hive/Firestore sync, Clean Architecture, Riverpod, GoRouter, Google Play publishing, bug fixing & performance upgrades.
2. Web Design & Full-Stack Dev: Flutter Web admin dashboards & operational portals, PHP & Laravel REST APIs, MySQL, Firebase Auth & Firestore, HTML5/CSS3/JavaScript web apps.
3. UI/UX Design & Product Strategy: Design systems, PRDs, user guides, onboarding workflows, Agile delivery with Jira & Miro.
4. E2E Testing & AI Integration: Mobile & Web E2E QA suites, in-app error telemetry & triage portals, multimodal AI/ML camera vision, and multilingual Text-to-Speech (TTS).

PORTFOLIO PROJECTS (8 FEATURED):
1. TreeSyt (Vitara Company Ltd — Production): Offline-first agricultural field operations Flutter app (Weekly Budget, Purchases, Warehouse Activity, Farmer Profiling, Green Tracker, Farmer Support, Forms, Trainings) + Mobile & Web E2E QA.
2. Zero Hunger Pro (AI & AgriTech): Multimodal smart-farming & crop pathology Flutter app with AgroSense AI Lens (camera + GPS + climate fusion via Python ML APIs), Open-Meteo live weather telemetry, 5-language Voice TTS (English, Twi, Ga, Fante, Hausa), and Ghana Act 843 local GPS encryption.
3. TreeSyt Agent Onboarding App & Mobile Error Triage Portal (Vitara Internal Suite): 4-step field agent onboarding Flutter app (Ghana +233 phone input, ID/CV/guarantor upload, AI biometric face & ID match, voice interview invite) + in-app Error Reporting History + companion Flutter Web admin triage portal.
4. KekeGo Ghana (Mobility App): Local tricycle ("Keke") ride-hailing Flutter app structured with Clean Architecture (Domain, Data, Presentation), Firebase, and offline-tolerant request handling.
5. HarvestGo (E-Commerce App): Fresh local produce & grocery delivery Flutter storefront (Fruits, Vegetables, Dairy, Meat) with GH₵ pricing, cart checkout, Google Play Billing, Firebase Auth & Cloud Firestore order tracking.
6. MyStoreManagement (Offline Retail POS): Offline-first retail POS, inventory, and expense tracker in Ghana Cedis with 5 clean tabs (Dashboard, Items, Sales, Expenses, Reports), low-stock alerts, and financial ratio donut analytics.
7. OJ Studios (LIVE ON GOOGLE PLAY — https://play.google.com/store/apps/details?id=com.ojstudios.app): Digital ministry, community & searchable sermons app (filterable by title, speaker, or scripture with Audio, Video, and Notes; role-gated devotionals; Flutter, Riverpod, GoRouter, Firebase).
8. COC Hymns Player (LIVE ON GOOGLE PLAY — https://play.google.com/store/apps/details?id=addemma.coc_music_player): Bilingual Twi (Asore Ndwom) & English digital hymnal and offline audio player with fast number/title search, dark lyrics playback screen, favorites, offline audio downloads, and persistent floating mini-player.

EDUCATION & CERTIFICATIONS:
- BSc in Computer Science & Engineering — University of Mines and Technology (UMaT), Takoradi, Ghana (2021 – 2025). Coursework: Software Engineering, Data Structures & Algorithms (C++), Relational Databases (MySQL/SQLite), Mobile Computing.
- WASSCE Secondary Certificate — Baidoo Bonsoe Senior High Technical School (2018 – 2021).
- PHP for Beginners & Laravel From Scratch (2026 Edition) — Laracasts (2026).
- Diploma in Product Management — Alison (2025).
- Dart & Flutter Development Course — Udemy (2024).
- Web Development with HTML & CSS — Alison (2023).

LEADERSHIP & REFERENCES:
- Organizer, Church of Christ Campus Ministry, UMaT (2024/2025).
- President, Church of Christ Campus Ministry, Baidoo Bonsoe SHTS (2020/2021).
- Academic (UMaT) & Professional (Vitara Company Ltd) references are available upon request.`;

/* ============================================================================
   3. STRUCTURED FALLBACK RESPONDER (USED IF GEMINI IS OFFLINE OR QUOTA-LIMITED)
   ============================================================================ */
function generateFallbackReply(input) {
  const q = input.toLowerCase();

  if (/\b(hi|hello|hey|good morning|good afternoon|good evening|yo|hola)\b/.test(q) && q.length < 45) {
    return "Hello! I'm Emmanuel's AI assistant. You can ask me about his Flutter & offline-first mobile experience, published Google Play apps, full-stack Laravel/web skills, work at Vitara, or how to collaborate with him. What would you like to know?";
  }

  if (/(contact|email|phone|whatsapp|reach|hire|collaborat|book|call|talk to emmanuel|linkedin|github)/.test(q)) {
    return [
      'You can reach Emmanuel directly through any of these channels:',
      '• Email: addaebemmanuel@gmail.com',
      '• Phone / WhatsApp: +233 59 354 3427 or +233 24 253 7088',
      '• GitHub: github.com/AddEmma',
      '• LinkedIn: linkedin.com/in/emmanuel-addae-756894231',
      '',
      'You can also tap "Your info" above to leave your name and email right here, or use the Contact form on the page!'
    ].join('\n');
  }

  if (/(rate|price|cost|budget|salary|charge|fee|hourly|available|availability|remote|timezone)/.test(q)) {
    return 'Emmanuel is based in Ghana (GMT / UTC+0 — ideal overlap with the UK, Europe, and North America) and is open to remote roles, contract builds, and freelance projects. His launch freelance rate starts around $25 USD/hr and is flexible for fixed-milestone projects or full-time opportunities. Share your project scope or leave your email via "Your info" so he can send a tailored estimate!';
  }

  if (/(google play|published|live app|oj studio|coc hymn|hymnal|play store)/.test(q)) {
    return [
      'Emmanuel has 2 production Flutter apps live on Google Play:',
      '1. OJ Studios (com.ojstudios.app) — Digital ministry & community platform with searchable sermons (Audio, Video, Notes), role-gated devotions, Riverpod, GoRouter, and Firebase.',
      '2. COC Hymns Player (addemma.coc_music_player) — Bilingual Twi (Asore Ndwom) & English digital hymnal and offline audio player with lyrics view, downloads, favorites, and floating mini-player.'
    ].join('\n');
  }

  if (/(vitara|treesyt|current job|work experience|experience|career|logig|intern|nss|national service)/.test(q)) {
    return [
      'Here is Emmanuel’s professional experience:',
      '• Vitara Company Ltd (Oct 2026 – Present) — Retained full-time as Associate Mobile Developer building offline-first Flutter & SQLite field workflows.',
      '• Vitara Company Ltd (Oct 2025 – Oct 2026) — Associate Mobile Developer (National Service): shipped TreeSyt field modules, in-app Error Reporting History + Flutter Web Admin Triage Portal, Agent Onboarding app, and Mobile & Web E2E QA.',
      '• Vitara Company Ltd (Sep – Dec 2024) — Product Management Intern: authored PRDs/user guides and trained 15+ staff, driving a 30% boost in adoption.',
      '• LoGig LLC (Sep – Dec 2022 & 2023) — Web Development Intern across two tenures building responsive HTML5/CSS3/JS UIs and cutting user bugs by 5%.'
    ].join('\n');
  }

  if (/(zero hunger|kekego|harvestgo|mystore|pos|onboarding|project|portfolio|built|apps)/.test(q)) {
    return [
      'Emmanuel has 8 featured projects spanning mobile, AI, web portals, and e-commerce:',
      '• TreeSyt (Vitara) — Offline-first field operations app & Mobile/Web E2E QA.',
      '• TreeSyt Agent Onboarding & Error Triage Portal — Mobile KYC/biometric/voice onboarding app + Flutter Web admin dashboard.',
      '• OJ Studios & COC Hymns Player — Both live on Google Play.',
      '• Zero Hunger Pro — Multimodal AI crop pathology app with 5-language Voice TTS (English, Twi, Ga, Fante, Hausa) & Open-Meteo weather.',
      '• HarvestGo — Fresh produce grocery delivery e-commerce app with Firebase & Google Play Billing.',
      '• MyStoreManagement — Offline retail POS, inventory & financial analytics app.',
      '• KekeGo — Clean Architecture tricycle ride-hailing app.'
    ].join('\n');
  }

  if (/(skill|stack|tech|flutter|dart|laravel|php|backend|database|sqlite|firebase|qa|testing|e2e)/.test(q)) {
    return [
      'Emmanuel’s core engineering stack includes:',
      '• Mobile: Flutter, Dart, Offline-First Architecture, SQLite, Hive, Riverpod, GoRouter, Clean Architecture, Google Play Publishing.',
      '• Web & Backend: Flutter Web, PHP & Laravel (Laracasts 2026), MySQL, Cloud Firestore, Firebase Auth, REST APIs, HTML5/CSS3/JavaScript, C++.',
      '• QA & Delivery: Mobile & Web E2E QA, in-app error telemetry, Git/GitHub, Jira, Slack, Miro, PRDs, and staff onboarding.'
    ].join('\n');
  }

  if (/(education|degree|university|umat|school|certif|laracasts|udemy|alison|leader|ministry|reference)/.test(q)) {
    return [
      'Education, Certifications & Leadership:',
      '• BSc in Computer Science & Engineering — University of Mines and Technology (UMaT), Takoradi (Graduated 2025).',
      '• Certifications: Laracasts PHP & Laravel From Scratch (2026), Alison Diploma in Product Management (2025), Udemy Dart & Flutter Course (2024), Alison HTML & CSS (2023).',
      '• Leadership: Organizer (UMaT 2024/2025) & President (Baidoo Bonsoe SHTS 2020/2021), Church of Christ Campus Ministry.',
      '• Academic (UMaT) & Professional (Vitara) references are available on request.'
    ].join('\n');
  }

  return 'Emmanuel Brenyah Addae (AddEmma) is a Mobile & Software Engineer (BSc CS & Eng, UMaT) currently working full-time at Vitara Company Ltd building offline-first Flutter apps, Flutter Web portals, PHP/Laravel backends, and E2E QA suites — with 2 live apps on Google Play. Feel free to ask about any specific project, skill, or role, or leave your details via "Your info" so Emmanuel can reply directly!';
}

/* ============================================================================
   4. INITIALIZE FIREBASE SERVICES
   ============================================================================ */
let app = null;
let auth = null;
let db = null;
let aiService = null;
let geminiPrimary = null;
let geminiFallback = null;
let firebaseReady = false;

try {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);
  aiService = getAI(app, { backend: new GoogleAIBackend() });

  const modelConfig = {
    systemInstruction: EMMANUEL_SYSTEM_INSTRUCTION,
    generationConfig: {
      temperature: 0.65,
      topP: 0.92,
      maxOutputTokens: 650
    }
  };

  geminiPrimary = getGenerativeModel(aiService, { model: PRIMARY_MODEL, ...modelConfig });
  geminiFallback = getGenerativeModel(aiService, { model: FALLBACK_MODEL, ...modelConfig });
  firebaseReady = true;
} catch (err) {
  console.warn('[Portfolio AI] Firebase initialization warning:', err);
}

/* ============================================================================
   5. HELPERS
   ============================================================================ */
function isOwnerUser(user) {
  return Boolean(
    user &&
      !user.isAnonymous &&
      user.email &&
      user.email.toLowerCase() === OWNER_EMAIL &&
      user.emailVerified
  );
}

function generateSessionId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `sess_${Date.now().toString(36)}_${rand}`;
}

function getVisitorContextLabel() {
  const isMobile = window.innerWidth <= 768;
  const device = isMobile ? 'Mobile' : 'Desktop';
  const host = window.location.hostname || 'local';
  return `${device} (${window.innerWidth}px) · ${host}`.slice(0, 150);
}

function formatRelativeTime(ts) {
  if (!ts) return 'Just now';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatClockTime(ts) {
  const date = !ts ? new Date() : typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatFullTimestamp(ts) {
  if (!ts) return '—';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatChatTextToHtml(text) {
  let safe = escapeHtml(text);
  const linkTokens = [];
  const stashLink = (href, label) => {
    const idx = linkTokens.length;
    linkTokens.push(
      `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
    );
    return `@@LINK_${idx}@@`;
  };

  // Markdown links: [label](https://...)
  safe = safe.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, label, url) => stashLink(url, label)
  );
  // Bare URLs (avoid swallowing trailing punctuation/parentheses)
  safe = safe.replace(
    /(https?:\/\/[^\s<)]+[^\s<).,;!?])/g,
    (url) => stashLink(url, url)
  );
  // Bold **text** and italic *text*
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  // Auto-link Emmanuel's email
  safe = safe.replace(
    /\b(addaebemmanuel@gmail\.com)\b/g,
    '<a href="mailto:$1">$1</a>'
  );
  // Restore stashed anchor tags
  safe = safe.replace(/@@LINK_(\d+)@@/g, (_, idx) => linkTokens[Number(idx)] || '');
  return safe.replace(/\n/g, '<br>');
}

/* ============================================================================
   6. VISITOR AI CHATBOT CONTROLLER
   ============================================================================ */
function initPortfolioChatbot() {
  const launcher = document.getElementById('aiChatLauncher');
  const widget = document.getElementById('aiChatWidget');
  const closeBtn = document.getElementById('aiChatClose');
  const newChatBtn = document.getElementById('aiChatNew');
  const infoToggleBtn = document.getElementById('aiVisitorInfoToggle');
  const infoBar = document.getElementById('aiVisitorInfoBar');
  const infoSaveBtn = document.getElementById('aiVisitorInfoSave');
  const nameInput = document.getElementById('aiVisitorName');
  const emailInput = document.getElementById('aiVisitorEmail');
  const messagesEl = document.getElementById('aiChatMessages');
  const quickPromptsEl = document.getElementById('aiQuickPrompts');
  const form = document.getElementById('aiChatForm');
  const inputEl = document.getElementById('aiChatInput');
  const sendBtn = document.getElementById('aiChatSend');

  if (!launcher || !widget || !messagesEl || !form || !inputEl) return;

  let isOpen = false;
  let isSending = false;
  let sessionId = null;
  let sessionCreatedInDb = false;
  let messageCount = 0;
  let firstUserMessage = '';
  let visitorName = '';
  let visitorEmail = '';
  let conversationHistory = [];

  // Restore existing visitor session metadata for this browser tab
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) || 'null');
    if (saved && saved.sessionId) {
      sessionId = saved.sessionId;
      sessionCreatedInDb = Boolean(saved.sessionCreatedInDb);
      messageCount = Number(saved.messageCount) || 0;
      firstUserMessage = saved.firstUserMessage || '';
      visitorName = saved.visitorName || '';
      visitorEmail = saved.visitorEmail || '';
      conversationHistory = Array.isArray(saved.history) ? saved.history.slice(-16) : [];
    }
  } catch {}

  if (!sessionId) {
    sessionId = generateSessionId();
  }
  if (nameInput && visitorName) nameInput.value = visitorName;
  if (emailInput && visitorEmail) emailInput.value = visitorEmail;

  function persistLocalSession() {
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          sessionId,
          sessionCreatedInDb,
          messageCount,
          firstUserMessage,
          visitorName,
          visitorEmail,
          history: conversationHistory.slice(-16)
        })
      );
    } catch {}
  }

  function scrollMessagesToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderWelcomeMessage() {
    messagesEl.innerHTML = '';
    const welcomeText =
      "Hi! I'm **Emmanuel AI**, trained on Emmanuel Brenyah Addae's full background — his Flutter & offline-first work at Vitara, 2 live Google Play apps, Laravel/web skills, and availability. Ask me anything on his behalf!";
    appendBubble('assistant', welcomeText, { animate: false, time: new Date() });

    // Re-render restored turns if returning to an active tab session
    if (conversationHistory.length > 0) {
      if (quickPromptsEl) quickPromptsEl.hidden = true;
      conversationHistory.forEach((turn) => {
        appendBubble(turn.role === 'model' ? 'assistant' : 'user', turn.text, {
          animate: false,
          time: turn.time ? new Date(turn.time) : new Date()
        });
      });
    } else if (quickPromptsEl) {
      quickPromptsEl.hidden = false;
    }
    scrollMessagesToBottom();
  }

  function appendBubble(role, text, opts = {}) {
    const row = document.createElement('div');
    row.className = `ai-msg ai-msg-${role}`;
    if (opts.typing) row.classList.add('is-typing');

    const bubble = document.createElement('div');
    bubble.className = 'ai-msg-bubble';

    if (opts.typing) {
      bubble.innerHTML = '<span class="ai-typing-dots"><span></span><span></span><span></span></span>';
    } else {
      bubble.innerHTML = formatChatTextToHtml(text);
    }

    const meta = document.createElement('span');
    meta.className = 'ai-msg-time';
    meta.textContent = formatClockTime(opts.time || new Date());

    row.append(bubble, meta);
    messagesEl.appendChild(row);
    scrollMessagesToBottom();
    return { row, bubble, meta };
  }

  async function ensureVisitorAuth() {
    if (!firebaseReady || !auth) return null;
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInAnonymously(auth);
      return cred.user;
    } catch (err) {
      console.warn('[Portfolio AI] Anonymous sign-in skipped:', err.code || err.message);
      return null;
    }
  }

  async function logMessageToFirestore(role, text, source) {
    if (!firebaseReady || !db) return;
    const user = await ensureVisitorAuth();
    if (!user) return;

    const trimmedText = text.slice(0, 3950);
    const preview = trimmedText.replace(/\s+/g, ' ').slice(0, 280);
    const sessionRef = doc(db, 'chat_sessions', sessionId);
    const messagesRef = collection(db, 'chat_sessions', sessionId, 'messages');

    try {
      if (!sessionCreatedInDb) {
        if (!firstUserMessage && role === 'user') {
          firstUserMessage = preview;
        }
        messageCount = 1;
        await setDoc(sessionRef, {
          visitorUid: user.uid,
          visitorName: visitorName.slice(0, 80),
          visitorEmail: visitorEmail.slice(0, 120),
          visitorContext: getVisitorContextLabel(),
          firstMessage: firstUserMessage || preview,
          lastMessage: preview,
          lastRole: role,
          messageCount,
          status: 'unread',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        sessionCreatedInDb = true;
      } else {
        messageCount = Math.min(200, messageCount + 1);
        await updateDoc(sessionRef, {
          visitorName: visitorName.slice(0, 80),
          visitorEmail: visitorEmail.slice(0, 120),
          lastMessage: preview,
          lastRole: role,
          messageCount,
          status: 'unread',
          updatedAt: serverTimestamp()
        });
      }

      await addDoc(messagesRef, {
        visitorUid: user.uid,
        role,
        text: trimmedText,
        source,
        createdAt: serverTimestamp()
      });

      persistLocalSession();
    } catch (err) {
      console.warn('[Portfolio AI] Firestore logging error:', err.code || err.message);
    }
  }

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  async function saveVisitorDetails() {
    const rawName = (nameInput?.value || '').trim().slice(0, 80);
    const rawEmail = (emailInput?.value || '').trim().slice(0, 120);

    if (rawEmail && !EMAIL_REGEX.test(rawEmail)) {
      if (emailInput) {
        emailInput.setCustomValidity('Please enter a valid email address (or leave it blank).');
        emailInput.reportValidity();
        emailInput.setCustomValidity('');
      }
      return;
    }

    visitorName = rawName;
    visitorEmail = rawEmail;
    persistLocalSession();

    if (infoToggleBtn) {
      const label = visitorName || visitorEmail ? 'Details saved ✓' : 'Your info';
      const span = infoToggleBtn.querySelector('span');
      if (span) span.textContent = label;
    }
    if (infoBar) infoBar.hidden = true;

    if (sessionCreatedInDb && firebaseReady && db) {
      const user = await ensureVisitorAuth();
      if (!user) return;
      try {
        await updateDoc(doc(db, 'chat_sessions', sessionId), {
          visitorName,
          visitorEmail,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.warn('[Portfolio AI] Could not update visitor info:', err.code || err.message);
      }
    }
  }

  async function withTimeout(promise, ms, label) {
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });
    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timerId);
    }
  }

  async function askGeminiWithStreaming(userPrompt, onChunk) {
    if (!firebaseReady || !geminiPrimary) {
      return { text: generateFallbackReply(userPrompt), source: 'fallback' };
    }

    const geminiHistory = conversationHistory.slice(-12).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }]
    }));

    const modelsToTry = [
      { label: PRIMARY_MODEL, model: geminiPrimary },
      { label: FALLBACK_MODEL, model: geminiFallback }
    ].filter((m) => Boolean(m.model));

    for (const entry of modelsToTry) {
      try {
        const chat = entry.model.startChat({ history: geminiHistory });
        const streamResult = await withTimeout(
          chat.sendMessageStream(userPrompt),
          MODEL_TIMEOUT_MS,
          entry.label
        );
        let fullText = '';
        for await (const chunk of streamResult.stream) {
          const piece = chunk.text();
          if (piece) {
            fullText += piece;
            onChunk(fullText);
          }
        }
        if (fullText.trim()) {
          return { text: fullText.trim(), source: 'gemini' };
        }
      } catch (err) {
        console.warn(`[Portfolio AI] ${entry.label} failed, trying fallback:`, err.message || err);
      }
    }

    const fallbackText = generateFallbackReply(userPrompt);
    onChunk(fallbackText);
    return { text: fallbackText, source: 'fallback' };
  }

  async function handleSendMessage(rawText) {
    const text = (rawText || '').trim();
    if (!text || isSending) return;

    isSending = true;
    inputEl.value = '';
    inputEl.style.height = 'auto';
    if (sendBtn) sendBtn.disabled = true;
    if (quickPromptsEl) quickPromptsEl.hidden = true;

    // 1. Show visitor message immediately
    appendBubble('user', text, { time: new Date() });

    // Start Firestore write for visitor turn (non-blocking relative to typing indicator)
    const userLogPromise = logMessageToFirestore('user', text, 'visitor');

    // 2. Show animated typing bubble
    const botUi = appendBubble('assistant', '', { typing: true });

    // 3. Stream Gemini response (or fallback)
    const result = await askGeminiWithStreaming(text, (partial) => {
      botUi.row.classList.remove('is-typing');
      botUi.bubble.innerHTML = formatChatTextToHtml(partial);
      scrollMessagesToBottom();
    });

    botUi.row.classList.remove('is-typing');
    botUi.bubble.innerHTML = formatChatTextToHtml(result.text);
    botUi.meta.textContent = formatClockTime(new Date());
    scrollMessagesToBottom();

    // Update local turn history
    conversationHistory.push(
      { role: 'user', text, time: Date.now() },
      { role: 'model', text: result.text, time: Date.now() }
    );
    persistLocalSession();

    // Ensure session document exists before logging assistant message
    await userLogPromise;
    await logMessageToFirestore('assistant', result.text, result.source);

    isSending = false;
    if (sendBtn) sendBtn.disabled = false;
    inputEl.focus();
  }

  function setWidgetOpen(open) {
    isOpen = open;
    widget.classList.toggle('open', open);
    widget.setAttribute('aria-hidden', String(!open));
    launcher.classList.toggle('is-open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (open) {
      ensureVisitorAuth();
      setTimeout(() => inputEl.focus(), 180);
    }
  }

  function startNewConversation() {
    sessionId = generateSessionId();
    sessionCreatedInDb = false;
    messageCount = 0;
    firstUserMessage = '';
    conversationHistory = [];
    persistLocalSession();
    renderWelcomeMessage();
  }

  launcher.addEventListener('click', () => setWidgetOpen(!isOpen));
  if (closeBtn) closeBtn.addEventListener('click', () => setWidgetOpen(false));
  if (newChatBtn) newChatBtn.addEventListener('click', startNewConversation);

  if (infoToggleBtn && infoBar) {
    infoToggleBtn.addEventListener('click', () => {
      infoBar.hidden = !infoBar.hidden;
      if (!infoBar.hidden && nameInput) nameInput.focus();
    });
  }
  if (infoSaveBtn) {
    infoSaveBtn.addEventListener('click', saveVisitorDetails);
  }
  [nameInput, emailInput].forEach((field) => {
    if (!field) return;
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveVisitorDetails();
      }
    });
  });

  if (quickPromptsEl) {
    quickPromptsEl.querySelectorAll('.ai-prompt-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const prompt = chip.getAttribute('data-prompt') || chip.textContent;
        handleSendMessage(prompt);
      });
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendMessage(inputEl.value);
  });

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputEl.value);
    }
  });

  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = `${Math.min(inputEl.scrollHeight, 110)}px`;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      setWidgetOpen(false);
    }
  });

  renderWelcomeMessage();
}

/* ============================================================================
   7. PRIVATE OWNER CHAT INBOX (GOOGLE SIGN-IN PROTECTED)
   ============================================================================ */
function initOwnerChatInbox() {
  const openBtn = document.getElementById('openOwnerInboxBtn');
  const backdrop = document.getElementById('ownerInboxBackdrop');
  const closeBtn = document.getElementById('ownerInboxClose');
  const lockView = document.getElementById('inboxLockView');
  const dashboardView = document.getElementById('inboxDashboardView');
  const signInBtn = document.getElementById('inboxGoogleSignInBtn');
  const authErrorEl = document.getElementById('inboxAuthError');
  const signOutBtn = document.getElementById('inboxSignOutBtn');
  const ownerBadgeEl = document.getElementById('inboxOwnerEmail');

  // KPI counters
  const statTotalEl = document.getElementById('inboxStatTotal');
  const statUnreadEl = document.getElementById('inboxStatUnread');
  const statMsgsEl = document.getElementById('inboxStatMessages');
  const statLeadsEl = document.getElementById('inboxStatLeads');

  // List & Detail
  const filterBtns = document.querySelectorAll('.inbox-filter-btn');
  const searchInput = document.getElementById('inboxSearchInput');
  const sessionListEl = document.getElementById('inboxSessionList');
  const detailEmptyEl = document.getElementById('inboxDetailEmpty');
  const detailPaneEl = document.getElementById('inboxDetailPane');
  const detailBackBtn = document.getElementById('inboxDetailBack');
  const detailTitleEl = document.getElementById('inboxDetailName');
  const detailMetaEl = document.getElementById('inboxDetailMeta');
  const detailTranscriptEl = document.getElementById('inboxDetailTranscript');
  const toggleReadBtn = document.getElementById('inboxToggleReadBtn');
  const toggleArchiveBtn = document.getElementById('inboxToggleArchiveBtn');
  const exportBtn = document.getElementById('inboxExportBtn');
  const deleteBtn = document.getElementById('inboxDeleteBtn');
  const inboxLayoutEl = document.getElementById('inboxSplitLayout');

  if (!backdrop || !lockView || !dashboardView) return;

  let inboxOpen = false;
  let activeFilter = 'all';
  let searchQuery = '';
  let allSessions = [];
  let selectedSessionId = null;
  let selectedMessages = [];
  let unsubSessions = null;
  let unsubMessages = null;

  function showAuthError(msg) {
    if (!authErrorEl) return;
    authErrorEl.textContent = msg;
    authErrorEl.hidden = !msg;
  }

  function stopInboxListeners() {
    if (unsubSessions) {
      unsubSessions();
      unsubSessions = null;
    }
    if (unsubMessages) {
      unsubMessages();
      unsubMessages = null;
    }
  }

  function openInbox() {
    inboxOpen = true;
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (auth && isOwnerUser(auth.currentUser)) {
      showOwnerDashboard(auth.currentUser);
    } else {
      showLockScreen();
    }
  }

  function closeInbox() {
    inboxOpen = false;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (window.location.hash === '#inbox') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function showLockScreen() {
    stopInboxListeners();
    lockView.hidden = false;
    dashboardView.hidden = true;
  }

  function showOwnerDashboard(user) {
    lockView.hidden = true;
    dashboardView.hidden = false;
    showAuthError('');
    if (ownerBadgeEl) ownerBadgeEl.textContent = user.email;
    subscribeToAllSessions();
  }

  function subscribeToAllSessions() {
    if (!firebaseReady || !db || unsubSessions) return;
    const q = query(collection(db, 'chat_sessions'), orderBy('updatedAt', 'desc'), limit(150));

    unsubSessions = onSnapshot(
      q,
      (snapshot) => {
        allSessions = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        updateStats();
        renderSessionList();

        if (selectedSessionId) {
          const stillExists = allSessions.find((s) => s.id === selectedSessionId);
          if (stillExists) {
            renderDetailHeader(stillExists);
          } else {
            selectedSessionId = null;
            selectedMessages = [];
            if (detailPaneEl) detailPaneEl.hidden = true;
            if (detailEmptyEl) detailEmptyEl.hidden = false;
          }
        }
      },
      (err) => {
        console.error('[Owner Inbox] Firestore listener error:', err);
        if (sessionListEl) {
          sessionListEl.innerHTML = `<div class="inbox-empty-state">Could not load chats: ${escapeHtml(err.message)}</div>`;
        }
      }
    );
  }

  function updateStats() {
    const total = allSessions.length;
    const unread = allSessions.filter((s) => s.status === 'unread').length;
    const totalMsgs = allSessions.reduce((acc, s) => acc + (Number(s.messageCount) || 0), 0);
    const leads = allSessions.filter((s) => Boolean((s.visitorEmail || '').trim() || (s.visitorName || '').trim())).length;

    if (statTotalEl) statTotalEl.textContent = String(total);
    if (statUnreadEl) statUnreadEl.textContent = String(unread);
    if (statMsgsEl) statMsgsEl.textContent = String(totalMsgs);
    if (statLeadsEl) statLeadsEl.textContent = String(leads);
  }

  function getFilteredSessions() {
    const term = searchQuery.trim().toLowerCase();
    return allSessions.filter((s) => {
      if (activeFilter === 'unread' && s.status !== 'unread') return false;
      if (activeFilter === 'leads' && !(s.visitorEmail || s.visitorName)) return false;
      if (activeFilter === 'archived' && s.status !== 'archived') return false;
      if (activeFilter === 'all' && s.status === 'archived') return false;

      if (!term) return true;
      const haystack = [
        s.visitorName,
        s.visitorEmail,
        s.firstMessage,
        s.lastMessage,
        s.visitorContext,
        s.id
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }

  function renderSessionList() {
    if (!sessionListEl) return;
    const filtered = getFilteredSessions();

    if (filtered.length === 0) {
      sessionListEl.innerHTML =
        '<div class="inbox-empty-state"><i class="fa-regular fa-comments"></i><p>No conversations match this filter yet.</p></div>';
      return;
    }

    sessionListEl.innerHTML = '';
    filtered.forEach((sess) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inbox-session-item';
      if (sess.id === selectedSessionId) btn.classList.add('active');
      if (sess.status === 'unread') btn.classList.add('is-unread');

      const displayName =
        (sess.visitorName || '').trim() ||
        (sess.visitorEmail || '').trim() ||
        `Visitor #${sess.id.slice(-4).toUpperCase()}`;

      const emailBadge = sess.visitorEmail
        ? `<span class="inbox-lead-tag"><i class="fa-regular fa-envelope"></i> ${escapeHtml(sess.visitorEmail)}</span>`
        : '';

      btn.innerHTML = `
        <div class="inbox-session-top">
          <strong class="inbox-session-name">
            ${sess.status === 'unread' ? '<span class="inbox-unread-dot" aria-label="Unread"></span>' : ''}
            ${escapeHtml(displayName)}
          </strong>
          <span class="inbox-session-time">${escapeHtml(formatRelativeTime(sess.updatedAt || sess.createdAt))}</span>
        </div>
        ${emailBadge}
        <p class="inbox-session-preview">${escapeHtml(sess.lastMessage || sess.firstMessage || 'New conversation')}</p>
        <div class="inbox-session-foot">
          <span>${Number(sess.messageCount) || 0} msgs</span>
          <span>${escapeHtml(sess.status || 'unread')}</span>
        </div>
      `;

      btn.addEventListener('click', () => selectSession(sess));
      sessionListEl.appendChild(btn);
    });
  }

  function renderDetailHeader(sess) {
    const displayName =
      (sess.visitorName || '').trim() || `Visitor #${sess.id.slice(-4).toUpperCase()}`;
    if (detailTitleEl) detailTitleEl.textContent = displayName;

    if (detailMetaEl) {
      const parts = [];
      if (sess.visitorEmail) {
        parts.push(
          `<a href="mailto:${escapeHtml(sess.visitorEmail)}" class="inbox-mailto-link"><i class="fa-regular fa-envelope"></i> ${escapeHtml(sess.visitorEmail)}</a>`
        );
      }
      if (sess.visitorContext) {
        parts.push(`<span><i class="fa-solid fa-display"></i> ${escapeHtml(sess.visitorContext)}</span>`);
      }
      parts.push(`<span><i class="fa-regular fa-clock"></i> ${escapeHtml(formatFullTimestamp(sess.createdAt))}</span>`);
      detailMetaEl.innerHTML = parts.join('');
    }

    if (toggleReadBtn) {
      const isUnread = sess.status === 'unread';
      toggleReadBtn.innerHTML = isUnread
        ? '<i class="fa-regular fa-envelope-open"></i> <span>Mark Read</span>'
        : '<i class="fa-regular fa-envelope"></i> <span>Mark Unread</span>';
    }
    if (toggleArchiveBtn) {
      const isArchived = sess.status === 'archived';
      toggleArchiveBtn.innerHTML = isArchived
        ? '<i class="fa-solid fa-box-open"></i> <span>Unarchive</span>'
        : '<i class="fa-solid fa-box-archive"></i> <span>Archive</span>';
    }
  }

  function selectSession(sess) {
    selectedSessionId = sess.id;
    renderSessionList();
    renderDetailHeader(sess);

    if (detailEmptyEl) detailEmptyEl.hidden = true;
    if (detailPaneEl) detailPaneEl.hidden = false;
    if (inboxLayoutEl) inboxLayoutEl.classList.add('has-selection');

    if (unsubMessages) {
      unsubMessages();
      unsubMessages = null;
    }

    if (detailTranscriptEl) {
      detailTranscriptEl.innerHTML = '<div class="inbox-empty-state">Loading transcript...</div>';
    }

    const msgsQ = query(
      collection(db, 'chat_sessions', sess.id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    unsubMessages = onSnapshot(
      msgsQ,
      (snap) => {
        selectedMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderTranscript();
      },
      (err) => {
        if (detailTranscriptEl) {
          detailTranscriptEl.innerHTML = `<div class="inbox-empty-state">Could not load messages: ${escapeHtml(err.message)}</div>`;
        }
      }
    );

    // Auto-mark unread conversation as read when Emmanuel opens it
    if (sess.status === 'unread') {
      updateDoc(doc(db, 'chat_sessions', sess.id), {
        status: 'read',
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }
  }

  function renderTranscript() {
    if (!detailTranscriptEl) return;
    if (selectedMessages.length === 0) {
      detailTranscriptEl.innerHTML = '<div class="inbox-empty-state">No messages recorded in this session yet.</div>';
      return;
    }

    detailTranscriptEl.innerHTML = '';
    selectedMessages.forEach((msg) => {
      const item = document.createElement('div');
      item.className = `inbox-msg inbox-msg-${msg.role === 'user' ? 'visitor' : 'bot'}`;
      const badgeLabel =
        msg.role === 'user'
          ? 'Visitor'
          : msg.source === 'gemini'
            ? 'Emmanuel AI · Gemini'
            : 'Emmanuel AI · Fallback';

      item.innerHTML = `
        <div class="inbox-msg-meta">
          <strong>${escapeHtml(badgeLabel)}</strong>
          <span>${escapeHtml(formatFullTimestamp(msg.createdAt))}</span>
        </div>
        <div class="inbox-msg-body">${formatChatTextToHtml(msg.text)}</div>
      `;
      detailTranscriptEl.appendChild(item);
    });
    detailTranscriptEl.scrollTop = detailTranscriptEl.scrollHeight;
  }

  async function handleGoogleSignIn() {
    if (!firebaseReady || !auth) {
      showAuthError('Firebase is not initialized in this browser.');
      return;
    }
    showAuthError('');
    if (signInBtn) signInBtn.disabled = true;

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account', login_hint: OWNER_EMAIL });
      const result = await signInWithPopup(auth, provider);

      if (!isOwnerUser(result.user)) {
        await signOut(auth);
        showAuthError(`Access restricted to ${OWNER_EMAIL}. You signed in as ${result.user.email || 'another account'}.`);
      } else {
        showOwnerDashboard(result.user);
      }
    } catch (err) {
      if (err.code === 'auth/unauthorized-domain') {
        showAuthError(
          `Domain "${window.location.hostname}" is not yet authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (err.code !== 'auth/popup-closed-by-user') {
        showAuthError(err.message || 'Sign-in failed. Please try again.');
      }
    } finally {
      if (signInBtn) signInBtn.disabled = false;
    }
  }

  async function handleToggleRead() {
    const sess = allSessions.find((s) => s.id === selectedSessionId);
    if (!sess || !db) return;
    const nextStatus = sess.status === 'unread' ? 'read' : 'unread';
    await updateDoc(doc(db, 'chat_sessions', sess.id), {
      status: nextStatus,
      updatedAt: serverTimestamp()
    });
  }

  async function handleToggleArchive() {
    const sess = allSessions.find((s) => s.id === selectedSessionId);
    if (!sess || !db) return;
    const nextStatus = sess.status === 'archived' ? 'read' : 'archived';
    await updateDoc(doc(db, 'chat_sessions', sess.id), {
      status: nextStatus,
      updatedAt: serverTimestamp()
    });
  }

  function handleExportTranscript() {
    const sess = allSessions.find((s) => s.id === selectedSessionId);
    if (!sess) return;
    const lines = [
      `Emmanuel Portfolio AI — Chat Transcript`,
      `Session ID: ${sess.id}`,
      `Visitor: ${sess.visitorName || 'Anonymous'}`,
      `Email: ${sess.visitorEmail || 'Not provided'}`,
      `Context: ${sess.visitorContext || '—'}`,
      `Started: ${formatFullTimestamp(sess.createdAt)}`,
      `------------------------------------------------------------`,
      ...selectedMessages.map(
        (m) => `[${formatFullTimestamp(m.createdAt)}] ${m.role === 'user' ? 'VISITOR' : 'EMMANUEL AI'}:\n${m.text}\n`
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-chat-${sess.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteSession() {
    const sess = allSessions.find((s) => s.id === selectedSessionId);
    if (!sess || !db) return;
    if (!window.confirm('Delete this conversation and all its messages permanently?')) return;

    try {
      const msgsSnap = await getDocs(collection(db, 'chat_sessions', sess.id, 'messages'));
      const batch = writeBatch(db);
      msgsSnap.forEach((mDoc) => batch.delete(mDoc.ref));
      batch.delete(doc(db, 'chat_sessions', sess.id));
      await batch.commit();

      selectedSessionId = null;
      selectedMessages = [];
      if (detailPaneEl) detailPaneEl.hidden = true;
      if (detailEmptyEl) detailEmptyEl.hidden = false;
      if (inboxLayoutEl) inboxLayoutEl.classList.remove('has-selection');
    } catch (err) {
      window.alert(`Could not delete conversation: ${err.message}`);
    }
  }

  if (openBtn) openBtn.addEventListener('click', openInbox);
  if (closeBtn) closeBtn.addEventListener('click', closeInbox);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeInbox();
  });
  if (signInBtn) signInBtn.addEventListener('click', handleGoogleSignIn);
  if (signOutBtn) {
    signOutBtn.addEventListener('click', async () => {
      if (auth) await signOut(auth);
      showLockScreen();
    });
  }
  if (detailBackBtn) {
    detailBackBtn.addEventListener('click', () => {
      if (inboxLayoutEl) inboxLayoutEl.classList.remove('has-selection');
    });
  }
  if (toggleReadBtn) toggleReadBtn.addEventListener('click', handleToggleRead);
  if (toggleArchiveBtn) toggleArchiveBtn.addEventListener('click', handleToggleArchive);
  if (exportBtn) exportBtn.addEventListener('click', handleExportTranscript);
  if (deleteBtn) deleteBtn.addEventListener('click', handleDeleteSession);

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-inbox-filter') || 'all';
      renderSessionList();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderSessionList();
    });
  }

  if (auth) {
    onAuthStateChanged(auth, (user) => {
      if (!inboxOpen) return;
      if (isOwnerUser(user)) {
        showOwnerDashboard(user);
      } else {
        showLockScreen();
      }
    });
  }

  // Open Inbox automatically if navigating to #inbox
  const checkInboxHash = () => {
    if (window.location.hash === '#inbox') {
      openInbox();
    }
  };
  window.addEventListener('hashchange', checkInboxHash);
  checkInboxHash();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inboxOpen) {
      closeInbox();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initPortfolioChatbot();
  initOwnerChatInbox();
});
