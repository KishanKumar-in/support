// Public configuration only — ZERO secrets, API keys, webhook secrets, or private UPI IDs belong here.
export const SUPPORT_CONFIG = Object.freeze({
  creatorName: "Kishan Kumar",
  shortName: "Kishan",
  location: "India",
  portfolioUrl: "https://kishankumar-in.github.io/",
  githubUrl: "https://github.com/KishanKumar-in",
  linkedinUrl: "https://www.linkedin.com/in/kishan-kumar-in/",
  email: "kishan.kumar.in@outlook.com",
  whatsappNumber: "919472155733",

  // Self-hosted YouPI-PG public endpoints (server keeps credentials & UPI ID private)
  tipApiBase: "https://pay-api.130-210-42-252.sslip.io/tip",
  gatewayHomeUrl: "https://pay.130-210-42-252.sslip.io/",
  privacyUrl: "https://pay.130-210-42-252.sslip.io/privacy",
  termsUrl: "https://pay.130-210-42-252.sslip.io/terms",

  unitPriceInr: 99,
  minAmountInr: 1,
  maxAmountInr: 100000,

  // Optional alternate payment rails — leave null until you want to publish real details
  optionalLinks: {
    paypalUrl: null,
    wiseUrl: null,
    razorpayMeUrl: null,
    stripeLinkUrl: null,
    bankTransferDetails: null,
    cryptoWallets: null
  }
});
