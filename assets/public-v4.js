"use strict";
document.documentElement.classList.add("js");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-navigation");
function setMenu(open) {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  navigation.toggleAttribute("data-open", open);
}
menuButton?.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", event => {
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
document.querySelectorAll("[data-posts-url]").forEach(loadPosts);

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

// Keep content visible if JS or observation APIs are unavailable.
if (typeof window !== 'undefined' && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .08 });
  document.querySelectorAll('.section-heading,.aircraft-card,.history-card,.path,.step,.fleet-detail,.feature-content,.site-cta .wrap').forEach(el => {
    if (el.matches('.aircraft-card,.history-card,.path,.step')) {
      el.style.setProperty('--delay', (Array.from(el.parentElement.children).indexOf(el) % 4) * .075 + 's');
    }
    reveal.observe(el);
  });
  const features = document.querySelectorAll('.feature-media');
  if (features.length) {
    let scheduled = false;
    function parallax() {
      scheduled = false;
      for (const el of features) {
        const bounds = el.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= innerHeight) continue;
        const fraction = (bounds.top + bounds.height * .5 - innerHeight * .5) / (innerHeight + bounds.height);
        el.style.setProperty('--parallax', (-fraction * bounds.height * .078) + 'px');
      }
    }
    window.addEventListener('scroll', () => {
      if (!scheduled) { scheduled = true; requestAnimationFrame(parallax); }
    }, { passive: true });
    parallax();
  }
}
