const btn = document.getElementById("btn");
const btnText = document.getElementById("btnText");
const btnSpinner = document.getElementById("btnSpinner");

const statusEl = document.getElementById("status");

const userSkeleton = document.getElementById("userSkeleton");
const countrySkeleton = document.getElementById("countrySkeleton");
const ratesSkeleton = document.getElementById("ratesSkeleton");
const newsSkeleton = document.getElementById("newsSkeleton");

const userBody = document.getElementById("userBody");
const countryBody = document.getElementById("countryBody");
const ratesBody = document.getElementById("ratesBody");
const newsBody = document.getElementById("newsBody");

btn.addEventListener("click", loadProfile);

async function loadProfile() {
  setLoading(true);
  showStatus("Fetching data...", "ok");

  try {
    const res = await fetch("/api/profile", { headers: { "Accept": "application/json" } });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Server error: ${res.status}. ${txt}`);
    }
    const data = await res.json();

    renderUser(data.user);
    renderCountry(data.country);
    renderRates(data.exchangeRates);
    renderNews(data.news);

    const stamp = new Date(data.fetchedAt || Date.now()).toLocaleString();
    showStatus(`Updated: ${stamp}`, "ok");
  } catch (e) {
    showStatus(e.message || "Failed to load profile", "bad");
    clearCards();
  } finally {
    setLoading(false);
  }
}

function setLoading(isLoading) {
  btn.disabled = isLoading;
  btnSpinner.classList.toggle("hidden", !isLoading);
  btnText.textContent = isLoading ? "Loading…" : "Get random user";

  [userSkeleton, countrySkeleton, ratesSkeleton, newsSkeleton].forEach(el => {
    el.classList.toggle("hidden", !isLoading);
  });

  [userBody, countryBody, ratesBody, newsBody].forEach(el => {
    el.classList.toggle("hidden", isLoading);
  });
}

function showStatus(message, kind) {
  statusEl.classList.remove("hidden", "ok", "bad");
  statusEl.classList.add(kind === "bad" ? "bad" : "ok");
  statusEl.innerHTML = `<strong>Status:</strong> ${escapeHtml(message)}`;
}

function clearCards() {
  userBody.innerHTML = "";
  countryBody.innerHTML = "";
  ratesBody.innerHTML = "";
  newsBody.innerHTML = "";
}

function renderUser(u) {
  const fullName = `${safe(u.firstName)} ${safe(u.lastName)}`.trim();
  const city = safe(u.location?.city);
  const country = safe(u.location?.country);
  const address = safe(u.location?.address);
  const dob = u.dateOfBirth ? new Date(u.dateOfBirth).toLocaleDateString() : "N/A";

  userBody.innerHTML = `
    <div class="avatarRow">
      <img class="avatar" src="${safeUrl(u.picture)}" alt="User photo" />
      <div>
        <p class="name">${escapeHtml(fullName || "N/A")}</p>
        <p class="sub">${escapeHtml(city)}, ${escapeHtml(country)}</p>
      </div>
    </div>

    <hr class="sep" />

    <div class="kv">
      ${kv("Gender", u.gender)}
      ${kv("Age", u.age ?? "N/A")}
      ${kv("Date of birth", dob)}
      ${kv("Address", address)}
    </div>
  `;
}

function renderCountry(c) {
  const langs = (c.languages || []).length ? c.languages.join(", ") : "N/A";
  const currency = c.currency ? `${c.currency.code} — ${c.currency.name}` : "N/A";

  const flag = c.flag?.png || c.flag?.svg || "";
  const flagAlt = c.flag?.alt || `${c.name} flag`;

  countryBody.innerHTML = `
    <div class="flagRow">
      <img class="flag" src="${safeUrl(flag)}" alt="${escapeHtml(flagAlt)}" />
      <div>
        <p class="name">${escapeHtml(safe(c.name))}</p>
        <p class="sub">${escapeHtml("Capital: " + safe(c.capital))}</p>
      </div>
    </div>

    <hr class="sep" />

    <div class="kv">
      ${kv("Languages", langs)}
      ${kv("Currency", currency)}
    </div>
  `;
}

function renderRates(r) {
  const base = safe(r.base);
  const usd = r.comparedTo?.USD;
  const kzt = r.comparedTo?.KZT;

  let note = "";
  if (r.note) note = `<p class="sub">${escapeHtml(r.note)}</p>`;

  ratesBody.innerHTML = `
    <div class="rateBox">
      <div class="rateLine">
        <span class="k">Base</span>
        <span class="v mono">${escapeHtml(base || "N/A")}</span>
      </div>
      <div class="rateLine">
        <span class="k">1 ${escapeHtml(base || "CUR")}</span>
        <span class="v mono">${fmt(usd)} USD</span>
      </div>
      <div class="rateLine">
        <span class="k">1 ${escapeHtml(base || "CUR")}</span>
        <span class="v mono">${fmt(kzt)} KZT</span>
      </div>
    </div>
    ${note}
  `;
}

function renderNews(n) {
  const items = (n.articles || []).map(article => {
    const img = article.image ? `<img class="newsImg" src="${safeUrl(article.image)}" alt="news image" />` : `<div class="newsImg"></div>`;
    const desc = article.description ? `<p class="newsDesc">${escapeHtml(article.description)}</p>` : "";
    const source = article.source ? ` • ${escapeHtml(article.source)}` : "";

    return `
      <article class="newsItem">
        ${img}
        <div class="newsBody">
          <p class="newsTitle">${escapeHtml(article.title || "Untitled")}</p>
          <div class="newsMeta">${escapeHtml(n.query || "")}${source}</div>
          ${desc}
          <a class="newsLink" href="${safeUrl(article.url || "#")}" target="_blank" rel="noreferrer">Open article</a>
        </div>
      </article>
    `;
  }).join("");

  const note = n.note ? `<p class="sub">${escapeHtml(n.note)}</p>` : "";

  newsBody.innerHTML = `
    ${note}
    <div class="newsGrid">
      ${items || `<div class="sub">No news to show.</div>`}
    </div>
  `;
}

function kv(key, value) {
  return `<div class="k">${escapeHtml(key)}</div><div class="v">${escapeHtml(safe(value))}</div>`;
}

function fmt(v) {
  if (v === null || v === undefined) return "N/A";
  const num = Number(v);
  if (Number.isNaN(num)) return "N/A";
  return num.toFixed(4);
}

function safe(v) {
  if (v === null || v === undefined) return "N/A";
  const s = String(v);
  return s.trim() ? s : "N/A";
}

function safeUrl(url) {
  const u = String(url || "");
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return "";
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
