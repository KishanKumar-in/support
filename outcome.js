import { SUPPORT_CONFIG } from "./config.js";

const statusHeading = document.getElementById("outcomeHeading");
const statusLead = document.getElementById("outcomeLead");
const detailsBox = document.getElementById("outcomeDetails");
const statusBadge = document.getElementById("outcomeStatusMsg");

function addRow(label, value) {
  const row = document.createElement("div");
  const k = document.createElement("span");
  k.textContent = label;
  const v = document.createElement("strong");
  v.textContent = value;
  row.append(k, v);
  detailsBox.appendChild(row);
}

async function hydrateSuccess() {
  const params = new URLSearchParams(window.location.search);
  const paymentId = params.get("payment_id") || params.get("paymentId") || "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paymentId)) {
    detailsBox.hidden = true;
    statusBadge.textContent = "No payment session ID found in link. If you paid, Kishan will verify it against the bank record.";
    statusBadge.className = "status-msg warn";
    statusBadge.hidden = false;
    return;
  }

  try {
    const res = await fetch(`${SUPPORT_CONFIG.tipApiBase}/sessions/${encodeURIComponent(paymentId)}`, {
      cache: "no-store"
    });
    if (!res.ok) throw new Error("not found");
    const d = await res.json();
    detailsBox.replaceChildren();
    addRow("Order", d.orderId);
    addRow("Amount", `₹${d.amount}`);
    addRow("Method", d.method);
    addRow("Status", d.status);
    if (d.utrLast4) addRow("UTR ending", `••••${d.utrLast4}`);
    detailsBox.hidden = false;

    if (d.status === "RECONCILED" && d.settlementState === "RECONCILED") {
      statusHeading.textContent = "Thank you — payment verified";
      statusLead.textContent = "Your support has been confirmed against the Kotak bank statement.";
      statusBadge.textContent = "Settlement status: RECONCILED";
      statusBadge.className = "status-msg ok";
    } else if (d.status === "OBSERVED_SUCCESS") {
      statusHeading.textContent = "Payment received — pending verification";
      statusLead.textContent = "We detected a matching bank alert and are keeping this marked pending until Kotak statement reconciliation completes.";
      statusBadge.textContent = "Settlement status: NOT_RECONCILED (bank check pending)";
      statusBadge.className = "status-msg warn";
    } else if (d.status === "MANUAL_REVIEW") {
      statusHeading.textContent = "UTR submitted — pending bank review";
      statusLead.textContent = "Your transaction reference is recorded. Kishan will verify it directly in Kotak bank records.";
      statusBadge.textContent = "Settlement status: MANUAL_REVIEW";
      statusBadge.className = "status-msg warn";
    } else {
      statusHeading.textContent = "Checkout opened — awaiting payment";
      statusLead.textContent = "This page only displays status confirmed by the server. If you already transferred funds, check back shortly.";
      statusBadge.textContent = `Current status: ${d.status}`;
      statusBadge.className = "status-msg warn";
    }
    statusBadge.hidden = false;
  } catch {
    detailsBox.hidden = true;
    statusBadge.textContent = "Unable to verify session status right now. If money left your account, email kishan.kumar.in@outlook.com.";
    statusBadge.className = "status-msg warn";
    statusBadge.hidden = false;
  }
}

if (document.body.dataset.outcome === "success") {
  hydrateSuccess();
}
