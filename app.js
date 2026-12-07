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

  const cityDirectory = [
    { city:"Saharanpur", state:"Uttar Pradesh", country:"India", aliases:["सहारनपुर","Saharanpur"] },
    { city:"Delhi", state:"Delhi", country:"India", aliases:["दिल्ली","New Delhi","नई दिल्ली"] },
    { city:"Gurugram", state:"Haryana", country:"India", aliases:["गुरुग्राम","Gurgaon","गुड़गांव"] },
    { city:"Noida", state:"Uttar Pradesh", country:"India", aliases:["नोएडा"] },
    { city:"Faridabad", state:"Haryana", country:"India", aliases:["फरीदाबाद"] },
    { city:"Ghaziabad", state:"Uttar Pradesh", country:"India", aliases:["गाजियाबाद","ग़ाज़ियाबाद"] },
    { city:"Meerut", state:"Uttar Pradesh", country:"India", aliases:["मेरठ"] },
    { city:"Muzaffarnagar", state:"Uttar Pradesh", country:"India", aliases:["मुजफ्फरनगर","मुज़फ्फरनगर"] },
    { city:"Dehradun", state:"Uttarakhand", country:"India", aliases:["देहरादून"] },
    { city:"Haridwar", state:"Uttarakhand", country:"India", aliases:["हरिद्वार"] },
    { city:"Roorkee", state:"Uttarakhand", country:"India", aliases:["रुड़की"] },
    { city:"Lucknow", state:"Uttar Pradesh", country:"India", aliases:["लखनऊ"] },
    { city:"Kanpur", state:"Uttar Pradesh", country:"India", aliases:["कानपुर"] },
    { city:"Agra", state:"Uttar Pradesh", country:"India", aliases:["आगरा"] },
    { city:"Varanasi", state:"Uttar Pradesh", country:"India", aliases:["वाराणसी","Banaras","काशी"] },
    { city:"Prayagraj", state:"Uttar Pradesh", country:"India", aliases:["प्रयागराज","Allahabad","इलाहाबाद"] },
    { city:"Bareilly", state:"Uttar Pradesh", country:"India", aliases:["बरेली"] },
    { city:"Moradabad", state:"Uttar Pradesh", country:"India", aliases:["मुरादाबाद"] },
    { city:"Aligarh", state:"Uttar Pradesh", country:"India", aliases:["अलीगढ़"] },
    { city:"Mathura", state:"Uttar Pradesh", country:"India", aliases:["मथुरा"] },
    { city:"Jaipur", state:"Rajasthan", country:"India", aliases:["जयपुर"] },
    { city:"Jodhpur", state:"Rajasthan", country:"India", aliases:["जोधपुर"] },
    { city:"Udaipur", state:"Rajasthan", country:"India", aliases:["उदयपुर"] },
    { city:"Kota", state:"Rajasthan", country:"India", aliases:["कोटा"] },
    { city:"Mumbai", state:"Maharashtra", country:"India", aliases:["मुंबई","Bombay"] },
    { city:"Pune", state:"Maharashtra", country:"India", aliases:["पुणे"] },
    { city:"Nagpur", state:"Maharashtra", country:"India", aliases:["नागपुर"] },
    { city:"Nashik", state:"Maharashtra", country:"India", aliases:["नासिक"] },
    { city:"Bengaluru", state:"Karnataka", country:"India", aliases:["बेंगलुरु","Bangalore"] },
    { city:"Mysuru", state:"Karnataka", country:"India", aliases:["मैसूर","Mysore"] },
    { city:"Hyderabad", state:"Telangana", country:"India", aliases:["हैदराबाद"] },
    { city:"Chennai", state:"Tamil Nadu", country:"India", aliases:["चेन्नई","Madras"] },
    { city:"Coimbatore", state:"Tamil Nadu", country:"India", aliases:["कोयंबटूर"] },
    { city:"Kolkata", state:"West Bengal", country:"India", aliases:["कोलकाता","Calcutta"] },
    { city:"Siliguri", state:"West Bengal", country:"India", aliases:["सिलीगुड़ी"] },
    { city:"Ahmedabad", state:"Gujarat", country:"India", aliases:["अहमदाबाद"] },
    { city:"Surat", state:"Gujarat", country:"India", aliases:["सूरत"] },
    { city:"Vadodara", state:"Gujarat", country:"India", aliases:["वडोदरा","Baroda"] },
    { city:"Rajkot", state:"Gujarat", country:"India", aliases:["राजकोट"] },
    { city:"Indore", state:"Madhya Pradesh", country:"India", aliases:["इंदौर"] },
    { city:"Bhopal", state:"Madhya Pradesh", country:"India", aliases:["भोपाल"] },
    { city:"Gwalior", state:"Madhya Pradesh", country:"India", aliases:["ग्वालियर"] },
    { city:"Jabalpur", state:"Madhya Pradesh", country:"India", aliases:["जबलपुर"] },
    { city:"Patna", state:"Bihar", country:"India", aliases:["पटना"] },
    { city:"Gaya", state:"Bihar", country:"India", aliases:["गया"] },
    { city:"Ranchi", state:"Jharkhand", country:"India", aliases:["रांची"] },
    { city:"Jamshedpur", state:"Jharkhand", country:"India", aliases:["जमशेदपुर"] },
    { city:"Bhubaneswar", state:"Odisha", country:"India", aliases:["भुवनेश्वर"] },
    { city:"Cuttack", state:"Odisha", country:"India", aliases:["कटक"] },
    { city:"Guwahati", state:"Assam", country:"India", aliases:["गुवाहाटी"] },
    { city:"Chandigarh", state:"Chandigarh", country:"India", aliases:["चंडीगढ़"] },
    { city:"Amritsar", state:"Punjab", country:"India", aliases:["अमृतसर"] },
    { city:"Ludhiana", state:"Punjab", country:"India", aliases:["लुधियाना"] },
    { city:"Jalandhar", state:"Punjab", country:"India", aliases:["जालंधर"] },
    { city:"Shimla", state:"Himachal Pradesh", country:"India", aliases:["शिमला"] },
    { city:"Srinagar", state:"Jammu and Kashmir", country:"India", aliases:["श्रीनगर"] },
    { city:"Jammu", state:"Jammu and Kashmir", country:"India", aliases:["जम्मू"] },
    { city:"Kochi", state:"Kerala", country:"India", aliases:["कोच्चि","Cochin"] },
    { city:"Thiruvananthapuram", state:"Kerala", country:"India", aliases:["तिरुवनंतपुरम","Trivandrum"] },
    { city:"Visakhapatnam", state:"Andhra Pradesh", country:"India", aliases:["विशाखापत्तनम","Vizag"] },
    { city:"Vijayawada", state:"Andhra Pradesh", country:"India", aliases:["विजयवाड़ा"] },
    { city:"Goa", state:"Goa", country:"India", aliases:["गोवा","Panaji","पणजी"] },
    { city:"London", state:"England", country:"United Kingdom", aliases:[] },
    { city:"New York", state:"New York", country:"United States", aliases:["NYC"] },
    { city:"Toronto", state:"Ontario", country:"Canada", aliases:[] },
    { city:"Dubai", state:"Dubai", country:"United Arab Emirates", aliases:[] },
    { city:"Singapore", state:"Singapore", country:"Singapore", aliases:[] },
    { city:"Sydney", state:"New South Wales", country:"Australia", aliases:[] },
    { city:"Kathmandu", state:"Bagmati", country:"Nepal", aliases:["काठमांडू"] },
    { city:"Dhaka", state:"Dhaka", country:"Bangladesh", aliases:["ढाका"] }
  ].map(item => ({
    ...item,
    label: [item.city, item.state, item.country].filter(Boolean).join(", "),
    search: [item.city, item.state, item.country, ...(item.aliases || [])].join(" ").normalize("NFKC").toLocaleLowerCase()
  }));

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

  async function ensureGuestSession(client) {
    const { data: currentData, error: currentError } = await client.auth.getSession();
    if (currentError) throw currentError;
    if (currentData.session) return currentData.session;

    const { data: guestData, error: guestError } = await client.auth.signInAnonymously();
    if (guestError || !guestData?.session) {
      const detail = guestError?.message || "Supabase did not create a guest session.";
      throw new Error(
        "Guest Mode is not enabled yet. In Supabase open Authentication → Sign In / Providers → Anonymous Sign-ins, switch it ON, save, then retry. (" + detail + ")"
      );
    }
    return guestData.session;
  }

  function normalizePhoneNumber(value) {
    let phone = String(value || "").trim().replace(/[\s().-]/g, "");
    if (/^\d{10}$/.test(phone)) phone = "+91" + phone;
    else if (/^91\d{10}$/.test(phone)) phone = "+" + phone;
    else if (/^\d{8,15}$/.test(phone)) phone = "+" + phone;
    return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
  }

  function citySearchText(value) {
    return String(value || "").normalize("NFKC").toLocaleLowerCase().trim();
  }

  function localCityMatches(query) {
    const needle = citySearchText(query);
    if (!needle) return [];
    return cityDirectory
      .filter(item => item.search.includes(needle))
      .slice(0, 7)
      .map(item => ({
        label: item.label + (item.aliases?.length ? " · " + item.aliases[0] : ""),
        city: item.city,
        state: item.state,
        country: item.country,
        latitude: null,
        longitude: null,
        timezone_id: null,
        source: "local"
      }));
  }

  function bindCityAutocomplete(input, client) {
    const list = $("#citySuggestions");
    const help = $("#cityHelp");
    if (!input || !list) return () => null;

    let selected = null;
    let items = [];
    let activeIndex = -1;
    let debounceTimer = null;
    let requestNumber = 0;

    const close = () => {
      list.hidden = true;
      list.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      activeIndex = -1;
    };

    const draw = (query, remoteItems = []) => {
      const localItems = localCityMatches(query);
      const unique = new Map();
      [...localItems, ...remoteItems].forEach(item => {
        const key = [item.city, item.state, item.country].join("|").toLocaleLowerCase();
        if (!item.city) return;
        if (!unique.has(key)) {
          unique.set(key, item);
        } else if (item.source === "geoapify") {
          const existing = unique.get(key);
          unique.set(key, {
            ...existing,
            latitude: item.latitude,
            longitude: item.longitude,
            timezone_id: item.timezone_id,
            confidence_city_level: item.confidence_city_level,
            liveLocation: true
          });
        }
      });
      items = [...unique.values()].slice(0, 8);
      if (!items.length) {
        if (query.trim().length >= 2) {
          list.innerHTML = '<div class="city-empty">No matching city yet. Add the city, state and country, or try another spelling.</div>';
          list.hidden = false;
          input.setAttribute("aria-expanded", "true");
        } else {
          close();
        }
        return;
      }
      list.innerHTML = items.map((item, index) =>
        '<button type="button" class="city-option" role="option" aria-selected="false" data-city-index="' + index + '">' +
          '<span class="city-option-name">' + escapeHTML(item.city) + '</span>' +
          '<span class="city-option-meta">' + escapeHTML([item.state, item.country].filter(Boolean).join(", ")) + '</span>' +
          (item.source === "local" ? '<span class="city-option-alias">' + escapeHTML((cityDirectory.find(c => c.city === item.city && c.state === item.state)?.aliases || [])[0] || "") + '</span>' : '') +
        '</button>'
      ).join("");
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      activeIndex = -1;
    };

    const choose = index => {
      const item = items[index];
      if (!item) return;
      selected = item;
      input.value = [item.city, item.state, item.country].filter(Boolean).join(", ");
      input.dataset.citySelected = "true";
      close();
      if (help) help.textContent = "Selected city: " + input.value + ". You can change it by typing again.";
    };

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", "citySuggestions");
    input.setAttribute("aria-expanded", "false");

    input.addEventListener("focus", () => {
      const existingQuery = input.value.trim();
      if (existingQuery.length >= 2) draw(existingQuery);
    });

    input.addEventListener("input", () => {
      selected = null;
      delete input.dataset.citySelected;
      const query = input.value.trim();
      draw(query);
      if (help) help.textContent = "Search in English or Hindi. Choose a city suggestion to save its state and country. Live suggestions by Geoapify; map data attribution: OpenStreetMap.";
      requestNumber++;
      const thisRequest = requestNumber;
      clearTimeout(debounceTimer);
      if (query.length < 3) return;
      debounceTimer = setTimeout(async () => {
        if (!client) return;
        try {
          const { data, error } = await client.functions.invoke("location-suggest", { body: { query } });
          if (thisRequest !== requestNumber || input.value.trim() !== query) return;
          if (!error && Array.isArray(data?.suggestions)) {
            draw(query, data.suggestions);
          } else if (help && localCityMatches(query).length === 0) {
            let detail = "";
            try {
              const payload = await error?.context?.json?.();
              if (payload?.code === "GEOCODING_NOT_CONFIGURED") detail = " Add GEOAPIFY_API_KEY in Supabase Function Secrets to enable worldwide suggestions.";
            } catch (_) { /* Keep the generic fallback hint. */ }
            help.textContent = "No local city match was found." + detail + " You can still enter the full city, state and country.";
          }
        } catch (error) {
          console.warn("AstroVeda live city suggestions unavailable:", error);
          if (help && localCityMatches(query).length === 0) {
            help.textContent = "Live city suggestions are unavailable. Enter the full city, state and country, or try again later.";
          }
        }
      }, 750);
    });

    list.addEventListener("click", event => {
      const option = event.target.closest("[data-city-index]");
      if (!option) return;
      choose(Number(option.dataset.cityIndex));
    });
    list.addEventListener("pointerdown", event => {
      if (event.target.closest("[data-city-index]")) event.preventDefault();
    });

    input.addEventListener("keydown", event => {
      if (list.hidden || !items.length) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        activeIndex = Math.min(activeIndex + 1, items.length - 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        activeIndex = Math.max(activeIndex - 1, 0);
      } else if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();
        choose(activeIndex);
        return;
      } else if (event.key === "Escape") {
        close();
        return;
      } else {
        return;
      }
      $(".city-option", list).forEach((option, index) => {
        option.setAttribute("aria-selected", index === activeIndex ? "true" : "false");
      });
    });

    input.addEventListener("blur", () => {
      setTimeout(() => {
        if (!list.contains(document.activeElement)) close();
      }, 120);
    });

    return () => selected;
  }

  function setAccountButton(session) {
    const button = $("#loginBtn");
    if (button) {
      const guest = session?.user?.is_anonymous === true;
      button.textContent = guest ? "Guest mode" : session ? "My account" : "Log in";
      button.setAttribute("aria-label", guest ? "View your temporary guest session" : session ? "Open your AstroVeda account" : "Log in to AstroVeda");
      button.dataset.signedIn = session ? "true" : "false";
      button.dataset.guest = guest ? "true" : "false";
    }
  }

  async function refreshAuthState() {
    const client = authClient();
    if (!client) return;
    try {
      const { data, error } = await client.auth.getSession();
      if (!error) setAccountButton(data.session || null);
    } catch (error) {
      console.warn("AstroVeda could not refresh the login state:", error);
    }
  }

  function showGuestSessionInfo(client = authClient()) {
    openModal(`
      <div class="eyebrow">ASTROVEDA · GUEST MODE</div>
      <h2>You’re exploring without an account.</h2>
      <p>Your chart and chat are attached to a temporary guest session. Secure it with your email before recharging so you can recover it later.</p>
      <button class="btn btn-primary" id="guestSecureAccount">Secure account & recharge</button>
      <button class="btn btn-outline" id="guestContinue">Continue exploring</button>
      <p class="note">Your existing guest birth profile and conversation stay with the same account when you verify your email.</p>
    `);
    $("#guestSecureAccount")?.addEventListener("click", () => beginGuestAccountLink(client));
    $("#guestContinue")?.addEventListener("click", closeModal);
  }

  async function getWalletBalancePaise(client, userId) {
    const { data, error } = await client
      .from("wallet_ledger")
      .select("entry_type, amount_paise")
      .eq("user_id", userId);
    if (error) throw error;
    return (data || []).reduce((balance, entry) => {
      const amount = Number(entry.amount_paise || 0);
      return balance + (entry.entry_type === "debit" ? -amount : amount);
    }, 0);
  }

  function beginGuestAccountLink(client) {
    openModal(`
      <div class="eyebrow">SECURE YOUR ASTROVEDA SESSION</div>
      <h2>Save your chat and recharge safely.</h2>
      <p>Verify your email to turn this temporary guest session into a permanent account. Your existing guest user ID, birth profile and chat history stay attached to the same account.</p>
      <form id="guestAccountLinkForm">
        <div class="field"><label for="guestAccountEmail">Email address</label><input id="guestAccountEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required></div>
        <p class="form-error" id="guestAccountLinkError" role="alert" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">Send secure verification link</button>
      </form>
      <p class="note">Use the same browser and device when opening the email link. Public customer email delivery requires configured SMTP.</p>
    `);

    $("#guestAccountLinkForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      const button = $('button[type="submit"]', event.currentTarget);
      const errorNode = $("#guestAccountLinkError");
      const email = String($("#guestAccountEmail")?.value || "").trim().toLowerCase();
      if (!email || !email.includes("@") || email.endsWith("@")) {
        errorNode.textContent = "Enter a valid email address.";
        return;
      }
      button.disabled = true;
      button.textContent = "Sending verification link…";
      const { data: currentData, error: currentError } = await client.auth.getUser();
      if (currentError || !currentData.user?.is_anonymous) {
        errorNode.textContent = "This guest session has changed. Refresh the page and try again.";
        button.disabled = false;
        button.textContent = "Send secure verification link";
        return;
      }

      const redirectTo = window.location.origin + window.location.pathname;
      const { error } = await client.auth.updateUser(
        { email },
        { emailRedirectTo: redirectTo }
      );
      if (error) {
        errorNode.textContent = error.message || "The verification email could not be sent.";
        button.disabled = false;
        button.textContent = "Send secure verification link";
        return;
      }

      try { localStorage.setItem("astroveda_recharge_after_guest_link", "1"); } catch (_) { /* Best effort only. */ }
      openModal(`
        <div class="eyebrow">CHECK YOUR EMAIL</div>
        <h2>One step left.</h2>
        <p>We sent a verification link to <b>${escapeHTML(email)}</b>.</p>
        <p>Open it in the same Safari browser on this iPhone. Your guest session will become a permanent account without changing its user ID, so your saved birth profile and chat history stay linked.</p>
        <button class="btn btn-primary" id="guestLinkDone">Done</button>
      `);
      $("#guestLinkDone")?.addEventListener("click", closeModal);
    });
  }

  async function openRazorpayCheckout(client, user) {
    if (!user || user.is_anonymous) {
      beginGuestAccountLink(client);
      return;
    }
    try {
      const existingBalance = await getWalletBalancePaise(client, user.id);
      if (existingBalance > 0) {
        openModal(
          '<div class="eyebrow">ASTROVEDA WALLET</div>' +
          '<h2>Your credits are safe.</h2>' +
          '<div class="wallet-balance-card"><span>Available credits</span><strong>₹' + (existingBalance / 100).toFixed(2) + '</strong></div>' +
          '<p>We are finalising paid chat pricing and wallet usage rules. No further recharge is needed right now.</p>' +
          '<button class="btn btn-primary" id="walletCreditsDone">Done</button>'
        );
        $("#walletCreditsDone")?.addEventListener("click", closeModal);
        return;
      }
    } catch (error) {
      openModal('<div class="eyebrow">WALLET CHECK</div><h2>Recharge is temporarily unavailable.</h2><p>' + escapeHTML(error.message || "Wallet balance could not be checked.") + '</p>');
      return;
    }
    if (typeof window.Razorpay !== "function") {
      openModal('<div class="eyebrow">PAYMENT CONNECTION</div><h2>Checkout is unavailable.</h2><p>Please refresh AstroVeda and try again.</p>');
      return;
    }

    openModal('<div class="eyebrow">ASTROVEDA · STARTER RECHARGE</div><h2>Creating your secure payment order…</h2><p>Please keep this page open.</p>');
    const { data: order, error: orderError } = await client.functions.invoke("razorpay-create-order", {
      body: { package_id: "starter_99" }
    });
    if (orderError || !order?.order_id || !order?.key_id) {
      let message = order?.error || orderError?.message || "Could not create the Razorpay order.";
      if (orderError?.context?.json) {
        try {
          const detail = await orderError.context.json();
          message = detail.error || message;
        } catch (_) { /* Keep the SDK message. */ }
      }
      openModal('<div class="eyebrow">RECHARGE NOT STARTED</div><h2>Payment order could not be created.</h2><p>' + escapeHTML(message) + '</p><p class="note">No payment has been taken. Please check the Razorpay Test Mode keys in Supabase Function Secrets.</p><button class="btn btn-primary" id="rechargeErrorDone">Got it</button>');
      $("#rechargeErrorDone")?.addEventListener("click", closeModal);
      return;
    }

    closeModal();
    const checkout = new window.Razorpay({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      name: order.name || "AstroVeda",
      description: order.description || "Starter Recharge",
      order_id: order.order_id,
      prefill: order.prefill || {},
      theme: { color: "#c8874b" },
      retry: { enabled: true },
      handler: async paymentResponse => {
        openModal('<div class="eyebrow">VERIFYING PAYMENT</div><h2>Please wait…</h2><p>Razorpay is confirming your payment. Do not pay again.</p>');
        const { data: verified, error: verifyError } = await client.functions.invoke("razorpay-verify-payment", {
          body: paymentResponse
        });

        if (verifyError) {
          let message = verifyError.message || "Payment confirmation is still pending.";
          if (verifyError.context?.json) {
            try {
              const detail = await verifyError.context.json();
              message = detail.error || message;
            } catch (_) { /* Keep the SDK message. */ }
          }
          openModal('<div class="eyebrow">PAYMENT STATUS</div><h2>We are confirming your payment.</h2><p>' + escapeHTML(message) + '</p><p class="note">Do not make another payment. Razorpay will also notify AstroVeda through its signed webhook.</p><button class="btn btn-primary" id="paymentStatusDone">Done</button>');
          $("#paymentStatusDone")?.addEventListener("click", closeModal);
          return;
        }

        if (verified?.status === "paid") {
          let balanceText = "₹119.00";
          try {
            const { data: authData } = await client.auth.getUser();
            if (authData.user) {
              const balance = await getWalletBalancePaise(client, authData.user.id);
              balanceText = "₹" + (balance / 100).toFixed(2);
            }
          } catch (_) { /* Payment confirmation takes priority over balance display. */ }

          openModal(
            '<div class="eyebrow">ASTROVEDA · PAYMENT VERIFIED</div>' +
            '<h2>Recharge successful!</h2>' +
            '<div class="recharge-success-amount">₹99 <span>+ ₹20 bonus</span></div>' +
            '<p><b>₹119.00 AstroVeda credits</b> have been added to your wallet.</p>' +
            '<p>Your current wallet balance: <b>' + escapeHTML(balanceText) + '</b>.</p>' +
            '<p class="note">Credits are for AstroVeda services only and are not cash-withdrawable or transferable. Paid chat usage pricing is being finalised; no credits have been spent yet.</p>' +
            '<button class="btn btn-primary" id="paymentSuccessDone">Done</button>'
          );
          $("#paymentSuccessDone")?.addEventListener("click", closeModal);
        } else {
          openModal('<div class="eyebrow">PAYMENT PROCESSING</div><h2>Payment is not captured yet.</h2><p>Wallet credits will be added only after Razorpay confirms the captured payment. Please do not pay again.</p><button class="btn btn-primary" id="paymentPendingDone">Done</button>');
          $("#paymentPendingDone")?.addEventListener("click", closeModal);
        }
      },
      modal: {
        ondismiss: () => showToast("Checkout closed. No wallet credit was added.")
      }
    });

    checkout.on("payment.failed", response => {
      const description = response?.error?.description || "The payment did not complete.";
      openModal('<div class="eyebrow">PAYMENT NOT COMPLETED</div><h2>No recharge was added.</h2><p>' + escapeHTML(description) + '</p><button class="btn btn-primary" id="paymentFailedDone">Close</button>');
      $("#paymentFailedDone")?.addEventListener("click", closeModal);
    });

    checkout.open();
  }

  async function showAccount(client, user) {
    const identifier = user.phone || user.email || "verified account";
    const identifierType = user.phone ? "mobile number" : user.email ? "email address" : "account";
    let balancePaise = 0;
    let balanceText = "₹0.00";
    try {
      balancePaise = await getWalletBalancePaise(client, user.id);
      balanceText = "₹" + (balancePaise / 100).toFixed(2);
    } catch (_) { /* The account remains accessible if wallet lookup is unavailable. */ }

    openModal(`
      <div class="eyebrow">ASTROVEDA ACCOUNT</div>
      <h2>You're signed in.</h2>
      <p>Your account is connected to the ${identifierType} <b>${escapeHTML(identifier)}</b>.</p>
      <div class="wallet-balance-card"><span>AstroVeda wallet balance</span><strong>${escapeHTML(balanceText)}</strong></div>
      ${balancePaise > 0
        ? '<button class="btn btn-outline" id="accountRecharge" disabled>Credits available · Recharge paused</button>'
        : '<button class="btn btn-primary" id="accountRecharge">Recharge ₹99 · Get ₹20 bonus</button>'}
      <p class="note">Wallet credits are for AstroVeda services only. Paid chat usage pricing is being finalised.</p>
      <button class="btn btn-outline" id="accountSignOut">Log out</button>
    `);
    $("#accountRecharge")?.addEventListener("click", () => openRazorpayCheckout(client, user));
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
      if (userData.user.is_anonymous === true) {
        showGuestSessionInfo(client);
      } else {
        await showAccount(client, userData.user);
      }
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
          const rawMessage = String(error.message || "");
          const lowerMessage = rawMessage.toLowerCase();
          let friendlyMessage = rawMessage;
          if (lowerMessage.includes("rate limit") || lowerMessage.includes("over_email_send_rate_limit")) {
            friendlyMessage = "Supabase's free built-in email sender has reached its project limit (2 emails per hour). Please stop retrying for now. You can use an existing signed-in browser session, or configure Custom SMTP for reliable email delivery.";
          } else if (lowerMessage.includes("email_address_not_authorized")) {
            friendlyMessage = "Supabase's built-in email sender can only send to project team email addresses. Configure Custom SMTP to send to public customer addresses.";
          } else {
            friendlyMessage += " Check Email Auth and the project Site URL / Redirect URLs.";
          }
          renderLogin("email", friendlyMessage);
          return;
        }
        openModal(`
          <div class="eyebrow">CHECK YOUR EMAIL</div>
          <h2>Your sign-in link is on its way.</h2>
          <p>We sent a secure sign-in link to <b>${escapeHTML(email)}</b>.</p>
          <p>Open this link in the same browser where you started AstroVeda login. After the link opens, return to the AstroVeda tab; its account button will refresh automatically. If Gmail opens an in-app browser, use its menu to choose Open in Chrome or Safari. No numeric code is needed for this temporary email-link flow.</p>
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

    // Subscribe first so a magic-link callback cannot be missed during initial session loading.
    client.auth.onAuthStateChange((event, session) => {
      setAccountButton(session || null);
      if (event === "SIGNED_IN" && session?.user?.email) {
        showToast("Email sign-in successful. Welcome to AstroVeda.");
      }
      if (event === "SIGNED_OUT") setAccountButton(null);
    });

    await refreshAuthState();

    let resumeRecharge = false;
    try { resumeRecharge = localStorage.getItem("astroveda_recharge_after_guest_link") === "1"; } catch (_) {}
    if (resumeRecharge) {
      const { data: refreshed, error: refreshError } = await client.auth.refreshSession();
      if (!refreshError && refreshed?.session?.user?.is_anonymous === false) {
        try { localStorage.removeItem("astroveda_recharge_after_guest_link"); } catch (_) {}
        setAccountButton(refreshed.session);
        openModal(
          '<div class="eyebrow">ASTROVEDA ACCOUNT SECURED</div>' +
          '<h2>Your guest session is now saved.</h2>' +
          '<p>Your existing birth profile and chat history remain linked to this email-verified account.</p>' +
          '<button class="btn btn-primary" id="continueToRecharge">Continue to ₹99 recharge</button>'
        );
        $("#continueToRecharge")?.addEventListener("click", () => openRazorpayCheckout(client, refreshed.session.user));
      }
    }

    // A magic link can open a new tab or browser view. Re-check the persisted session
    // whenever the original AstroVeda tab becomes visible/focused again.
    window.addEventListener("focus", refreshAuthState);
    window.addEventListener("pageshow", refreshAuthState);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refreshAuthState();
    });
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

    let session;
    try {
      session = await ensureGuestSession(client);
    } catch (error) {
      openModal(`
        <div class="eyebrow">GUEST MODE SETUP</div>
        <h2>One small setup step is needed.</h2>
        <p>${escapeHTML(error.message)}</p>
        <button class="btn btn-primary" id="guestSetupClose">Got it</button>
      `);
      $("#guestSetupClose")?.addEventListener("click", closeModal);
      return;
    }
    const sessionData = { session };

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
      <div class="eyebrow">FREE KUNDLI · NO LOGIN REQUIRED</div>
      <h2>Let's create your chart.</h2>
      <p>Enter your birth details carefully. Birth time and birthplace affect chart calculations. You can start as a guest—no email or mobile OTP needed.</p>
      <p class="guest-session-note">Guest privacy: your details are saved to a temporary guest session so the chart can be calculated. Clear browser data or switch devices and you may lose access.</p>
      <form id="profileForm" novalidate>
        <div class="field"><label for="profileName">Name</label><input id="profileName" name="name" value="${escapeHTML(profile.name || "")}" placeholder="Your name" autocomplete="name" maxlength="80" required></div>
        <div class="field"><label for="profileEmail">Email (optional)</label><input id="profileEmail" name="email" type="email" value="${escapeHTML(profile.email || "")}" placeholder="you@example.com" autocomplete="email" maxlength="254"></div>
        <div class="field"><label for="profileDob">Date of birth</label><input id="profileDob" name="dob" type="date" value="${escapeHTML(profile.dob || "")}" max="${new Date().toISOString().slice(0,10)}" required></div>
        <div class="field"><label for="profileTime">Time of birth</label><input id="profileTime" name="time" type="time" value="${escapeHTML(profile.time || "")}" required><small class="field-hint">Use local birth time. If unknown, do not guess; an accurate chart may not be possible.</small></div>
        <div class="field city-autocomplete-field"><label for="birthPlace">Birth city / country</label><div class="city-input-wrap"><input id="birthPlace" name="place" value="${escapeHTML(profile.place || "")}" placeholder="Type Saharanpur / सहारनपुर or another city" autocomplete="off" maxlength="120" aria-autocomplete="list" aria-controls="citySuggestions" aria-expanded="false" required><div id="citySuggestions" class="city-suggestions" role="listbox" hidden></div></div><small class="field-hint" id="cityHelp">Type at least 2 letters in English or Hindi and choose the correct city, state and country from suggestions.</small></div>
        <div class="field"><label for="profileLanguage">Preferred language</label><select id="profileLanguage" name="language"><option ${profile.language === "English" ? "selected" : ""}>English</option><option ${profile.language === "Hindi" ? "selected" : ""}>Hindi</option><option ${profile.language === "Hinglish" ? "selected" : ""}>Hinglish</option></select></div>
        <div class="consent-row"><input id="profileConsent" name="consent" type="checkbox" required><label for="profileConsent">I consent to AstroVeda saving these birth details to my temporary guest session or signed-in account so they can be used for astrology features. I understand I can request deletion.</label></div>
        <p class="form-error" id="profileError" role="alert" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">Save birth details →</button>
      </form>
      <p class="note">No login is required. With Guest Mode, birth details are attached to a temporary browser session; with a signed-in account, they are saved to that account. Do not enter another person's details without permission.</p>
    `);

    const getSelectedCity = bindCityAutocomplete($("#birthPlace"), client);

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

      const selectedCity = getSelectedCity();
      data.name = data.name.trim();
      data.place = data.place.trim();
      data.email = (data.email || "").trim();
      if (selectedCity) data.place = [selectedCity.city, selectedCity.state, selectedCity.country].filter(Boolean).join(", ");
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
        const birthCity = selectedCity
          ? [selectedCity.city, selectedCity.state].filter(Boolean).join(", ")
          : (placeParts.length > 2 ? placeParts.slice(0, -1).join(", ") : data.place);
        const birthCountry = selectedCity
          ? selectedCity.country
          : (placeParts.length > 1 ? placeParts[placeParts.length - 1] : null);
        const birthPayload = {
          user_id: userData.user.id,
          label: "My birth profile",
          birth_date: data.dob,
          birth_time: data.time,
          birth_time_known: true,
          birth_city: birthCity,
          birth_country: birthCountry,
          latitude: selectedCity?.latitude ?? null,
          longitude: selectedCity?.longitude ?? null,
          timezone_id: selectedCity?.timezone_id ?? null,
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

        const isGuestSession = userData.user.is_anonymous === true;
        openModal(`
          <div class="eyebrow">${isGuestSession ? "GUEST SESSION · DETAILS SAVED" : "DETAILS SAVED TO YOUR ACCOUNT"}</div>
          <h2>Your details are saved.</h2>
          <p>Thanks, ${escapeHTML(data.name)}. ${isGuestSession ? "Your birth profile is attached to this temporary guest session. Keep using this browser to access it." : "Your birth profile has been saved to your AstroVeda account."}</p>
          <div class="saved-summary"><b>Date:</b> ${escapeHTML(data.dob)}<br><b>Time:</b> ${escapeHTML(data.time)}<br><b>Birthplace:</b> ${escapeHTML(data.place)}</div>
          ${isGuestSession ? '<p class="guest-session-note">Guest sessions cannot yet be recovered on another device or after clearing browser data. Do not clear site data until you have saved what you need.</p>' : ""}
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

    let guestSession;
    try {
      guestSession = await ensureGuestSession(client);
    } catch (error) {
      openModal(
        '<div class="eyebrow">GUEST CHAT</div>' +
        '<h2>One small setup step is needed.</h2>' +
        '<p>' + escapeHTML(error.message) + '</p>' +
        '<button class="btn btn-primary" id="guestChatSetupClose">Got it</button>'
      );
      $("#guestChatSetupClose")?.addEventListener("click", closeModal);
      return;
    }

    const userId = guestSession.user.id;
    const isGuest = guestSession.user.is_anonymous === true;

    let language = "hinglish";
    const { data: profileRow } = await client
      .from("profiles")
      .select("preferred_language")
      .eq("id", userId)
      .maybeSingle();
    if (profileRow?.preferred_language) language = profileRow.preferred_language;

    const guestMarkup =
      '<div class="guest-quota" id="guestQuota">5 free minutes. Your timer starts with your first question.</div>' +
      '<div class="guest-paywall" id="guestPaywall" hidden>' +
        '<h3>Your free chat time has ended.</h3>' +
        '<p>Continue your conversation with AstroVeda using a secure recharge.</p>' +
        '<div class="recharge-offer"><span>Starter Recharge</span><strong>₹99</strong><small>₹20 extra AstroVeda credits · Total ₹119</small></div>' +
        '<button class="btn btn-primary" type="button" id="guestRecharge">Continue to recharge</button>' +
      '</div>' +
      (isGuest ? '<p class="guest-session-note">No login required. Secure your guest session with email before recharging.</p>' : '<p class="guest-session-note">Your first five minutes are free. Your timer is linked to this account.</p>');

    openModal(
      '<div class="eyebrow">ASTROVEDA · ASTROLOGY COMPANION</div>' +
      '<h2>What would you like clarity on?</h2>' +
      '<p>Ask in Hindi, Hinglish or English. Astrology insights are reflective, not guaranteed predictions.</p>' +
      guestMarkup +
      '<div class="chatbox" id="chatbox" role="log" aria-live="polite" aria-relevant="additions">' +
        '<div class="bubble">Namaste! Welcome to AstroVeda. Ask about relationships, career, family or personal growth. For a personalised reading, generate your Kundli first.</div>' +
      '</div>' +
      '<form class="chat-row" id="chatForm">' +
        '<label class="visually-hidden" for="chatQuestion">Your question</label>' +
        '<input id="chatQuestion" name="question" type="text" placeholder="Write your question here..." autocomplete="off" maxlength="1200" required>' +
        '<button class="btn btn-primary" type="submit">Send</button>' +
      '</form>' +
      '<p class="note">Astrology offers traditional perspectives, not guaranteed outcomes. Generate your Kundli for chart-based insights.</p>'
    );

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
    let guestTrialExpiresAt = null;
    let guestTrialInterval = null;
    let guestTrialLocked = false;

    const formatClock = seconds => {
      const minutes = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return String(minutes).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
    };

    const showRechargeNotice = (reason = "expired") => {
      guestTrialLocked = true;
      input.disabled = true;
      sendButton.disabled = true;
      sendButton.textContent = "Trial ended";
      input.placeholder = "Your free trial has ended.";
      const quota = $("#guestQuota");
      const paywall = $("#guestPaywall");
      if (reason === "fair_use") {
        if (quota) quota.textContent = "This guest session reached its fair-use limit.";
        const title = $("#guestPaywall h3");
        const description = $("#guestPaywall p");
        if (title) title.textContent = "Guest fair-use limit reached.";
        if (description) description.textContent = "To protect the service from automated abuse, this temporary session cannot send more questions. Paid access will be available soon.";
      } else {
        if (quota) quota.textContent = "Your 5-minute free chat trial has ended.";
      }
      if (paywall) paywall.hidden = false;
      if (guestTrialInterval) {
        clearInterval(guestTrialInterval);
        guestTrialInterval = null;
      }
    };

    const startGuestCountdown = expiresAt => {
      if (!expiresAt) return;
      guestTrialExpiresAt = expiresAt;
      if (guestTrialInterval) clearInterval(guestTrialInterval);
      const tick = () => {
        const secondsLeft = Math.max(0, Math.ceil((Date.parse(guestTrialExpiresAt) - Date.now()) / 1000));
        const quota = $("#guestQuota");
        if (quota) quota.textContent = secondsLeft > 0
          ? "Free chat time remaining: " + formatClock(secondsLeft)
          : "Your 5-minute free chat trial has ended.";
        if (secondsLeft <= 0) showRechargeNotice();
      };
      tick();
      guestTrialInterval = setInterval(tick, 1000);
    };

    const refreshGuestTrialStatus = async () => {
      try {
        const { data, error } = await client.functions.invoke("astro-chat", {
          body: { action: "trial_status" }
        });
        if (error) {
          console.warn("Guest trial status could not be loaded:", error.message);
          return;
        }
        if (data?.trial_started && data?.expires_at) {
          startGuestCountdown(data.expires_at);
        } else if (data?.expired) {
          showRechargeNotice();
        } else {
          const quota = $("#guestQuota");
          if (quota) quota.textContent = "5 free minutes. Your timer starts with your first question.";
        }
      } catch (error) {
        console.warn("Guest trial status request failed:", error);
      }
    };

    const startRecharge = async () => {
      const { data: authData, error } = await client.auth.getUser();
      if (error || !authData.user) {
        await login();
        return;
      }
      if (authData.user.is_anonymous === true) {
        beginGuestAccountLink(client);
        return;
      }
      await openRazorpayCheckout(client, authData.user);
    };

    $("#guestRecharge")?.addEventListener("click", startRecharge);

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
        addBubble("I could not create a conversation for this session. Please refresh and try again.");
        sendButton.disabled = true;
        return;
      }
      conversationId = createdConversation.id;
    }

    await refreshGuestTrialStatus();

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question || sendButton.disabled || guestTrialLocked) return;

      input.value = "";
      input.disabled = true;
      sendButton.disabled = true;
      sendButton.textContent = "Thinking…";
      addBubble(question, "user");
      const pending = addBubble("AstroVeda is preparing your response…");

      try {
        const { data, error } = await client.functions.invoke("astro-chat", {
          body: { question, language, conversation_id: conversationId }
        });
        if (error) {
          let detail = error.message || "The AI service could not respond.";
          let code = "";
          if (error.context?.json) {
            try {
              const body = await error.context.json();
              detail = body.error || detail;
              code = body.code || "";
            } catch (_) { /* Keep the SDK error text. */ }
          }
          const requestError = new Error(detail);
          requestError.code = code;
          throw requestError;
        }
        if (data?.error) {
          const requestError = new Error(data.error);
          requestError.code = data.code || "";
          throw requestError;
        }

        pending.textContent = data?.reply || "The AI service returned an empty response.";
        if (data?.trial_expires_at || data?.guest_trial_expires_at) {
          startGuestCountdown(data.trial_expires_at || data.guest_trial_expires_at);
        }
        box.scrollTop = box.scrollHeight;
      } catch (error) {
        pending.textContent = error.message || "AI is temporarily unavailable. Please try again.";
        if (error.code === "TRIAL_EXPIRED") {
          showRechargeNotice();
        } else if (error.code === "FAIR_USE_LIMIT") {
          showRechargeNotice("fair_use");
        } else if (error.code === "PAID_CHAT_PRICING_PENDING") {
          guestTrialLocked = true;
          input.disabled = true;
          sendButton.disabled = true;
          const quota = $("#guestQuota");
          if (quota) quota.textContent = "Your wallet credits are safe. Paid chat pricing is being finalised.";
          const paywall = $("#guestPaywall");
          if (paywall) paywall.hidden = false;
          const title = $("#guestPaywall h3");
          const description = $("#guestPaywall p");
          const button = $("#guestRecharge");
          if (title) title.textContent = "Your wallet is ready.";
          if (description) description.textContent = "Your credits are safe. Paid chat pricing is being finalised. No further recharge is needed.";
          if (button) {
            button.disabled = true;
            button.textContent = "Credits available · Coming soon";
          }
        } else if (error.code === "RATE_LIMITED") {
          showToast("Please wait a moment before sending another question.");
        } else {
          await refreshGuestTrialStatus();
        }
      } finally {
        input.disabled = guestTrialLocked;
        sendButton.disabled = guestTrialLocked;
        sendButton.textContent = guestTrialLocked ? "Trial ended" : "Send";
        if (!guestTrialLocked) input.focus();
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

  let deferredInstallPrompt = null;

  function setupPwaInstall() {
    const installButton = $("#installBtn");
    if (!installButton) return;

    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (standalone) {
      installButton.hidden = true;
      return;
    }

    const iosDevice = /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (iosDevice) {
      installButton.hidden = false;
      installButton.addEventListener("click", () => {
        openModal(`
          <div class="eyebrow">INSTALL ASTROVEDA</div>
          <h2>Add AstroVeda to your Home Screen.</h2>
          <ol class="install-steps">
            <li>Tap the Share icon in Safari.</li>
            <li>Choose <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b>. AstroVeda will appear like an app on your Home Screen.</li>
          </ol>
          <button class="btn btn-primary" id="installHelpDone">Got it</button>
        `);
        $("#installHelpDone")?.addEventListener("click", closeModal);
      });
      return;
    }

    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.hidden = false;
    });

    installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) {
        openModal(`
          <div class="eyebrow">INSTALL ASTROVEDA</div>
          <h2>Install from your browser menu.</h2>
          <p>Open the browser menu and choose <b>Install app</b> or <b>Add to Home Screen</b> when available.</p>
          <button class="btn btn-primary" id="installHelpDone">Got it</button>
        `);
        $("#installHelpDone")?.addEventListener("click", closeModal);
        return;
      }

      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") showToast("AstroVeda is being added to your device.");
    });

    window.addEventListener("appinstalled", () => {
      installButton.hidden = true;
      showToast("AstroVeda has been installed.");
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
    openModal(`<div class="eyebrow">ASTROVEDA · PRIVACY</div><h2>Your details, your choice.</h2><p>AstroVeda can create a temporary Supabase guest session without collecting an email address or phone number. When you submit the birth profile form and tick the consent box, your name, preferred language and birth details are saved to that guest session or to your signed-in account. Guest-session data is tied to the current browser session and may not be recoverable after clearing site data or switching devices. Access to records is restricted using database Row Level Security.</p><p>The AI chat on this version is still a scripted demo; it is not a live AI service. Do not submit information about another person unless you have their permission. Avoid relying on astrology for medical, legal or financial decisions.</p><p>For a production launch, AstroVeda still needs a published privacy policy, support contact, deletion/export process, security review and retention schedule. Do not treat this preview as a finished public service.</p>`);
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
    setupPwaInstall();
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
