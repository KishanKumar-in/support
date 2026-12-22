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
  checkoutIntroNote: document.getElementById("checkoutIntroNote"),
  liveCheckoutBox: document.getElementById("liveCheckoutBox"),
  liveBanner: document.getElementById("liveBanner"),
  liveBannerTitle: document.getElementById("liveBannerTitle"),
  liveBannerSub: document.getElementById("liveBannerSub"),
  liveQrLayout: document.getElementById("liveQrLayout"),
  liveQrImg: document.getElementById("liveQrImg"),
  liveQrCaption: document.getElementById("liveQrCaption"),
  liveGpay: document.getElementById("liveGpay"),
  livePhonepe: document.getElementById("livePhonepe"),
  livePaytm: document.getElementById("livePaytm"),
  liveBhim: document.getElementById("liveBhim"),
  liveAnyUpi: document.getElementById("liveAnyUpi"),
  liveDownloadQrBtn: document.getElementById("liveDownloadQrBtn"),
  checkStatusLink: document.getElementById("checkStatusLink"),
  utrForm: document.getElementById("utrForm"),
  utrInput: document.getElementById("utrInput"),
  utrSubmitBtn: document.getElementById("utrSubmitBtn"),
  utrFeedback: document.getElementById("utrFeedback"),
  sessionOrderLabel: document.getElementById("sessionOrderLabel"),
  newPaymentBtn: document.getElementById("newPaymentBtn"),
  openPopupAgainBtn: document.getElementById("openPopupAgainBtn"),
  checkoutModal: document.getElementById("checkoutModal"),
  checkoutIframe: document.getElementById("checkoutIframe"),
  openCheckoutTabLink: document.getElementById("openCheckoutTabLink"),
  closeCheckoutModalBtn: document.getElementById("closeCheckoutModalBtn"),
  checkoutStatus: document.getElementById("checkoutStatus"),
  qrImg: document.getElementById("qrImg"),
  qrCaption: document.getElementById("qrCaption"),
  linkGpay: document.getElementById("linkGpay"),
  linkPhonepe: document.getElementById("linkPhonepe"),
  linkPaytm: document.getElementById("linkPaytm"),
  linkBhim: document.getElementById("linkBhim"),
  linkAnyUpi: document.getElementById("linkAnyUpi"),
  downloadQrBtn: document.getElementById("downloadQrBtn"),
  switchToTrackedBtn: document.getElementById("switchToTrackedBtn"),
  bankEmailLink: document.getElementById("bankEmailLink"),
  bankWaLink: document.getElementById("bankWaLink"),
  intlEmailLink: document.getElementById("intlEmailLink"),
  intlWaLink: document.getElementById("intlWaLink"),
  optionalRails: document.getElementById("configuredOptionalRails"),
  supportersWall: document.getElementById("supportersWall")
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

function setBanner(kind, title, sub) {
  els.liveBanner.className = `live-banner ${kind}`;
  els.liveBannerTitle.textContent = title;
  els.liveBannerSub.textContent = sub;
}

function updateAppLinks(prefix, amount) {
  const amtParam = formatParam(amount);
  const base = SUPPORT_CONFIG.tipApiBase;
  const map = prefix === "live"
    ? [els.liveGpay, els.livePhonepe, els.livePaytm, els.liveBhim, els.liveAnyUpi]
    : [els.linkGpay, els.linkPhonepe, els.linkPaytm, els.linkBhim, els.linkAnyUpi];
  const apps = ["gpay", "phonepe", "paytm", "bhim", "any"];
  for (let i = 0; i < apps.length; i += 1) {
    map[i].href = `${base}/pay-link?app=${apps[i]}&amount=${encodeURIComponent(amtParam)}`;
  }
}

function sanitizeCheckoutUrl(raw) {
  try {
    const u = new URL(String(raw));
    if (u.protocol === "https:" && u.origin === "https://pay.130-210-42-252.sslip.io") {
      return u.href;
    }
  } catch {}
  return null;
}

function openCheckoutModal(rawUrl) {
  const safeUrl = sanitizeCheckoutUrl(rawUrl);
  if (!safeUrl) {
    showStatus("Invalid checkout URL returned by gateway.", "error");
    return;
  }
  els.openCheckoutTabLink.href = safeUrl;
  els.checkoutIframe.src = safeUrl;
  els.checkoutModal.hidden = false;
  els.closeCheckoutModalBtn.focus();
}

function closeCheckoutModal() {
  els.checkoutModal.hidden = true;
  els.checkoutIframe.src = "about:blank";
}

function updateDynamicLinks(immediateQr = false) {
  const amt = state.amount;
  const amtDisplay = formatDisplay(amt);
  const amtParam = formatParam(amt);
  const base = SUPPORT_CONFIG.tipApiBase;

  updateAppLinks("preview", amt);
  els.qrCaption.textContent = `Scan ₹${amtDisplay} with any UPI app`;
  els.qrImg.alt = `Dynamic UPI QR code for ₹${amtDisplay}`;
  els.startCheckoutBtn.textContent = `Pay ₹${amtDisplay} via UPI`;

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

function downloadQrPngFromImg(imgEl, amountValue) {
  if (!imgEl.complete || !imgEl.naturalWidth) {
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
    ctx.drawImage(imgEl, 0, 0, qrSize, qrSize);
  } catch {
    showStatus("Unable to export QR image right now.", "error");
    return;
  }
  ctx.fillStyle = "#1d1714";
  ctx.font = "600 28px system-ui, sans-serif";
  ctx.textAlign = "center";
  const amtDisplay = formatDisplay(amountValue);
  ctx.fillText(`₹${amtDisplay} · Coffee for ${SUPPORT_CONFIG.shortName}`, qrSize / 2, qrSize + 40);

  const link = document.createElement("a");
  link.download = `kishan-support-${amtDisplay.replace(".", "_")}-inr.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function activateTab(tabId) {
  for (const tab of els.tabs) {
    const selected = tab.id === tabId;
    tab.setAttribute("aria-selected", selected ? "true" : "false");
    const targetId = tab.getAttribute("aria-controls");
    const panel = els.panels.find((p) => p.id === targetId);
    if (panel) panel.hidden = !selected;
  }
}

async function pollSessionStatus(paymentId) {
  if (state.pollTimer) clearTimeout(state.pollTimer);
  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions/${encodeURIComponent(paymentId)}`, {
      cache: "no-store"
    });
    if (res.ok) {
      const data = await res.json();
      const amtLabel = formatDisplay(Number(data.amount));
      if (data.status === "RECONCILED" && data.settlementState === "RECONCILED") {
        closeCheckoutModal();
        setBanner(
          "detected",
          `Thank you! Payment verified — ₹${amtLabel}`,
          `Order ${data.orderId}${data.utrLast4 ? ` · Ref ending ••••${data.utrLast4}` : ""}. Confirmed against the bank statement.`
        );
        els.liveQrLayout.hidden = true;
        els.utrForm.hidden = true;
        loadSupporters();
        return;
      }
      if (data.status === "OBSERVED_SUCCESS") {
        closeCheckoutModal();
        setBanner(
          "detected",
          `Payment received — ₹${amtLabel}!`,
          `Bank credit alert matched automatically${data.utrLast4 ? ` (Ref ending ••••${data.utrLast4})` : ""}. Final confirmation completes on bank statement check.`
        );
        els.liveQrLayout.hidden = true;
        els.utrForm.hidden = true;
        loadSupporters();
        return;
      }
      if (data.status === "MANUAL_REVIEW") {
        setBanner(
          "review",
          `Reference recorded — ₹${amtLabel}`,
          `UTR ending ••••${data.utrLast4 || "••••"} submitted. Still watching for the automatic bank email alert too.`
        );
      } else if (["FAILED", "EXPIRED", "CANCELLED"].includes(data.status)) {
        setBanner(
          "ended",
          `Session ended (${data.status.toLowerCase()})`,
          "You can safely start a fresh payment above."
        );
        return;
      }
    }
  } catch {}
  state.pollTimer = setTimeout(() => pollSessionStatus(paymentId), 3000);
}

function resetCheckoutView() {
  if (state.pollTimer) clearTimeout(state.pollTimer);
  closeCheckoutModal();
  state.activeSession = null;
  els.liveCheckoutBox.hidden = true;
  els.liveQrLayout.hidden = false;
  els.utrForm.hidden = false;
  els.utrInput.value = "";
  els.utrFeedback.textContent = "";
  els.startCheckoutBtn.hidden = false;
  els.checkoutIntroNote.hidden = false;
  hideStatus();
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
  const amtParam = formatParam(state.amount);

  els.startCheckoutBtn.disabled = true;
  els.startCheckoutBtn.textContent = "Opening InfiniteX Pay…";

  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: amtParam,
        coffees: state.cups,
        supporterName: els.supporterName.value.trim(),
        message: els.supporterNote.value.trim(),
        publicOnWall: els.publicWallCheck.checked,
        method: "MANUAL_UPI"
      })
    });
    const data = await res.json();
    if (!res.ok || !data.paymentId) {
      showStatus(data.error || "Could not create payment session right now. Try Quick QR instead.", "error");
      return;
    }

    state.activeSession = { ...data, amountNum: state.amount };
    els.startCheckoutBtn.hidden = true;
    els.checkoutIntroNote.hidden = true;
    els.liveCheckoutBox.hidden = false;
    els.liveQrLayout.hidden = false;
    els.utrForm.hidden = false;
    els.utrFeedback.textContent = "";
    els.liveQrImg.src = `${SUPPORT_CONFIG.tipApiBase}/qr?amount=${encodeURIComponent(amtParam)}`;
    els.liveQrImg.alt = `Dynamic UPI QR code for ₹${amtDisplay}`;
    els.liveQrCaption.textContent = `Scan ₹${amtDisplay} with any UPI app`;
    updateAppLinks("live", state.amount);
    els.checkStatusLink.href = `./order-success.html?payment_id=${encodeURIComponent(data.paymentId)}`;
    els.sessionOrderLabel.textContent = `Order ${data.orderId.slice(0, 16)}…`;

    setBanner(
      "waiting",
      `Waiting for ₹${amtDisplay} payment alert…`,
      "Complete email verification in the InfiniteX Pay popup, or scan the QR below. Checking your bank alert email automatically every 3 seconds."
    );
    activateTab("tab-checkout");
    pollSessionStatus(data.paymentId);
    if (data.checkoutUrl) {
      openCheckoutModal(data.checkoutUrl);
    }
  } catch {
    showStatus("Network error talking to the payment API. Try Quick QR instead.", "error");
  } finally {
    els.startCheckoutBtn.disabled = false;
    els.startCheckoutBtn.textContent = `Pay ₹${amtDisplay} via UPI`;
  }
}

async function submitUtrClaim(e) {
  e.preventDefault();
  if (!state.activeSession?.paymentId) return;
  const utr = els.utrInput.value.trim();
  if (!/^[A-Za-z0-9-]{6,35}$/.test(utr)) {
    els.utrFeedback.textContent = "Enter a valid UPI reference / UTR (6–35 letters or digits).";
    return;
  }
  els.utrSubmitBtn.disabled = true;
  els.utrFeedback.textContent = "Saving reference…";
  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions/${encodeURIComponent(state.activeSession.paymentId)}/utr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ utr })
    });
    const d = await res.json();
    if (!res.ok) {
      els.utrFeedback.textContent = d.error || "Could not save UTR reference.";
      return;
    }
    els.utrFeedback.textContent = `Saved! UTR ending ••••${d.utrLast4} recorded for verification.`;
    els.utrInput.value = "";
    pollSessionStatus(state.activeSession.paymentId);
    loadSupporters();
  } catch {
    els.utrFeedback.textContent = "Network error while saving UTR.";
  } finally {
    els.utrSubmitBtn.disabled = false;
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
      name.textContent = `${s.displayName || "Supporter"} supported with ₹${s.amount}`;
      left.appendChild(name);
      if (s.message) {
        const msg = document.createElement("p");
        msg.textContent = s.message;
        left.appendChild(msg);
      }

      const right = document.createElement("div");
      right.className = "wall-meta";
      const cups = document.createElement("div");
      cups.textContent = `${s.coffees} ${Number(s.coffees) === 1 ? "cup" : "cups"}`;
      const stateBadge = document.createElement("span");
      stateBadge.className = `wall-state ${s.verified ? "verified" : "pending"}`;
      stateBadge.textContent = s.statusLabel || (s.verified ? "Verified" : "Pending bank check");
      right.append(cups, stateBadge);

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
    tab.addEventListener("click", () => activateTab(tab.id));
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
      if (state.activeSession) resetCheckoutView();
      setAmount(Number(btn.dataset.amount), Number(btn.dataset.cups), true);
    });
  }

  els.amountInput.addEventListener("input", () => {
    if (state.activeSession) resetCheckoutView();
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

  els.downloadQrBtn.addEventListener("click", () => downloadQrPngFromImg(els.qrImg, state.amount));
  els.liveDownloadQrBtn.addEventListener("click", () => downloadQrPngFromImg(els.liveQrImg, state.activeSession?.amountNum || state.amount));
  els.startCheckoutBtn.addEventListener("click", startCheckoutSession);
  els.switchToTrackedBtn.addEventListener("click", startCheckoutSession);
  els.newPaymentBtn.addEventListener("click", resetCheckoutView);
  els.openPopupAgainBtn.addEventListener("click", () => {
    if (state.activeSession?.checkoutUrl) openCheckoutModal(state.activeSession.checkoutUrl);
  });
  els.closeCheckoutModalBtn.addEventListener("click", closeCheckoutModal);
  els.checkoutModal.addEventListener("click", (e) => {
    if (e.target === els.checkoutModal) closeCheckoutModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.checkoutModal.hidden) closeCheckoutModal();
  });
  els.utrForm.addEventListener("submit", submitUtrClaim);
}

init();
