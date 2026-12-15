/**
 * ============================================================================
 *  THE RUN CHALLENGE — SHIRT PRE-ORDER  ·  CENTRAL CONFIG FILE
 * ----------------------------------------------------------------------------
 *  EVERYTHING you need to edit before / after launch lives in this one file.
 *  No code changes anywhere else are required for the items listed in README.
 *
 *  HOW TO EDIT
 *   1. Edit the values below (plain text inside the quotes "..." ).
 *   2. Save the file and re-deploy / restart the server. Done.
 *
 *  This file is shared by BOTH the browser (window.RUN_CONFIG) and the
 *  Node.js server (module.exports), so server-side things like the admin
 *  password and contact email are also configured here.
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RUN_CONFIG = factory();
})(typeof self !== "undefined" ? self : this, function () {
  return {

    /* ------------------------------------------------------------------ *
     * 1. SITE BASICS
     * ------------------------------------------------------------------ */
    siteName: "The RUN Challenge",
    eventUrl: "https://the-run-challenge.raiselysite.com",

    /* ------------------------------------------------------------------ *
     * 2. HERO BANNER — pre-order deadlines & shipping dates
     *    Replace with Jayme's final copy before launch.
     * ------------------------------------------------------------------ */
    hero: {
      badge: "Official Challenge Shirt — 2027 Edition",
      titleA: "Pre-order your",
      titleHighlight: "Challenge shirt",
      subtitle:
        "Every runner gets the 2027 Challenge shirt, with the RUN logo on the front. " +
        "Reserve yours now — no payment taken today, pay on pickup / delivery.",
      deadlineLine: "Pre-orders close: [15 January 2027 — final date TBC]",
      shippingLine: "Shirts ship & pickup points open: [early February 2027 — final date TBC]",
      cta: "Pre-Order Now",
    },

    /* ------------------------------------------------------------------ *
     * 3. PRODUCT IMAGES  ➜ swap in the real shoot photos after Dec 15 & 17
     *    Just paste the new image URLs (or /images/shirt-men.jpg paths)
     *    after uploading the photos to the public/images folder.
     * ------------------------------------------------------------------ */
    products: {
      mens: {
        name: "Men's Challenge Shirt",
        image: "https://placehold.co/800x800/16324a/ff5a3c?text=Men%27s+Shirt%0A(photo+coming+15+Dec)",
        sizes: ["XS", "S", "M", "L", "XL", "XXL", "3XL"],
      },
      womens: {
        name: "Women's Challenge Shirt",
        image: "https://placehold.co/800x800/ff5a3c/ffffff?text=Women%27s+Shirt%0A(photo+coming+17+Dec)",
        sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      },
    },

    /* ------------------------------------------------------------------ *
     * 4. SIZE CHART (used by the interactive Size Chart modal)
     *    All measurements in cm. Edit to match the final spec sheet.
     * ------------------------------------------------------------------ */
    sizeChart: {
      womens: [
        { size: "XS",  chest: 76,  length: 62 },
        { size: "S",   chest: 82,  length: 64 },
        { size: "M",   chest: 88,  length: 66 },
        { size: "L",   chest: 94,  length: 68 },
        { size: "XL",  chest: 100, length: 70 },
        { size: "XXL", chest: 108, length: 72 },
      ],
      mens: [
        { size: "XS",  chest: 84,  length: 66 },
        { size: "S",   chest: 90,  length: 68 },
        { size: "M",   chest: 96,  length: 70 },
        { size: "L",   chest: 102, length: 72 },
        { size: "XL",  chest: 108, length: 74 },
        { size: "XXL", chest: 116, length: 76 },
        { size: "3XL", chest: 124, length: 78 },
      ],
    },

    /* ------------------------------------------------------------------ *
     * 5. PARTICIPATING COMPANIES  ➜ paste your real list here.
     *    Each entry: name, address, phone. The dropdown on the form
     *    auto-fills address & phone when a company is selected.
     * ------------------------------------------------------------------ */
    companies: [
      { name: "Sample Company Ltd",      address: "21/F, 88 Queensway, Admiralty, Hong Kong", phone: "+852 3000 0001" },
      { name: "Harbourview Trading Co.", address: "Suite 1201, 25 Canton Road, Tsim Sha Tsui, Kowloon", phone: "+852 3000 0002" },
      { name: "Peak Consulting Group",   address: "8/F, 9 Des Voeux Road Central, Central, Hong Kong", phone: "+852 3000 0003" },
    ],

    /* ------------------------------------------------------------------ *
     * 6. PICKUP POINTS / DELIVERY  ➜ edit names, addresses and schedule notes
     * ------------------------------------------------------------------ */
    pickupPoints: [
      {
        id: "pokfulam",
        label: "RUN Community Centre — Pok Fu Lam",
        address: "[Pickup address — to be confirmed]",
        schedule: "Pickup schedule: [weekdays 9am–6pm, from Feb 2027 — TBC]",
      },
      {
        id: "central",
        label: "Central — Wrap-Up Event Desk",
        address: "[Venue address — to be confirmed]",
        schedule: "Pickup schedule: [Challenge Week only — TBC]",
      },
      {
        id: "courier",
        label: "Courier delivery to my address",
        address: "",
        schedule: "Delivery fee & timing confirmed by email after pre-order closes. A delivery address will be required.",
        needsAddress: true,
      },
    ],

    /* ------------------------------------------------------------------ *
     * 7. CONTACT & TEAM / COMPANY BULK ORDERS
     * ------------------------------------------------------------------ */
    contactEmail: "hello@run.org.hk",   // ⬅ used for every mailto: button
    bulkOrderMessage:
      "Ordering for a team or company? Email us to receive your dedicated bulk-order link.",

    /* ------------------------------------------------------------------ *
     * 8. MARY'S ADMIN DASHBOARD  ⬅ CHANGE THIS PASSWORD BEFORE LAUNCH!
     *    (Minimum 8 characters recommended.)
     * ------------------------------------------------------------------ */
    adminPassword: "change-me-before-launch",

    /* ------------------------------------------------------------------ */
  };
});
