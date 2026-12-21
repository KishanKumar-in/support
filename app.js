import { SUPPORT_CONFIG } from "./config.js";

const state = {
  amount: SUPPORT_CONFIG.unitPriceInr,
  cups: 1,
  activeSession: null,
  pollTimer: null,
  qrDebounce: null
};

const els = {
  presets: Array.from(document.querySelectorAll(".preset-btn")),
  amountInput: document.getElementById("amountInput"),
  supporterName: document.getElementById("supporterName"),
  supporterNote: document.getElementById("supporterNote"),
  publicWallCheck: document.getElementById("publicWallCheck"),
  tabs: Array.from(document.querySelectorAll('[role="tab"]')),
  panels: Array.from(document.querySelectorAll('[role="tabpanel"]')),
  startCheckoutBtn: document.getElementById("startCheckoutBtn"),
  sessionBox: document.getElementById("sessionBox"),
  sessionSummary: document.getElementById("sessionSummary"),
  openModalBtn: document.getElementById("openModalBtn"),
  openExternalLink: document.getElementById("openExternalLink"),
  checkStatusLink: document.getElementById("checkStatusLink"),
  checkoutStatus: document.getElementById("checkoutStatus"),
  qrImg: document.getElementById("qrImg"),
  qrCaption: document.getElementById("qrCaption"),
  linkGpay: document.getElementById("linkGpay"),
  linkPhonepe: document.getElementById("linkPhonepe"),
  linkPaytm: document.getElementById("linkPaytm"),
  linkBhim: document.getElementById("linkBhim"),
  linkAnyUpi: document.getElementById("linkAnyUpi"),
  downloadQrBtn: document.getElementById("downloadQrBtn"),
  bankEmailLink: document.getElementById("bankEmailLink"),
  bankWaLink: document.getElementById("bankWaLink"),
  intlEmailLink: document.getElementById("intlEmailLink"),
  intlWaLink: document.getElementById("intlWaLink"),
  optionalRails: document.getElementById("configuredOptionalRails"),
  supportersWall: document.getElementById("supportersWall"),
  checkoutModal: document.getElementById("checkoutModal"),
  checkoutFrame: document.getElementById("checkoutFrame"),
  modalFallbackLink: document.getElementById("modalFallbackLink"),
  closeModalBtn: document.getElementById("closeModalBtn")
};

function sanitizeHttpUrl(raw) {
  try {
    const u = new URL(String(raw));
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {}
  return null;
}

function parseValidAmount(raw) {
  const str = String(raw ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num)) return null;
  if (num < SUPPORT_CONFIG.minAmountInr || num > SUPPORT_CONFIG.maxAmountInr) return null;
  return Math.round(num * 100) / 100;
}

function formatDisplay(amount) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

function formatParam(amount) {
  return amount.toFixed(2);
}

function updateDynamicLinks(immediateQr = false) {
  const amt = state.amount;
  const amtDisplay = formatDisplay(amt);
  const amtParam = formatParam(amt);
  const base = SUPPORT_CONFIG.tipApiBase;

  // All UPI URIs are resolved server-side on click — no VPA is embedded in static HTML/JS
  els.linkGpay.href = `${base}/pay-link?app=gpay&amount=${encodeURIComponent(amtParam)}`;
  els.linkPhonepe.href = `${base}/pay-link?app=phonepe&amount=${encodeURIComponent(amtParam)}`;
  els.linkPaytm.href = `${base}/pay-link?app=paytm&amount=${encodeURIComponent(amtParam)}`;
  els.linkBhim.href = `${base}/pay-link?app=bhim&amount=${encodeURIComponent(amtParam)}`;
  els.linkAnyUpi.href = `${base}/pay-link?app=any&amount=${encodeURIComponent(amtParam)}`;

  els.qrCaption.textContent = `Scan ₹${amtDisplay} with any UPI app`;
  els.qrImg.alt = `Dynamic UPI QR code for ₹${amtDisplay}`;
  els.startCheckoutBtn.textContent = `Pay ₹${amtDisplay} via YouPI-PG Checkout`;

  const applyQr = () => {
    els.qrImg.src = `${base}/qr?amount=${encodeURIComponent(amtParam)}`;
  };
  if (els.qrDebounce) clearTimeout(els.qrDebounce);
  if (immediateQr) {
    applyQr();
  } else {
    els.qrDebounce = setTimeout(applyQr, 180);
  }

  const bankSubj = encodeURIComponent(`Bank transfer details for ₹${amtDisplay} support`);
  const bankBody = encodeURIComponent(`Hi Kishan,\n\nI'd like to send ₹${amtDisplay} via NEFT/IMPS/RTGS. Could you share your account details?`);
  els.bankEmailLink.href = `mailto:${SUPPORT_CONFIG.email}?subject=${bankSubj}&body=${bankBody}`;
  els.bankWaLink.href = `https://wa.me/${SUPPORT_CONFIG.whatsappNumber}?text=${encodeURIComponent(`Hi Kishan — could you share NEFT/IMPS details for a ₹${amtDisplay} support transfer?`)}`;

  const intlSubj = encodeURIComponent("International support option");
  const intlBody = encodeURIComponent("Hi Kishan,\n\nI'd like to support your work from outside India (card/PayPal/Wise). Please share a link.");
  els.intlEmailLink.href = `mailto:${SUPPORT_CONFIG.email}?subject=${intlSubj}&body=${intlBody}`;
  els.intlWaLink.href = `https://wa.me/${SUPPORT_CONFIG.whatsappNumber}?text=${encodeURIComponent("Hi Kishan — what is the best link to support your work internationally?")}`;
}

function syncPresetHighlight(amount) {
  for (const btn of els.presets) {
    btn.setAttribute("aria-pressed", Number(btn.dataset.amount) === amount ? "true" : "false");
  }
}

function setAmount(amount, activeCups = null, immediateQr = true) {
  const valid = parseValidAmount(amount);
  const finalAmt = valid !== null ? valid : SUPPORT_CONFIG.unitPriceInr;
  state.amount = finalAmt;
  state.cups = activeCups || Math.max(1, Math.round(finalAmt / SUPPORT_CONFIG.unitPriceInr));
  els.amountInput.value = formatDisplay(finalAmt);
  syncPresetHighlight(finalAmt);
  updateDynamicLinks(immediateQr);
}

function showStatus(message, kind = "warn") {
  els.checkoutStatus.textContent = message;
  els.checkoutStatus.className = `status-msg ${kind}`;
  els.checkoutStatus.hidden = false;
}

function hideStatus() {
  els.checkoutStatus.hidden = true;
}

function downloadQrPng() {
  if (!els.qrImg.complete || !els.qrImg.naturalWidth) {
    showStatus("QR code is still loading — try again in a second.", "warn");
    return;
  }
  const scale = 2;
  const qrSize = 320 * scale;
  const canvas = document.createElement("canvas");
  canvas.width = qrSize;
  canvas.height = qrSize + 72;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  try {
    ctx.drawImage(els.qrImg, 0, 0, qrSize, qrSize);
  } catch {
    showStatus("Unable to export QR image right now.", "error");
    return;
  }
  ctx.fillStyle = "#1d1714";
  ctx.font = "600 28px system-ui, sans-serif";
  ctx.textAlign = "center";
  const amtDisplay = formatDisplay(state.amount);
  ctx.fillText(`₹${amtDisplay} · Coffee for ${SUPPORT_CONFIG.shortName}`, qrSize / 2, qrSize + 40);

  const link = document.createElement("a");
  link.download = `kishan-support-${amtDisplay.replace(".", "_")}-inr.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function openCheckoutModal(checkoutUrl) {
  const safeUrl = sanitizeHttpUrl(checkoutUrl);
  if (!safeUrl || new URL(safeUrl).origin !== new URL(SUPPORT_CONFIG.gatewayHomeUrl).origin) {
    showStatus("Checkout URL could not be validated.", "error");
    return;
  }
  els.checkoutFrame.src = safeUrl;
  els.modalFallbackLink.href = safeUrl;
  els.checkoutModal.hidden = false;
  document.body.style.overflow = "hidden";
  els.closeModalBtn.focus();
}

function closeCheckoutModal() {
  els.checkoutModal.hidden = true;
  els.checkoutFrame.src = "about:blank";
  document.body.style.overflow = "";
  els.openModalBtn.focus();
}

async function pollSessionStatus(paymentId) {
  if (state.pollTimer) clearTimeout(state.pollTimer);
  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions/${encodeURIComponent(paymentId)}`, {
      cache: "no-store"
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.status === "RECONCILED" && data.settlementState === "RECONCILED") {
      showStatus(`Thank you! Order ${data.orderId} is verified against the bank statement.`, "ok");
      loadSupporters();
      return;
    }
    if (data.status === "OBSERVED_SUCCESS") {
      showStatus(`Credit alert detected (UTR ending ${data.utrLast4 || "••••"}). Waiting for bank statement reconciliation.`, "warn");
    } else if (data.status === "MANUAL_REVIEW") {
      showStatus(`UTR submitted (ending ${data.utrLast4 || "••••"}). Held for manual bank verification.`, "warn");
    } else if (["FAILED", "EXPIRED", "CANCELLED"].includes(data.status)) {
      showStatus(`This session ended (${data.status.toLowerCase()}). You can safely start a fresh checkout anytime.`, "error");
      return;
    }
  } catch {}
  state.pollTimer = setTimeout(() => pollSessionStatus(paymentId), 8000);
}

async function startCheckoutSession() {
  hideStatus();
  const validAmt = parseValidAmount(els.amountInput.value);
  if (validAmt === null) {
    showStatus("Please enter an amount between ₹1 and ₹1,00,000 (up to 2 decimal places).", "error");
    return;
  }
  setAmount(validAmt, null, true);
  const amtDisplay = formatDisplay(state.amount);
  els.startCheckoutBtn.disabled = true;
  els.startCheckoutBtn.textContent = "Creating checkout session…";

  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: formatParam(state.amount),
        coffees: state.cups,
        supporterName: els.supporterName.value.trim(),
        message: els.supporterNote.value.trim(),
        publicOnWall: els.publicWallCheck.checked,
        method: "MANUAL_UPI"
      })
    });
    const data = await res.json();
    if (!res.ok || !data.checkoutUrl || !data.paymentId) {
      showStatus(data.error || "Could not create payment session right now. Try the Apps & QR tab instead.", "error");
      return;
    }

    const safeCheckout = sanitizeHttpUrl(data.checkoutUrl);
    if (!safeCheckout) {
      showStatus("Received invalid checkout URL from gateway.", "error");
      return;
    }

    state.activeSession = data;
    els.sessionSummary.textContent = `Session ready for ₹${amtDisplay} · Order ${data.orderId}`;
    els.openExternalLink.href = safeCheckout;
    els.checkStatusLink.href = `./order-success.html?payment_id=${encodeURIComponent(data.paymentId)}`;
    els.sessionBox.hidden = false;

    openCheckoutModal(safeCheckout);
    pollSessionStatus(data.paymentId);
  } catch {
    showStatus("Network error talking to the payment API. You can still pay directly in the Apps & QR tab.", "error");
  } finally {
    els.startCheckoutBtn.disabled = false;
    els.startCheckoutBtn.textContent = `Pay ₹${amtDisplay} via YouPI-PG Checkout`;
  }
}

function renderOptionalRails() {
  const { paypalUrl, wiseUrl, razorpayMeUrl, stripeLinkUrl, bankTransferDetails, cryptoWallets } = SUPPORT_CONFIG.optionalLinks;
  const frag = document.createDocumentFragment();
  const links = [
    { label: "PayPal", url: paypalUrl },
    { label: "Wise", url: wiseUrl },
    { label: "Razorpay.me", url: razorpayMeUrl },
    { label: "Stripe Link", url: stripeLinkUrl }
  ].filter((x) => Boolean(sanitizeHttpUrl(x.url)));

  if (links.length) {
    const item = document.createElement("div");
    item.className = "rail-item";
    item.style.marginTop = "10px";
    const h3 = document.createElement("h3");
    h3.textContent = "Additional online links";
    item.appendChild(h3);
    const wrap = document.createElement("div");
    wrap.className = "rail-links";
    for (const l of links) {
      const a = document.createElement("a");
      a.className = "btn btn-secondary btn-sm";
      a.href = sanitizeHttpUrl(l.url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = l.label;
      wrap.appendChild(a);
    }
    item.appendChild(wrap);
    frag.appendChild(item);
  }

  if (bankTransferDetails && bankTransferDetails.accountNumber) {
    const item = document.createElement("div");
    item.className = "rail-item";
    item.style.marginTop = "10px";
    const h3 = document.createElement("h3");
    h3.textContent = "Bank Transfer Details";
    const p = document.createElement("p");
    p.textContent = `${bankTransferDetails.accountName} · ${bankTransferDetails.bankName} · A/C ${bankTransferDetails.accountNumber} · IFSC ${bankTransferDetails.ifsc}`;
    item.append(h3, p);
    frag.appendChild(item);
  }

  if (Array.isArray(cryptoWallets) && cryptoWallets.length) {
    const item = document.createElement("div");
    item.className = "rail-item";
    item.style.marginTop = "10px";
    const h3 = document.createElement("h3");
    h3.textContent = "Crypto Wallets";
    item.appendChild(h3);
    for (const w of cryptoWallets) {
      const p = document.createElement("p");
      p.textContent = `${w.label}: ${w.address}`;
      item.appendChild(p);
    }
    frag.appendChild(item);
  }

  els.optionalRails.replaceChildren(frag);
}

async function loadSupporters() {
  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/supporters`, { cache: "no-store" });
    if (!res.ok) throw new Error("fetch failed");
    const { supporters } = await res.json();
    if (!Array.isArray(supporters) || supporters.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-wall";
      empty.textContent = "No public supporter notes yet — be the first to leave one after sending support.";
      els.supportersWall.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const s of supporters) {
      const card = document.createElement("article");
      card.className = "wall-entry";

      const left = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = `${s.displayName || "Supporter"} bought ${s.coffees} ${Number(s.coffees) === 1 ? "coffee" : "coffees"}`;
      left.appendChild(name);
      if (s.message) {
        const msg = document.createElement("p");
        msg.textContent = s.message;
        left.appendChild(msg);
      }

      const right = document.createElement("div");
      right.className = "wall-meta";
      const amt = document.createElement("div");
      amt.textContent = `₹${s.amount}`;
      const stateBadge = document.createElement("span");
      stateBadge.className = `wall-state ${s.verified ? "verified" : "pending"}`;
      stateBadge.textContent = s.verified ? "Verified" : "Pending bank check";
      right.append(amt, stateBadge);

      card.append(left, right);
      frag.appendChild(card);
    }
    els.supportersWall.replaceChildren(frag);
  } catch {
    const empty = document.createElement("div");
    empty.className = "empty-wall";
    empty.textContent = "Supporter notes are temporarily unavailable.";
    els.supportersWall.replaceChildren(empty);
  }
}

function wireTabs() {
  for (const tab of els.tabs) {
    tab.addEventListener("click", () => {
      const targetId = tab.getAttribute("aria-controls");
      for (const t of els.tabs) {
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      }
      for (const panel of els.panels) {
        panel.hidden = panel.id !== targetId;
      }
    });
  }
}

function resetScrollOnRefresh() {
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  const navEntry = typeof performance.getEntriesByType === "function"
    ? performance.getEntriesByType("navigation")[0]
    : null;
  const isReload = navEntry && navEntry.type === "reload";
  const shouldScrollTop = isReload || !window.location.hash;
  if (!shouldScrollTop) return;

  if (isReload && window.location.hash) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  const jumpTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  jumpTop();
  requestAnimationFrame(jumpTop);
  window.addEventListener("load", jumpTop, { once: true });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted || isReload) jumpTop();
  });
}

function init() {
  resetScrollOnRefresh();
  wireTabs();
  renderOptionalRails();
  setAmount(SUPPORT_CONFIG.unitPriceInr, 1, true);
  loadSupporters();

  for (const btn of els.presets) {
    btn.addEventListener("click", () => {
      hideStatus();
      setAmount(Number(btn.dataset.amount), Number(btn.dataset.cups), true);
    });
  }

  els.amountInput.addEventListener("input", () => {
    const valid = parseValidAmount(els.amountInput.value);
    if (valid !== null) {
      hideStatus();
      state.amount = valid;
      state.cups = Math.max(1, Math.round(valid / SUPPORT_CONFIG.unitPriceInr));
      syncPresetHighlight(valid);
      updateDynamicLinks(false);
    } else {
      syncPresetHighlight(-1);
    }
  });

  els.downloadQrBtn.addEventListener("click", downloadQrPng);
  els.startCheckoutBtn.addEventListener("click", startCheckoutSession);
  els.openModalBtn.addEventListener("click", () => {
    if (state.activeSession?.checkoutUrl) openCheckoutModal(state.activeSession.checkoutUrl);
  });
  els.closeModalBtn.addEventListener("click", closeCheckoutModal);
  els.checkoutModal.addEventListener("click", (e) => {
    if (e.target === els.checkoutModal) closeCheckoutModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.checkoutModal.hidden) closeCheckoutModal();
  });
}

init();
