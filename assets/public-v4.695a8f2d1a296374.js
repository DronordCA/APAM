"use strict";
document.documentElement.classList.add("js");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-navigation");
const memberMenu = document.querySelector(".member-menu");
function closeMembers() {
  if (memberMenu) memberMenu.open = false;
}
for (const eventName of ["click", "focusin"]) {
  document.addEventListener(eventName, event => {
    if (memberMenu?.open && !memberMenu.contains(event.target)) closeMembers();
  });
}
function setMenu(open) {
  if (!open) closeMembers();
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  navigation.toggleAttribute("data-open", open);
}
menuButton?.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && memberMenu?.open) {
    closeMembers();
    memberMenu.querySelector("summary").focus();
    return;
  }
  if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuButton.focus();
  }
});
navigation?.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
const contact = document.querySelector("#contact-form");
if (contact) {
  const subject = contact.querySelector("#subject");
  const selected = new URLSearchParams(location.search).get("objet");
  if (selected && Array.from(subject.options).some(option => option.value === selected)) subject.value = selected;
  contact.addEventListener("submit", async event => {
    event.preventDefault();
    if (!contact.reportValidity()) return;
    const button = contact.querySelector("button[type=submit]");
    const status = contact.querySelector(".form-status");
    if (button.disabled) return;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    status.hidden = false;
    status.removeAttribute("data-error");
    status.textContent = "Envoi en cours…";
    const data = new FormData(contact);
    data.set("_subject", "Site APAM — " + subject.value);
    data.set("_replyto", String(data.get("email")));
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("https://formsubmit.co/ajax/apam61@orange.fr", {
        method: "POST", headers: { Accept: "application/json" }, body: data, signal: controller.signal
      });
      if (!response.ok) throw Error("Envoi non confirmé");
      const result = await response.json();
      if (result.success !== true && result.success !== "true") throw Error("Envoi non confirmé");
      contact.reset();
      status.textContent = "Votre demande a été acceptée par le service d’envoi. Merci !";
    } catch {
      status.dataset.error = "";
      status.textContent = "L’envoi n’a pas pu être confirmé. Vous pouvez aussi écrire directement à apam61@orange.fr.";
    } finally {
      clearTimeout(deadline);
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  });
}

// Laisser le contenu visible par défaut, y compris à la restauration de la page.
if (typeof window !== "undefined" && window.IntersectionObserver &&
    window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) {
  const observer = new window.IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (target.matches?.(":focus-within,:target")) continue;
      target.classList.add("in-view");
      // Ignore les animations des enfants, parfois plus courtes que celle du bloc.
      const clear = event => {
        if (event.target !== target || event.animationName !== "rise") return;
        target.classList.remove("in-view");
        target.removeEventListener("animationend", clear);
        target.removeEventListener("animationcancel", clear);
      };
      target.addEventListener("animationend", clear);
      target.addEventListener("animationcancel", clear);
    }
  });
  const blocks = ".section-heading, .aircraft-card, .feature-content > h2, .path, .step, .fleet-detail, .site-cta .wrap, .history-card, .person, .contact-links, .practical-grid > div, .faq, .install-help";
  document.querySelectorAll(blocks).forEach(block => {
    if (block.getBoundingClientRect().top >= window.innerHeight) observer.observe(block);
  });
}

function setupInstall(guide, browser) {
  const {navigator, location} = browser;
  const action = document.querySelector("#install-action");
  const status = document.querySelector("#install-status");
  const openApp = document.querySelector("#open-app");
  const help = document.querySelector("#guide-link");
  const qr = document.querySelector(".phone-qr");
  if (['aeroclubapam.fr','www.aeroclubapam.fr'].includes(location.hostname)) {
    qr.querySelector("img").src = "/qr-install-simple.png";
    qr.querySelector("small").textContent = "aeroclubapam.fr";
    qr.hidden = false;
  }

  const agent = navigator.userAgent;
  const apple = /iPhone|iPad|iPod/i.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const selected = apple ? "ios" : /android/i.test(agent) ? "android" : "desktop";
  guide.querySelectorAll("details").forEach(item => { item.open = item.id === selected });
  let pending;
  let installed = false;
  function manual(message) {
    pending = null;
    action.hidden = true;
    action.disabled = false;
    help.hidden = false;
    status.textContent = message;
  }
  function complete() {
    installed = true;
    manual("APAM est installée. Ouvrez l’espace membres pour créer votre nouvel accès.");
    openApp.classList.replace("outline", "light");
    help.hidden = true;
  }
  if (navigator.standalone || browser.matchMedia?.("(display-mode: standalone)").matches) {
    browser.location.replace("/mon-compte.html");
    return;
  }
  browser.addEventListener("appinstalled", complete);
  browser.addEventListener("beforeinstallprompt", event => {
    if (installed) return;
    event.preventDefault();
    pending = event;
    action.hidden = false;
    help.hidden = true;
    status.textContent = "";
  });
  action.addEventListener("click", async () => {
    if (!pending || action.disabled) return;
    const request = pending;
    pending = null;
    action.disabled = true;
    try {
      await request.prompt();
      const choice = await request.userChoice;
      if (!installed) manual(choice.outcome === "accepted" ? "Demande acceptée. Le navigateur termine l’installation." : "Installation annulée. Vous pouvez suivre les étapes ci-dessous.");
    } catch {
      if (!installed) manual("Suivez les étapes ci-dessous pour installer APAM depuis votre navigateur.");
    }
  });

}
const installGuide = document.querySelector(".install-guide");
if (installGuide) setupInstall(installGuide, window);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
