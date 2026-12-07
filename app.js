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

  function authClient() {
    return window.astrovedaSupabase || null;
  }

  function normalizePhoneNumber(value) {
    let phone = String(value || "").trim().replace(/[\s().-]/g, "");
    if (/^\d{10}$/.test(phone)) phone = "+91" + phone;
    else if (/^91\d{10}$/.test(phone)) phone = "+" + phone;
    else if (/^\d{8,15}$/.test(phone)) phone = "+" + phone;
    return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
  }

  function setAccountButton(session) {
    const button = $("#loginBtn");
    if (button) button.textContent = session ? "My account" : "Log in";
  }

  async function showAccount(client, user) {
    const identifier = user.phone || user.email || "verified account";
    const identifierType = user.phone ? "mobile number" : user.email ? "email address" : "account";
    openModal(`
      <div class="eyebrow">ASTROVEDA ACCOUNT</div>
      <h2>You're signed in.</h2>
      <p>Your account is connected to the ${identifierType} <b>${escapeHTML(identifier)}</b>.</p>
      <p>Your birth details are saved in your AstroVeda account when you submit the birth profile form.</p>
      <button class="btn btn-primary" id="accountSignOut">Log out</button>
    `);
    $("#accountSignOut")?.addEventListener("click", async () => {
      const button = $("#accountSignOut");
      button.disabled = true;
      const { error } = await client.auth.signOut();
      if (error) {
        showToast(error.message || "Could not log out. Please retry.");
        button.disabled = false;
        return;
      }
      closeModal();
      showToast("You have been logged out.");
      setAccountButton(null);
    });
  }

  async function showOtpVerification(client, identifier, method) {
    const isPhone = method === "phone";
    const escapedIdentifier = escapeHTML(identifier);
    openModal(`
      <div class="eyebrow">VERIFY YOUR ${isPhone ? "MOBILE NUMBER" : "EMAIL ADDRESS"}</div>
      <h2>Enter your OTP.</h2>
      <p>We sent a verification code to <b>${escapedIdentifier}</b>.</p>
      <form id="otpVerifyForm">
        <div class="field"><label for="loginOtp">6-digit verification code</label><input id="loginOtp" name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></div>
        <p class="form-error" id="otpError" role="alert" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">Verify and sign in</button>
      </form>
      <p class="note">${isPhone ? "SMS delivery depends on the configured provider and your carrier." : "Email delivery depends on Supabase SMTP settings. Public customer emails require custom SMTP."}</p>
      <button class="btn btn-outline" type="button" id="switchLoginMethod">Use ${isPhone ? "email" : "mobile"} instead</button>
    `);
    $("#switchLoginMethod")?.addEventListener("click", () => login(isPhone ? "email" : "phone"));
    $("#otpVerifyForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      const token = $("#loginOtp")?.value.trim();
      const errorNode = $("#otpError");
      const button = $('button[type="submit"]', event.currentTarget);
      const otpText = String(token || "");
      const isSixDigitOtp = otpText.length === 6 &&
        Array.from(otpText).every(char => char >= "0" && char <= "9");
      if (!isSixDigitOtp) {
        errorNode.textContent = "Please enter the 6-digit code.";
        return;
      }
      button.disabled = true;
      button.textContent = "Verifying…";
      const payload = isPhone
        ? { phone: identifier, token, type: "sms" }
        : { email: identifier, token, type: "email" };
      const { data, error } = await client.auth.verifyOtp(payload);
      if (error) {
        errorNode.textContent = error.message || "The code could not be verified.";
        button.disabled = false;
        button.textContent = "Verify and sign in";
        return;
      }
      closeModal();
      setAccountButton(data.session);
      showToast(isPhone ? "Mobile number verified. You're signed in." : "Email verified. You're signed in.");
    });
  }

  async function login(initialMethod = "email", notice = "") {
    const client = authClient();
    if (!client) {
      openModal('<div class="eyebrow">ACCOUNT CONNECTION</div><h2>Supabase is not available.</h2><p>Please refresh the page. If the issue continues, check that the Supabase client scripts are loaded.</p>');
      return;
    }

    const { data: userData, error: userError } = await client.auth.getUser();
    if (!userError && userData.user) {
      await showAccount(client, userData.user);
      return;
    }

    const renderLogin = (method, message = "") => {
      const isPhone = method === "phone";
      openModal(`
        <div class="eyebrow">SECURE CUSTOMER LOGIN</div>
        <h2>Sign in to AstroVeda.</h2>
        <p>Choose how you want to receive your one-time password.</p>
        <div class="login-method-switch" role="group" aria-label="Choose login method">
          <button type="button" class="btn ${isPhone ? "btn-primary" : "btn-outline"}" id="choosePhone">Mobile OTP</button>
          <button type="button" class="btn ${!isPhone ? "btn-primary" : "btn-outline"}" id="chooseEmail">Email Link</button>
        </div>
        ${isPhone ? `
          <form id="phoneLoginForm">
            <div class="field"><label for="loginPhone">Mobile number</label><input id="loginPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+91 98765 43210" maxlength="20" required></div>
            <p class="form-error" id="loginError" role="alert" aria-live="polite">${escapeHTML(message)}</p>
            <button class="btn btn-primary" type="submit">Send SMS OTP</button>
          </form>
          <p class="note">SMS may incur charges after trial units are exhausted. During a Twilio trial, only verified test numbers can receive messages.</p>
        ` : `
          <form id="emailLoginForm">
            <div class="field"><label for="loginEmail">Email address</label><input id="loginEmail" name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required></div>
            <p class="form-error" id="loginError" role="alert" aria-live="polite">${escapeHTML(message)}</p>
            <button class="btn btn-primary" type="submit">Send Sign-in Link</button>
          </form>
          <p class="note">For initial testing, the default Supabase email sends a secure sign-in link to authorized team email addresses. Public customer delivery needs custom SMTP.</p>
        `}
        <p class="note">You can switch to the other method if one delivery channel is unavailable. Using email and phone separately may create separate accounts unless the two identities are linked later.</p>
      `);

      $("#choosePhone")?.addEventListener("click", () => renderLogin("phone"));
      $("#chooseEmail")?.addEventListener("click", () => renderLogin("email"));

      $("#phoneLoginForm")?.addEventListener("submit", async event => {
        event.preventDefault();
        const errorNode = $("#loginError");
        const button = $('button[type="submit"]', event.currentTarget);
        const phone = normalizePhoneNumber($("#loginPhone")?.value);
        if (!phone) {
          errorNode.textContent = "Enter a valid number with country code, for example +919876543210.";
          return;
        }
        button.disabled = true;
        button.textContent = "Sending SMS…";
        const { error } = await client.auth.signInWithOtp({
          phone,
          options: { shouldCreateUser: true }
        });
        if (error) {
          renderLogin("phone", error.message + " You can switch to Email OTP if SMS is not available.");
          return;
        }
        await showOtpVerification(client, phone, "phone");
      });

      $("#emailLoginForm")?.addEventListener("submit", async event => {
        event.preventDefault();
        const errorNode = $("#loginError");
        const button = $('button[type="submit"]', event.currentTarget);
        const email = String($("#loginEmail")?.value || "").trim().toLowerCase();
        const emailParts = email.split("@");
        const emailDomain = emailParts[1] || "";
        const validEmail = emailParts.length === 2 &&
          emailParts[0].length > 0 &&
          emailDomain.length > 3 &&
          emailDomain.includes(".") &&
          !emailDomain.startsWith(".") &&
          !emailDomain.endsWith(".") &&
          !email.includes(" ");
        if (!validEmail) {
          errorNode.textContent = "Please enter a valid email address.";
          return;
        }
        button.disabled = true;
        button.textContent = "Sending link…";
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await client.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: true, emailRedirectTo: redirectTo }
        });
        if (error) {
          renderLogin("email", error.message + " Check Email Auth, the project Site URL and Redirect URLs.");
          return;
        }
        openModal(`
          <div class="eyebrow">CHECK YOUR EMAIL</div>
          <h2>Your sign-in link is on its way.</h2>
          <p>We sent a secure sign-in link to <b>${escapeHTML(email)}</b>.</p>
          <p>Open that inbox in this browser and click <b>Sign in</b>. AstroVeda will reopen with your account signed in automatically. No numeric code is needed for this temporary email-link flow.</p>
          <p class="note">If the link opens another tab, use the same browser where you started login. The destination must be allowed in Supabase Authentication → URL Configuration.</p>
          <button class="btn btn-primary" id="emailLinkDone">Done</button>
        `);
        $("#emailLinkDone")?.addEventListener("click", closeModal);
      });
    };

    renderLogin(initialMethod, notice);
  }

  async function initialiseAuth() {
    const client = authClient();
    if (!client) {
      setAccountButton(null);
      return;
    }
    const { data, error } = await client.auth.getSession();
    if (!error) setAccountButton(data.session);
    client.auth.onAuthStateChange((event, session) => { setAccountButton(session); if (event === "SIGNED_IN" && session?.user?.email) showToast("Email sign-in successful. Welcome to AstroVeda."); });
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

  async function generateKundli(client, birthProfileId) {
    const result = $("#kundliResult");
    const button = $("#generateKundli");
    if (!result || !button) return;
    button.disabled = true;
    button.textContent = "Calculating your Kundli…";
    result.innerHTML = '<p class="note">Resolving birthplace, timezone and planetary positions…</p>';
    try {
      const { data, error } = await client.functions.invoke("kundli-calculate", {
        body: { birth_profile_id: birthProfileId }
      });
      if (error) {
        let message = error.message || "Kundli calculation failed.";
        if (error.context?.json) {
          try {
            const payload = await error.context.json();
            message = payload.error || message;
          } catch (_) { /* Use the SDK message. */ }
        }
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);
      const chart = data?.chart;
      if (!chart) throw new Error("The calculator did not return chart data.");

      const planets = (chart.planets || []).map(item =>
        '<tr><td>' + escapeHTML(item.name) + '</td><td>' +
        escapeHTML(item.sign_sanskrit || item.sign) + ' (' + escapeHTML(item.sign) + ')</td><td>' +
        escapeHTML(Number(item.degree).toFixed(2)) + '°</td><td>' +
        escapeHTML(item.house) + '</td><td>' + (item.retrograde ? 'R' : '—') + '</td></tr>'
      ).join("");
      const houses = (chart.houses || []).map(item =>
        '<div class="kundli-house"><b>House ' + escapeHTML(item.house) + '</b><span>' +
        escapeHTML(item.sign) + '</span></div>'
      ).join("");
      const dasha = chart.vimshottari?.current
        ? '<p><b>Current Mahadasha:</b> ' + escapeHTML(chart.vimshottari.current.lord) +
          '<br><b>Ends:</b> ' + escapeHTML(new Date(chart.vimshottari.current.end).toLocaleDateString()) + '</p>'
        : '<p>Current Mahadasha is outside the displayed birth-cycle window; the dasha sequence is shown below.</p>';
      const dashaRows = (chart.vimshottari?.schedule || []).map(item =>
        '<tr><td>' + escapeHTML(item.lord) + '</td><td>' + escapeHTML(item.years) + ' years</td><td>' +
        escapeHTML(new Date(item.start).toLocaleDateString()) + '</td><td>' +
        escapeHTML(new Date(item.end).toLocaleDateString()) + '</td></tr>'
      ).join("");

      result.innerHTML =
        '<section class="kundli-result"><div class="eyebrow">ASTROVEDA · KUNDLI BETA</div>' +
        '<h3>Your Vedic birth chart</h3><p><b>Lagna:</b> ' + escapeHTML(chart.ascendant.sign_sanskrit) +
        ' (' + escapeHTML(chart.ascendant.sign) + ') · ' + escapeHTML(Number(chart.ascendant.degree).toFixed(2)) + '°</p>' +
        '<p><b>Moon Nakshatra:</b> ' + escapeHTML(chart.moon_nakshatra.name) + ' · Pada ' +
        escapeHTML(chart.moon_nakshatra.pada) + ' · Lord ' + escapeHTML(chart.moon_nakshatra.lord) + '</p>' +
        '<p><b>Birth location:</b> ' + escapeHTML(data.birth_place || "") + '<br><b>Timezone:</b> ' +
        escapeHTML(data.chart.meta.timezone || "") + '</p>' +
        '<h4>Planetary positions</h4><div class="table-scroll"><table class="kundli-table"><thead><tr><th>Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>R</th></tr></thead><tbody>' + planets + '</tbody></table></div>' +
        '<h4>Whole-sign houses</h4><div class="kundli-house-grid">' + houses + '</div>' +
        '<h4>Vimshottari Mahadasha</h4>' + dasha +
        '<div class="table-scroll"><table class="kundli-table"><thead><tr><th>Lord</th><th>Duration</th><th>Start</th><th>End</th></tr></thead><tbody>' + dashaRows + '</tbody></table></div>' +
        '<p class="note">' + escapeHTML(chart.meta.accuracy_notice || "Beta chart; verify against trusted reference charts.") +
        '</p><p class="note">Location lookup powered by Geoapify · OpenStreetMap contributors.</p></section>';
      button.textContent = "Recalculate Kundli";
    } catch (error) {
      result.innerHTML = '<p class="form-error">' + escapeHTML(error.message || "Kundli calculation failed.") + '</p>';
      button.disabled = false;
      button.textContent = "Retry Kundli calculation";
    }
  }

  async function profileForm() {
    const client = authClient();
    if (!client) {
      showToast("Secure account connection is unavailable. Please refresh the website.");
      return;
    }

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError || !sessionData.session) {
      showToast("Please sign in with your mobile number before saving birth details.");
      await login();
      return;
    }

    let profile = readProfile();
    try {
      const { data: profileRow } = await client
        .from("profiles")
        .select("display_name, preferred_language")
        .eq("id", sessionData.session.user.id)
        .maybeSingle();

      const { data: birthRows } = await client
        .from("birth_profiles")
        .select("birth_date, birth_time, birth_city, birth_country")
        .eq("user_id", sessionData.session.user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      if (profileRow) {
        profile.name = profileRow.display_name || profile.name || "";
        profile.language = ({ en: "English", hi: "Hindi", hinglish: "Hinglish" })[profileRow.preferred_language] || "English";
      }
      if (birthRows && birthRows[0]) {
        const savedBirth = birthRows[0];
        profile.dob = savedBirth.birth_date || "";
        profile.time = savedBirth.birth_time || "";
        profile.place = savedBirth.birth_city || "";
        if (savedBirth.birth_country && !profile.place.toLowerCase().includes(savedBirth.birth_country.toLowerCase())) {
          profile.place = profile.place ? profile.place + ", " + savedBirth.birth_country : savedBirth.birth_country;
        }
      }
    } catch (error) {
      console.warn("AstroVeda could not prefill the saved cloud profile:", error);
    }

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
        <div class="consent-row"><input id="profileConsent" name="consent" type="checkbox" required><label for="profileConsent">I consent to AstroVeda saving these birth details to my account so they can be used for astrology features. I understand I can request deletion.</label></div>
        <p class="form-error" id="profileError" role="alert" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">Save birth details →</button>
      </form>
      <p class="note">Your birth details are saved to your signed-in AstroVeda account. Do not enter another person's details without their permission. The chart preview still does not generate verified planetary positions.</p>
    `);

    $("#profileForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      const error = $("#profileError");
      const submitButton = $('button[type="submit"]', form);
      const dob = new Date(`${data.dob}T00:00:00`);
      const today = new Date(); today.setHours(0,0,0,0);
      let message = "";

      if (!data.name?.trim()) message = "Please enter your name.";
      else if (!data.dob || Number.isNaN(dob.getTime())) message = "Please enter a valid date of birth.";
      else if (dob > today) message = "Date of birth cannot be in the future.";
      else if (!data.time) message = "Please enter your birth time.";
      else if (!data.place?.trim()) message = "Please enter your birth city and country.";
      else if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) message = "Please enter a valid email address or leave it blank.";
      else if (!data.consent) message = "Please consent before saving your birth details.";

      if (message) {
        error.textContent = message;
        return;
      }

      data.name = data.name.trim();
      data.place = data.place.trim();
      data.email = (data.email || "").trim();
      submitButton.disabled = true;
      submitButton.textContent = "Saving securely…";
      error.textContent = "";

      try {
        const { data: userData, error: userError } = await client.auth.getUser();
        if (userError) throw userError;
        if (!userData.user) throw new Error("Your session has expired. Please log in again.");

        const languageCode = ({ English: "en", Hindi: "hi", Hinglish: "hinglish" })[data.language] || "en";
        const { error: profileWriteError } = await client.from("profiles").upsert({
          id: userData.user.id,
          display_name: data.name,
          preferred_language: languageCode
        }, { onConflict: "id" });
        if (profileWriteError) throw profileWriteError;

        const placeParts = data.place.split(",").map(part => part.trim()).filter(Boolean);
        const birthPayload = {
          user_id: userData.user.id,
          label: "My birth profile",
          birth_date: data.dob,
          birth_time: data.time,
          birth_time_known: true,
          birth_city: data.place,
          birth_country: placeParts.length > 1 ? placeParts[placeParts.length - 1] : null,
          consented_at: new Date().toISOString()
        };

        const { data: savedRows, error: lookupError } = await client
          .from("birth_profiles")
          .select("id")
          .eq("user_id", userData.user.id)
          .order("created_at", { ascending: false })
          .limit(1);
        if (lookupError) throw lookupError;

        let birthWrite;
        if (savedRows && savedRows.length) {
          birthWrite = await client
            .from("birth_profiles")
            .update(birthPayload)
            .eq("id", savedRows[0].id)
            .eq("user_id", userData.user.id)
            .select("id")
            .single();
        } else {
          birthWrite = await client.from("birth_profiles").insert(birthPayload).select("id").single();
        }
        if (birthWrite.error) throw birthWrite.error;
        const birthProfileId = birthWrite.data.id;

        try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* Ignore unavailable browser storage. */ }

        openModal(`
          <div class="eyebrow">DETAILS SAVED TO YOUR ACCOUNT</div>
          <h2>Your details are saved.</h2>
          <p>Thanks, ${escapeHTML(data.name)}. Your birth profile has been saved to your AstroVeda account.</p>
          <div class="saved-summary"><b>Date:</b> ${escapeHTML(data.dob)}<br><b>Time:</b> ${escapeHTML(data.time)}<br><b>Birthplace:</b> ${escapeHTML(data.place)}</div>
          <button class="btn btn-primary" id="generateKundli">Generate my Vedic Kundli</button>
          <div id="kundliResult" aria-live="polite"></div>
          <button class="btn btn-secondary" id="doneProfile">Done</button>
        `);
        $("#generateKundli")?.addEventListener("click", () => generateKundli(client, birthProfileId));
        $("#doneProfile")?.addEventListener("click", closeModal);
      } catch (saveError) {
        console.error("AstroVeda cloud profile save failed:", saveError);
        error.textContent = saveError.message || "We could not save your details. Please try again.";
        submitButton.disabled = false;
        submitButton.textContent = "Save birth details →";
      }
    });
  }

  async function chat() {
    const client = authClient();
    if (!client) {
      showToast("AstroVeda account connection is unavailable. Please refresh the page.");
      return;
    }
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) {
      showToast("Please sign in before starting an AI conversation.");
      await login();
      return;
    }
    const userId = authData.user.id;

    let language = "hinglish";
    const { data: profileRow } = await client
      .from("profiles")
      .select("preferred_language")
      .eq("id", userId)
      .maybeSingle();
    if (profileRow?.preferred_language) language = profileRow.preferred_language;

    openModal(`
      <div class="eyebrow">ASTROVEDA · AI ASTROLOGY COMPANION</div>
      <h2>What would you like clarity on?</h2>
      <p>Ask in Hindi, Hinglish or English. AI answers are interpretive, not guaranteed predictions.</p>
      <div class="chatbox" id="chatbox" role="log" aria-live="polite" aria-relevant="additions">
        <div class="bubble">Namaste! I’m AstroVeda’s AI companion. Ask about career, relationships or personal growth. For chart-specific interpretation, generate your Kundli first.</div>
      </div>
      <form class="chat-row" id="chatForm">
        <label class="visually-hidden" for="chatQuestion">Your question</label>
        <input id="chatQuestion" name="question" type="text" placeholder="Write your question here..." autocomplete="off" maxlength="1200" required>
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
      <p class="note">AI-generated information, not a human astrologer. No chart-specific details are used unless a verified chart exists in your account.</p>
    `);

    const box = $("#chatbox");
    const form = $("#chatForm");
    const input = $("#chatQuestion");
    const sendButton = $('button[type="submit"]', form);
    const addBubble = (text, kind = "") => {
      const bubble = document.createElement("div");
      bubble.className = kind === "user" ? "bubble user" : "bubble";
      bubble.textContent = text;
      box.appendChild(bubble);
      box.scrollTop = box.scrollHeight;
      return bubble;
    };

    let conversationId = null;
    const { data: recentConversation, error: recentError } = await client
      .from("conversations")
      .select("id, language")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!recentError && recentConversation) {
      conversationId = recentConversation.id;
      language = recentConversation.language || language;
      const { data: savedMessages } = await client
        .from("messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(12);
      if (savedMessages?.length) {
        box.innerHTML = "";
        savedMessages.forEach(message => addBubble(message.content, message.role === "user" ? "user" : ""));
      }
    } else {
      const { data: createdConversation, error: createError } = await client
        .from("conversations")
        .insert({ user_id: userId, title: "AstroVeda conversation", language })
        .select("id")
        .single();
      if (createError || !createdConversation?.id) {
        addBubble("I could not create a conversation for your account. Please refresh and try again.");
        form.querySelector("button").disabled = true;
        return;
      }
      conversationId = createdConversation.id;
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question || sendButton.disabled) return;
      input.value = "";
      input.disabled = true;
      sendButton.disabled = true;
      sendButton.textContent = "Thinking…";
      addBubble(question, "user");
      const pending = addBubble("AstroVeda is preparing your response…");

      try {
        const { error: insertError } = await client.from("messages").insert({
          conversation_id: conversationId,
          user_id: userId,
          role: "user",
          content: question
        });
        if (insertError) throw insertError;

        const { data, error } = await client.functions.invoke("astro-chat", {
          body: { question, language, conversation_id: conversationId }
        });
        if (error) {
          let detail = error.message || "The AI service could not respond.";
          if (error.context?.json) {
            try {
              const body = await error.context.json();
              detail = body.error || detail;
            } catch (_) { /* Keep the SDK error text. */ }
          }
          throw new Error(detail);
        }
        if (data?.error) throw new Error(data.error);
        pending.textContent = data?.reply || "The AI service returned an empty response.";
        box.scrollTop = box.scrollHeight;
      } catch (error) {
        pending.textContent = error.message || "AI is temporarily unavailable. Please try again.";
      } finally {
        input.disabled = false;
        sendButton.disabled = false;
        sendButton.textContent = "Send";
        input.focus();
      }
    });
    input?.focus();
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
    openModal(`<div class="eyebrow">ASTROVEDA · PRIVACY</div><h2>Your details, your choice.</h2><p>AstroVeda uses Supabase Auth for mobile-number sign-in. When you submit the birth profile form and tick the consent box, your name, preferred language and birth details are saved to your AstroVeda account. Access to account records is restricted using database Row Level Security.</p><p>The AI chat on this version is still a scripted demo; it is not a live AI service. Do not submit information about another person unless you have their permission. Avoid relying on astrology for medical, legal or financial decisions.</p><p>For a production launch, AstroVeda still needs a published privacy policy, support contact, deletion/export process, security review and retention schedule. Do not treat this preview as a finished public service.</p>`);
  }

  function showTerms() {
    openModal(`<div class="eyebrow">ASTROVEDA · PREVIEW</div><h2>Terms of use</h2><p>AstroVeda is an early integration preview. Phone OTP and cloud birth-profile saving are implemented in this branch but require SMS-provider setup and deployment before they can be used. The AI chat is scripted, not a live AI astrologer. Astrology is interpretive and must not be treated as a guaranteed prediction or as a substitute for medical, mental-health, legal, financial or other professional advice.</p><p>Paid plans, subscriptions and payment processing are not active. No payment is collected through this preview. Production terms, refund/cancellation rules and consumer disclosures require legal review before launch.</p>`);
  }

  function initialise() {
    bindModalControls();
    $("#headerStart")?.addEventListener("click", profileForm);
    $("#heroStart")?.addEventListener("click", profileForm);
    $("#howStart")?.addEventListener("click", profileForm);
    $("#lastStart")?.addEventListener("click", profileForm);
    $("#loginBtn")?.addEventListener("click", login);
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
    initialiseAuth();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker registration failed:", error));
      }, { once: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialise, { once: true });
  else initialise();
})();
