(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const modal = $("#modal");
  const modalContent = $("#modalContent");
  const toast = $("#toast");
  const STORAGE_KEY = "astroveda_preview_profile_v1";
  let lastFocused = null;
  let toastTimer = null;

  const cities = [
    "Delhi, India","New Delhi, India","Gurugram, Haryana, India","Noida, Uttar Pradesh, India",
    "Faridabad, Haryana, India","Mumbai, Maharashtra, India","Pune, Maharashtra, India",
    "Bengaluru, Karnataka, India","Hyderabad, Telangana, India","Chennai, Tamil Nadu, India",
    "Kolkata, West Bengal, India","Ahmedabad, Gujarat, India","Jaipur, Rajasthan, India",
    "Lucknow, Uttar Pradesh, India","Kanpur, Uttar Pradesh, India","Patna, Bihar, India",
    "Chandigarh, India","Amritsar, Punjab, India","Ludhiana, Punjab, India",
    "Indore, Madhya Pradesh, India","Bhopal, Madhya Pradesh, India","Nagpur, Maharashtra, India",
    "Surat, Gujarat, India","Vadodara, Gujarat, India","Nashik, Maharashtra, India",
    "Goa, India","Kochi, Kerala, India","Thiruvananthapuram, Kerala, India",
    "Coimbatore, Tamil Nadu, India","Visakhapatnam, Andhra Pradesh, India",
    "Bhubaneswar, Odisha, India","Ranchi, Jharkhand, India","Dehradun, Uttarakhand, India",
    "Shimla, Himachal Pradesh, India","Srinagar, Jammu and Kashmir, India","Guwahati, Assam, India",
    "Siliguri, West Bengal, India","Varanasi, Uttar Pradesh, India","Agra, Uttar Pradesh, India",
    "Meerut, Uttar Pradesh, India","Jodhpur, Rajasthan, India","Udaipur, Rajasthan, India",
    "London, United Kingdom","New York, USA","Los Angeles, USA","Toronto, Canada",
    "Vancouver, Canada","Dubai, UAE","Abu Dhabi, UAE","Singapore","Sydney, Australia",
    "Melbourne, Australia","Auckland, New Zealand","Doha, Qatar","Riyadh, Saudi Arabia",
    "Paris, France","Berlin, Germany","Amsterdam, Netherlands","Tokyo, Japan","Hong Kong",
    "Kathmandu, Nepal","Dhaka, Bangladesh"
  ];

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[char]);
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function readProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn("AstroVeda preview storage is unavailable:", error);
      return {};
    }
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      return true;
    } catch (error) {
      console.warn("AstroVeda could not save preview details:", error);
      showToast("Browser storage is unavailable. Please check privacy settings.");
      return false;
    }
  }

  function openModal(markup) {
    if (!modal || !modalContent) return;
    lastFocused = document.activeElement;
    modalContent.innerHTML = markup;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    $("#close")?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function bindModalControls() {
    $("#close")?.addEventListener("click", closeModal);
    modal?.addEventListener("click", event => {
      if (event.target === modal) closeModal();
    });
    document.addEventListener("keydown", event => {
      if (!modal?.classList.contains("show")) return;
      if (event.key === "Escape") {
        closeModal();
        return;
      }
      if (event.key === "Tab") {
        const focusable = $$('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]', modal)
          .filter(el => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
    });
  }

  function profileForm() {
    const profile = readProfile();
    openModal(`
      <div class="eyebrow">YOUR PERSONAL STARTING POINT</div>
      <h2>Let's create your chart.</h2>
      <p>Enter your birth details carefully. Birth time and birthplace affect chart calculations.</p>
      <form id="profileForm" novalidate>
        <div class="field"><label for="profileName">Name</label><input id="profileName" name="name" value="${escapeHTML(profile.name || "")}" placeholder="Your name" autocomplete="name" maxlength="80" required></div>
        <div class="field"><label for="profileEmail">Email (optional)</label><input id="profileEmail" name="email" type="email" value="${escapeHTML(profile.email || "")}" placeholder="you@example.com" autocomplete="email" maxlength="254"></div>
        <div class="field"><label for="profileDob">Date of birth</label><input id="profileDob" name="dob" type="date" value="${escapeHTML(profile.dob || "")}" max="${new Date().toISOString().slice(0,10)}" required></div>
        <div class="field"><label for="profileTime">Time of birth</label><input id="profileTime" name="time" type="time" value="${escapeHTML(profile.time || "")}" required><small class="field-hint">Use local birth time. If unknown, do not guess; an accurate chart may not be possible.</small></div>
        <div class="field"><label for="birthPlace">Birth city / country</label><input id="birthPlace" name="place" list="cityOptions" value="${escapeHTML(profile.place || "")}" placeholder="Start typing, e.g. Gurugram" autocomplete="off" maxlength="120" required><datalist id="cityOptions">${cities.map(city => `<option value="${escapeHTML(city)}"></option>`).join("")}</datalist><small class="field-hint">Suggestions are a starter list, not a live global city lookup. If your city is missing, enter its full city and country name.</small></div>
        <div class="field"><label for="profileLanguage">Preferred language</label><select id="profileLanguage" name="language"><option ${profile.language === "English" ? "selected" : ""}>English</option><option ${profile.language === "Hindi" ? "selected" : ""}>Hindi</option><option ${profile.language === "Hinglish" ? "selected" : ""}>Hinglish</option></select></div>
        <p class="form-error" id="profileError" role="alert" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">Save birth details →</button>
      </form>
      <p class="note">Preview only: details are stored in this browser on this device. There is no secure customer account or server database in this preview. Avoid entering sensitive real customer information.</p>
    `);

    $("#profileForm")?.addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      const error = $("#profileError");
      const dob = new Date(`${data.dob}T00:00:00`);
      const today = new Date(); today.setHours(0,0,0,0);

      let message = "";
      if (!data.name?.trim()) message = "Please enter your name.";
      else if (!data.dob || Number.isNaN(dob.getTime())) message = "Please enter a valid date of birth.";
      else if (dob > today) message = "Date of birth cannot be in the future.";
      else if (!data.time) message = "Please enter your birth time.";
      else if (!data.place?.trim()) message = "Please enter your birth city and country.";
      else if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) message = "Please enter a valid email address or leave it blank.";

      if (message) {
        error.textContent = message;
        return;
      }
      data.name = data.name.trim();
      data.place = data.place.trim();
      data.email = (data.email || "").trim();
      if (!saveProfile(data)) return;

      openModal(`
        <div class="eyebrow">DETAILS SAVED ON THIS DEVICE</div>
        <h2>Your details are saved.</h2>
        <p>Thanks, ${escapeHTML(data.name)}. Your information is saved in this browser preview.</p>
        <div class="saved-summary"><b>Date:</b> ${escapeHTML(data.dob)}<br><b>Time:</b> ${escapeHTML(data.time)}<br><b>Birthplace:</b> ${escapeHTML(data.place)}</div>
        <p><b>Why is the full Kundli not shown?</b><br>The live preview does not yet include a validated astronomical calculation engine, city coordinates or historical timezone resolution. It would be misleading to invent planetary positions, Lagna, houses or Dasha. Those must be implemented and tested before a real chart can be generated.</p>
        <button class="btn btn-primary" id="doneProfile">Done</button>
      `);
      $("#doneProfile")?.addEventListener("click", closeModal);
    });
  }

  function chat() {
    openModal(`
      <div class="eyebrow">AI ASTROLOGY COMPANION · DEMO</div>
      <h2>What would you like clarity on?</h2>
      <p>Type your question in the box below. Press Enter or tap Send.</p>
      <div class="chatbox" id="chatbox" role="log" aria-live="polite" aria-relevant="additions">
        <div class="bubble">Namaste! I'm AstroVeda's AI companion preview. You can explore career, relationships or personal growth. What is on your mind?</div>
      </div>
      <form class="chat-row" id="chatForm">
        <label class="visually-hidden" for="chatQuestion">Your question</label>
        <input id="chatQuestion" name="question" type="text" placeholder="Write your question here..." autocomplete="off" maxlength="1000" required>
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
      <p class="note">Demo only: replies are scripted, not generated by a live AI model. No real birth-chart context is used.</p>
    `);
    $("#chatForm")?.addEventListener("submit", event => {
      event.preventDefault();
      const input = $("#chatQuestion");
      const question = input?.value.trim();
      if (!question) return;
      const box = $("#chatbox");
      const userBubble = document.createElement("div");
      userBubble.className = "bubble user";
      userBubble.textContent = question;
      const replyBubble = document.createElement("div");
      replyBubble.className = "bubble";
      replyBubble.textContent = "Thanks for sharing. In the full service, AstroVeda will explain verified chart factors in context. This preview cannot calculate your chart or provide a personalised reading. Treat astrology as reflection, not certainty.";
      box.append(userBubble, replyBubble);
      input.value = "";
      box.scrollTop = box.scrollHeight;
      input.focus();
    });
    $("#chatQuestion")?.focus();
  }

  const pageContent = {
    chart: ["Vedic birth chart", "A real chart needs your birth date, exact local time, birthplace coordinates, historical timezone and a validated ephemeris. Those calculations are not connected in this preview."],
    daily: ["Daily reflection", "A gentle sample prompt for the day. This is not based on current planetary transits or your personal chart."],
    match: ["Love & compatibility", "Explore relationship dynamics as a reflective tool, not a verdict about a relationship. Personal compatibility calculations are not connected."],
    career: ["Career insights", "Reflect on strengths, motivations and professional themes. This is not a career guarantee or a substitute for career advice."],
    voice: ["Voice companion", "This uses your browser's built-in text-to-speech if available. It is not a live AI voice conversation."]
  };

  function explorePage(key) {
    const content = pageContent[key];
    if (!content) return;
    let controls = "";
    if (key === "voice") {
      controls = `<div class="field"><label for="voiceText">Sample text</label><textarea id="voiceText">Welcome to AstroVeda. Your journey begins with curiosity.</textarea></div><div class="field"><label for="voiceChoice">Voice preference</label><select id="voiceChoice"><option value="female">Female, if available</option><option value="male">Male, if available</option></select></div>`;
    } else if (key === "daily") {
      controls = `<div class="field"><label for="zodiacSign">Your zodiac sign</label><select id="zodiacSign">${["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"].map(sign => `<option>${sign}</option>`).join("")}</select></div>`;
    } else {
      controls = `<div class="field"><label for="exploreDetail">What would you like to explore?</label><textarea id="exploreDetail" maxlength="1000" placeholder="Share only what you feel comfortable sharing..."></textarea></div>`;
    }

    openModal(`<div class="eyebrow">EXPLORE ASTROVEDA · PREVIEW</div><h2>${content[0]}</h2><p>${content[1]}</p>${controls}<button class="btn btn-primary" id="continueExplore">${key === "voice" ? "Play voice sample" : "Continue →"}</button><div id="exploreResult" aria-live="polite"></div><p class="note">Preview only. No personalised prediction or validated chart calculation is performed.</p>`);

    $("#continueExplore")?.addEventListener("click", () => {
      const result = $("#exploreResult");
      if (key === "voice") {
        if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
          result.textContent = "Your browser does not support built-in speech playback. Try a current version of Chrome, Edge or Safari.";
          return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance($("#voiceText").value.trim());
        const voices = window.speechSynthesis.getVoices();
        const wanted = $("#voiceChoice").value === "female" ? /female|woman/i : /male|man/i;
        const voice = voices.find(item => wanted.test(item.name));
        if (voice) utterance.voice = voice;
        utterance.onerror = () => { result.textContent = "The browser could not play this voice sample."; };
        window.speechSynthesis.speak(utterance);
        result.textContent = "Browser speech playback requested. Voice availability depends on your device and browser.";
      } else if (key === "daily") {
        result.textContent = `${$("#zodiacSign").value} · Sample reflection: Choose one priority, communicate with care and leave room for a new perspective. This is generic sample text, not a calculated horoscope.`;
      } else {
        result.textContent = "Your request is ready for the future personalised service. Real chart calculations and live AI are not connected yet.";
      }
    });
  }

  function setupMobileMenu() {
    const button = $("#mobileMenu");
    const nav = $(".navlinks");
    if (!button || !nav) return;
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("mobile-open", !expanded);
      button.textContent = expanded ? "☰" : "×";
    });
    $$("a", nav).forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("mobile-open");
      button.setAttribute("aria-expanded", "false");
      button.textContent = "☰";
    }));
  }

  function showPrivacy() {
    openModal(`<div class="eyebrow">ASTROVEDA · PREVIEW</div><h2>Privacy notice</h2><p>This preview stores the birth details you submit in local browser storage on this device. It does not create an account or send details to an AstroVeda server. Anyone with access to this browser profile may be able to access locally stored details. Avoid entering sensitive real customer information.</p><p>Before public customer launch, AstroVeda needs a reviewed privacy policy, explicit consent, secure authentication, server-side access controls, encryption in transit and at rest, retention/deletion workflows, incident response and applicable legal review.</p>`);
  }

  function showTerms() {
    openModal(`<div class="eyebrow">ASTROVEDA · PREVIEW</div><h2>Terms of use</h2><p>This website is a demonstration. Sample content is not a real personalised reading. Astrology is interpretive and must not be treated as guaranteed prediction or as a substitute for medical, mental-health, legal, financial or other professional advice.</p><p>Paid plans, subscriptions and payment processing are not active. No payment is collected through this preview. Production terms, refund/cancellation rules and consumer disclosures require legal review before launch.</p>`);
  }

  function initialise() {
    bindModalControls();
    $("#headerStart")?.addEventListener("click", profileForm);
    $("#heroStart")?.addEventListener("click", profileForm);
    $("#howStart")?.addEventListener("click", profileForm);
    $("#lastStart")?.addEventListener("click", profileForm);
    $("#loginBtn")?.addEventListener("click", () => showToast("Secure customer login is not connected in this preview."));
    $("#tryChat")?.addEventListener("click", chat);
    $$("[data-open]").forEach(button => button.addEventListener("click", () => {
      const key = button.dataset.open;
      if (key === "chat") chat(); else explorePage(key);
    }));
    $("#freePlan")?.addEventListener("click", () => explorePage("daily"));
    $("#plusPlan")?.addEventListener("click", () => showToast("Early access registration will be enabled after the backend is connected."));
    $("#premiumPlan")?.addEventListener("click", () => showToast("Early access registration will be enabled after the backend is connected."));
    $("#privacy")?.addEventListener("click", event => { event.preventDefault(); showPrivacy(); });
    $("#terms")?.addEventListener("click", event => { event.preventDefault(); showTerms(); });
    $("#contactLink")?.addEventListener("click", event => {
      event.preventDefault();
      openModal("<h2>Contact AstroVeda</h2><p>Customer support email will be published before production launch. This preview does not yet have a support inbox.</p>");
    });
    setupMobileMenu();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker registration failed:", error));
      }, { once: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialise, { once: true });
  else initialise();
})();
