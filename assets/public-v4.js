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
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
function formattedDate(value) {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "";
}
function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = String(value);
  return element;
}
function feedState(feed, message, retry = false) {
  const box = node("div", "feed-message");
  box.append(node("p", "", message));
  if (retry) {
    const button = node("button", "", "Réessayer");
    button.type = "button";
    button.addEventListener("click", () => loadPosts(feed));
    box.append(button);
  }
  feed.replaceChildren(box);
}
function renderPost(post) {
  const card = node("article", "news-card");
  if (post.has_photo && typeof post.id === "string") {
    const image = node("img");
    image.src = "/api/v4/public/photo/" + encodeURIComponent(post.id);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => image.remove(), { once: true });
    card.append(image);
  }
  const body = node("div", "news-content");
  const date = formattedDate(post.created_at);
  if (date) {
    const time = node("time", "", date);
    time.dateTime = String(post.created_at);
    body.append(time);
  }
  body.append(node("h3", "", typeof post.title === "string" ? post.title : "Actualité du club"));
  if (post.event_at) {
    const eventDate = formattedDate(post.event_at);
    const place = typeof post.event_place === "string" ? post.event_place : "";
    const label = [eventDate, place].filter(Boolean).join(" · ");
    if (label) body.append(node("p", "event-info", label));
  }
  if (typeof post.body === "string" && post.body) body.append(node("p", "", post.body));
  card.append(body);
  return card;
}
async function loadPosts(feed) {
  feed.setAttribute("aria-busy", "true");
  feedState(feed, "Chargement des actualités…");
  const abort = new AbortController();
  const deadline = setTimeout(() => abort.abort(), 10000);
  try {
    const response = await fetch("/api/v4/public/posts", { cache: "no-store", credentials: "same-origin", signal: abort.signal });
    if (!response.ok) throw Error("Service indisponible");
    const data = await response.json();
    if (!Array.isArray(data.posts)) throw Error("Réponse invalide");
    const limit = Math.min(50, Math.max(1, Number(feed.dataset.limit) || 3));
    const posts = data.posts.filter(p => p && typeof p === "object").slice(0, limit);
    if (posts.length) feed.replaceChildren(...posts.map(renderPost));
    else feedState(feed, "Aucune nouvelle publication publique pour le moment.");
  } catch {
    feedState(feed, "Les actualités sont temporairement indisponibles.", true);
  } finally {
    clearTimeout(deadline);
    feed.setAttribute("aria-busy", "false");
  }
}
document.querySelectorAll("[data-posts-url]").forEach(feed => {
  loadPosts(feed);
  const refresh = () => {
    if (!document.hidden && feed.getAttribute("aria-busy") !== "true") loadPosts(feed);
  };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
});

const contact = document.querySelector("#contact-form");
if (contact) {
  const subject = contact.querySelector("#subject");
  const selected = new URLSearchParams(location.search).get("objet");
  if (selected && Array.from(subject.options).some(option => option.value === selected)) subject.value = selected;
  contact.addEventListener("submit", async event => {
    event.preventDefault();
    if (!contact.reportValidity()) return;
    if (document.documentElement.dataset.environment === "preview") {
      const status = contact.querySelector(".form-status");
      status.hidden = false;
      status.textContent = "Test réussi : aucun message réel n’a été envoyé.";
      return;
    }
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
    // Deux chemins indépendants : l’e-mail du club et l’espace de gestion de l’application.
    const field = name => String(data.get(name) || "").trim();
    contact.dataset.request ||= crypto.randomUUID?.() || "";
    const byMail = async () => {
      const response = await fetch("https://formsubmit.co/ajax/apam61@orange.fr", {
        method: "POST", headers: { Accept: "application/json" }, body: data, signal: controller.signal
      });
      if (!response.ok) throw Error("Envoi non confirmé");
      const result = await response.json();
      if (result.success !== true && result.success !== "true") throw Error("Envoi non confirmé");
    };
    const toApp = async () => {
      const response = await fetch("/api/v4/public/request", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", signal: controller.signal,
        body: JSON.stringify({ id: contact.dataset.request, subject: field("subject"), name: field("name"), email: field("email"), phone: field("phone"), message: field("message"), honey: field("_honey") })
      });
      if (!response.ok || (await response.json()).ok !== true) throw Error("Envoi non confirmé");
    };
    try {
      const results = await Promise.allSettled([byMail(), toApp()]);
      if (!results.some(result => result.status === "fulfilled")) throw Error("Envoi non confirmé");
      contact.reset();
      delete contact.dataset.request;
      status.textContent = "Votre demande a bien été transmise au club. Merci !";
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
  const preview = /(^|\.)apam-v4-preview\.pages\.dev$/.test(location.hostname);
  if (preview || location.hostname === "aeroclubapam.fr") {
    qr.querySelector("img").src = preview ? "/assets/images/qr-preview.svg" : "/qr-install-simple.png";
    qr.querySelector("small").textContent = preview ? "Version de test · apam-v4-preview.pages.dev" : "aeroclubapam.fr";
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
    manual("APAM est installée. Ouvrez l’application pour accéder à votre compte.");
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
  if (navigator.serviceWorker) navigator.serviceWorker.register("/sw.js").catch(() => {});
}
const installGuide = document.querySelector(".install-guide");
if (installGuide) setupInstall(installGuide, window);
