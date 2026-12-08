if (window.gsap && window.ScrollTrigger && window.ScrollSmoother) {
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const root = document.documentElement;
    root.classList.add("has-gsap-scroll");

    const smoother = ScrollSmoother.create({
      smooth: 0.8,
      smoothTouch: 0.12,
    });

    function navigateToSection(event) {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const hash = link.hash;
      const section = document.getElementById(hash.slice(1));
      if (!section) return;

      event.preventDefault();
      if (location.hash !== hash) history.pushState(null, "", hash);

      const target = section === document.body ? document.querySelector(".header") : section;
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      smoother.scrollTo(section === document.body ? 0 : section, true);
    }

    document.addEventListener("click", navigateToSection);
    const initialHash = location.hash;
    function alignInitialSection() {
      if (location.hash !== initialHash) return;
      const section = document.getElementById(initialHash.slice(1));
      if (!section || section === document.body) return;
      ScrollTrigger.refresh();
      smoother.scrollTo(section, false);
    }
    if (document.readyState === "complete") alignInitialSection();
    else window.addEventListener("load", alignInitialSection, { once: true });

    return () => {
      document.removeEventListener("click", navigateToSection);
      window.removeEventListener("load", alignInitialSection);
      root.classList.remove("has-gsap-scroll");
    };
  });
}

const header = document.querySelector(".header");
const siteHeader = document.querySelector(".site-header");
const darkHeaderSections = document.querySelectorAll('[data-header-tone="dark"]');
let lastHeaderScroll = Math.max(0, window.scrollY);
let headerToneObserver;

function observeHeaderTone(headerHeight) {
  if (!("IntersectionObserver" in window)) return;

  headerToneObserver?.disconnect();
  const sampleY = Math.min(window.innerHeight - 1, Math.round(headerHeight / 2));
  const bottomInset = window.innerHeight - sampleY - 1;
  const visibleDarkSections = new Set();

  headerToneObserver = new IntersectionObserver((entries, observer) => {
    if (observer !== headerToneObserver) return;
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visibleDarkSections.add(target);
      else visibleDarkSections.delete(target);
    }
    siteHeader.classList.toggle("is-over-dark", visibleDarkSections.size > 0);
  }, { rootMargin: `-${sampleY}px 0px -${bottomInset}px 0px` });

  darkHeaderSections.forEach(section => headerToneObserver.observe(section));
}

function updateHeaderHeight() {
  const height = header.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--measured-header-height", `${height}px`);
  observeHeaderTone(height);
}

function updateHeaderVisibility() {
  const currentScroll = Math.max(0, window.scrollY);
  siteHeader.classList.toggle("has-scrolled", currentScroll > 1);
  const distance = currentScroll - lastHeaderScroll;
  if (currentScroll <= header.offsetHeight) {
    siteHeader.classList.remove("is-hidden");
  } else if (Math.abs(distance) >= 4) {
    siteHeader.classList.toggle("is-hidden", distance > 0);
  } else {
    return;
  }
  lastHeaderScroll = currentScroll;
}

updateHeaderHeight();
updateHeaderVisibility();
new ResizeObserver(updateHeaderHeight).observe(header, { box: "border-box" });
window.addEventListener("resize", updateHeaderHeight);
window.addEventListener("scroll", updateHeaderVisibility, { passive: true });

const heroVideo = document.querySelector(".hero-video");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function updateHeroPlayback() {
  if (reducedMotion.matches) {
    heroVideo.pause();
    return;
  }
  heroVideo.play().catch(() => {
    // The poster remains visible when the browser blocks autoplay.
  });
}

reducedMotion.addEventListener("change", updateHeroPlayback);
updateHeroPlayback();

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("reveal-pending");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15 });

  for (const title of document.querySelectorAll("main section:not(.hero) h2")) {
    let wordIndex = 0;
    for (const node of [...title.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const words = node.textContent.split(/(\s+)/).filter(Boolean);
      node.replaceWith(...words.map(word => {
        if (/^\s+$/.test(word)) return word;
        const span = document.createElement("span");
        span.className = "title-reveal-word";
        span.style.setProperty("--reveal-index", wordIndex++);
        span.textContent = word;
        return span;
      }));
    }
    title.classList.add("title-reveal", "reveal-pending");
    revealObserver.observe(title);
  }
}

const values = document.querySelector(".values");
const valuesTrack = values.querySelector(".values-track");
const valuesGroup = valuesTrack.firstElementChild;
const valuesCopy = valuesGroup.cloneNode(true);
valuesCopy.setAttribute("aria-hidden", "true");

function updateValuesMotion() {
  if (reducedMotion.matches) {
    valuesCopy.remove();
  } else {
    valuesTrack.append(valuesCopy);
  }
  values.classList.toggle("is-moving", !reducedMotion.matches);
}

reducedMotion.addEventListener("change", updateValuesMotion);
updateValuesMotion();

const featureList = document.querySelector("#service-features");
const healthFeatures = featureList.innerHTML;
const healthFeatureCount = featureList.querySelectorAll("details").length;
const serviceMockup = document.querySelector("#service-mockup");
const serviceMore = document.querySelector("#service-more");
const serviceDialog = document.querySelector("#service-dialog");
const serviceButtons = document.querySelectorAll("[data-service]");
const services = {
  health: {
    image: "assets/service-img01-01.png",
    alt: "생활건강 헬스케어 서비스 화면",
    description: "건강검진 결과지 한 장으로 끝나던 건강 관리를,\n매일의 기록과 상담으로 이어지게 만듭니다.",
  },
  cloud: {
    image: "assets/service-img02-01.png",
    alt: "안심클라우드 통합 관리 화면",
    features: [
      { title: "통합 관리", description: "여러 클라우드에 나뉘어 있던 파일을\n한 곳에서 보고, 옮기고, 한 번에 검색합니다." },
      { title: "분실 백업", description: "휴대폰을 잃어버려도 미리 백업해 둔 파일을 다시 확인할 수 있습니다." },
      { title: "안심 공유", description: "필요한 파일만 골라 가족이나 지인에게 공유할 수 있습니다." },
      { title: "주소록 백업", description: "연락처를 미리 백업해 두고, 휴대폰을 바꿀 때 다시 불러올 수 있습니다." },
    ],
  },
  phone: {
    image: "assets/service-img03-01.png",
    alt: "폰지킴 앱 차단 관리 화면",
    features: [
      { title: "내 단말 보호", description: "분실 시 금융앱을 잠그고 추가 피해를 막습니다.\n앱을 골라서 잠그거나, 한 번에 모두 잠글 수 있습니다." },
      { title: "내 폰 위치 추적", description: "휴대폰을 어디에 두었는지 기억나지 않을 때\n지도에서 위치를 확인할 수 있습니다." },
      { title: "가족 보호", description: "가족이 휴대폰을 잃어버렸을 때 단말 보호 조치를 함께 진행할 수 있습니다." },
      { title: "비상 연락처", description: "분실 상황에 연락할 가족이나 지인의 번호를 미리 등록해 둘 수 있습니다." },
    ],
  },
};
let currentService = "health";
let serviceFeatureTrigger = null;
let lastFeatureChange = 0;

function setServiceDescription(paragraph, text) {
  const lines = text.split("\n");
  paragraph.replaceChildren(lines[0]);
  for (const line of lines.slice(1)) {
    paragraph.append(document.createTextNode(" "), document.createElement("br"), line);
  }
}

function renderServiceFeatures(service) {
  if (!service.features) {
    featureList.innerHTML = healthFeatures;
    return;
  }

  const rows = service.features.map((feature, index) => {
    const row = document.createElement("details");
    row.setAttribute("name", "features");
    row.open = index === 0;
    const title = document.createElement("summary");
    title.textContent = feature.title;
    const description = document.createElement("p");
    setServiceDescription(description, feature.description);
    row.append(title, description);
    return row;
  });
  featureList.replaceChildren(...rows);
}

let requestedMockup = serviceMockup.firstElementChild.getAttribute("src");

async function updateServiceMockup() {
  const service = services[currentService];
  const feature = featureList.querySelector("details[open][data-image]");
  const path = feature?.dataset.image ?? service.image;
  if (path === requestedMockup) return;
  requestedMockup = path;

  const incoming = new Image();
  incoming.alt = feature ? `${feature.querySelector("summary").textContent} 화면` : service.alt;
  incoming.src = path;
  try {
    await incoming.decode();
  } catch {
    if (requestedMockup === path) {
      requestedMockup = serviceMockup.lastElementChild.getAttribute("src");
    }
    return;
  }
  if (requestedMockup !== path) return;

  const outgoing = serviceMockup.lastElementChild;
  if (outgoing.getAttribute("src") === path) return;
  if (reducedMotion.matches) {
    serviceMockup.replaceChildren(incoming);
    return;
  }

  outgoing.getAnimations().forEach(animation => animation.cancel());
  outgoing.setAttribute("aria-hidden", "true");
  serviceMockup.replaceChildren(outgoing, incoming);
  const timing = { duration: 300, easing: "ease-in-out" };
  outgoing.animate([{ opacity: 1 }, { opacity: 0 }], timing)
    .finished.then(() => outgoing.remove(), () => {});
  incoming.animate([{ opacity: 0 }, { opacity: 1 }], timing);
}

featureList.addEventListener("toggle", event => {
  if (event.target.open && event.target.hasAttribute("data-image")) updateServiceMockup();
}, true);

for (const button of serviceButtons) {
  button.addEventListener("click", () => {
    currentService = button.dataset.service;
    for (const option of serviceButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }

    const service = services[currentService];
    renderServiceFeatures(service);
    serviceMore.firstChild.textContent = button.textContent.trim() + " 자세히 ";
    if (serviceFeatureTrigger?.isActive) {
      const rows = featureList.querySelectorAll("details");
      openServiceFeature(rows[featureIndexAtProgress(rows.length, serviceFeatureTrigger.progress)]);
      lastFeatureChange = performance.now();
    }
    updateServiceMockup();
  });
}

function featureIndexAtProgress(count, progress) {
  return Math.min(count - 1, Math.floor(progress * count));
}

function openServiceFeature(row) {
  if (!row || row.open) return;
  row.open = true;
  lastFeatureChange = performance.now();
}

if (window.gsap && window.ScrollTrigger) {
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const section = document.querySelector("#services");
    const copy = featureList.parentElement;
    const stepCount = Math.max(
      healthFeatureCount,
      ...Object.values(services).map(service => service.features?.length ?? 0),
    );
    const minimumFeatureTime = 800;
    let featureTimer;

    function syncFeatures(trigger) {
      clearTimeout(featureTimer);
      if (trigger !== serviceFeatureTrigger || !trigger.isActive) return;

      const rows = [...featureList.querySelectorAll("details")];
      const current = rows.findIndex(row => row.open);
      const target = featureIndexAtProgress(rows.length, trigger.progress);
      if (current === target) return;

      const remaining = minimumFeatureTime - (performance.now() - lastFeatureChange);
      if (remaining > 0) {
        featureTimer = setTimeout(() => syncFeatures(trigger), remaining);
        return;
      }

      const next = current < 0 ? target : current + Math.sign(target - current);
      openServiceFeature(rows[next]);
      if (next !== target) {
        featureTimer = setTimeout(() => syncFeatures(trigger), minimumFeatureTime);
      }
    }

    function updatePin() {
      const { paddingTop, paddingBottom, rowGap } = getComputedStyle(section);
      const padding = parseFloat(paddingTop) + parseFloat(paddingBottom);
      const narrow = window.matchMedia("(max-width: 760px)").matches;
      const copyHeight = copy.getBoundingClientRect().height;
      const imageHeight = serviceMockup.getBoundingClientRect().height;
      const rowHeight = narrow
        ? copyHeight + imageHeight + parseFloat(rowGap)
        : Math.max(copyHeight, imageHeight + parseFloat(getComputedStyle(serviceMockup).marginTop));
      if (rowHeight + padding > window.innerHeight + 0.5) {
        clearTimeout(featureTimer);
        serviceFeatureTrigger?.kill();
        serviceFeatureTrigger = null;
      } else if (!serviceFeatureTrigger) {
        serviceFeatureTrigger = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: () => "+=" + stepCount * Math.min(window.innerHeight * 0.55, 420),
          pin: true,
          onUpdate: syncFeatures,
        });
      }
    }

    function navigateToFeature(event) {
      const summary = event.target.closest("summary");
      if (!summary || !serviceFeatureTrigger?.isActive) return;
      const rows = [...featureList.querySelectorAll("details")];
      const index = rows.indexOf(summary.parentElement);
      const { start, end } = serviceFeatureTrigger;
      const target = start + (end - start) * (index + 0.5) / rows.length;

      event.preventDefault();
      openServiceFeature(rows[index]);
      lastFeatureChange = performance.now();
      const smoother = window.ScrollSmoother?.get();
      if (smoother) smoother.scrollTo(target, true);
      else window.scrollTo({ top: target, behavior: "smooth" });
    }

    const observer = new ResizeObserver(updatePin);
    observer.observe(copy);
    window.addEventListener("resize", updatePin);
    featureList.addEventListener("click", navigateToFeature);
    updatePin();

    return () => {
      clearTimeout(featureTimer);
      observer.disconnect();
      window.removeEventListener("resize", updatePin);
      featureList.removeEventListener("click", navigateToFeature);
      serviceFeatureTrigger?.kill();
      serviceFeatureTrigger = null;
    };
  });
}

serviceMore.addEventListener("click", () => {
  serviceDialog.querySelector("h2").textContent =
    document.querySelector('[data-service][aria-pressed="true"]').textContent;
  const service = services[currentService];
  setServiceDescription(serviceDialog.querySelector("p"), service.features?.[0].description ?? service.description);
  serviceDialog.showModal();
});

const officeDialog = document.querySelector("#office-dialog");
const pressDialog = document.querySelector("#press-dialog");
const galleryControls = document.querySelector("#office-gallery-controls");

for (const dialog of document.querySelectorAll(".layer-dialog")) {
  const actions = dialog.querySelector(":scope > .office-dialog-actions");
  const isBackdrop = target => target === dialog || target === actions;
  let backdropPressed = false;

  dialog.addEventListener("pointerdown", event => {
    backdropPressed = event.button === 0 && isBackdrop(event.target);
  });
  dialog.addEventListener("click", event => {
    const shouldClose = backdropPressed && isBackdrop(event.target);
    backdropPressed = false;
    if (shouldClose) dialog.close();
  });
}

for (const button of document.querySelectorAll("[data-press]")) {
  button.addEventListener("click", () => {
    const card = button.closest("article");
    const cardDate = card.querySelector("time");
    const dialogDate = pressDialog.querySelector("time");
    const cardImage = card.querySelector("img");
    const dialogImage = pressDialog.querySelector(".press-dialog-image");

    pressDialog.querySelector("h2").textContent = button.innerText.replace(/\s+/g, " ").trim();
    dialogDate.dateTime = cardDate.dateTime;
    dialogDate.textContent = cardDate.textContent;
    dialogImage.src = cardImage.getAttribute("src");
    dialogImage.alt = cardImage.alt;
    pressDialog.querySelector(".press-dialog-copy").replaceChildren(
      document.getElementById(button.dataset.press).content.cloneNode(true),
    );
    pressDialog.showModal();
    pressDialog.scrollTop = 0;
  });
}

for (const gallery of officeDialog.querySelectorAll(".office-gallery")) {
  const photos = [...gallery.querySelectorAll(".office-gallery-photo")];
  let currentPhoto = 0;
  gallery.append(galleryControls.content.cloneNode(true));

  function movePhoto(direction) {
    photos[currentPhoto].hidden = true;
    currentPhoto = (currentPhoto + direction + photos.length) % photos.length;
    photos[currentPhoto].hidden = false;
  }

  gallery.querySelector(".office-gallery-prev").addEventListener("click", () => movePhoto(-1));
  gallery.querySelector(".office-gallery-next").addEventListener("click", () => movePhoto(1));
}

for (const trigger of document.querySelectorAll("[data-dialog]")) {
  trigger.addEventListener("click", () => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    dialog.showModal();
    if (dialog === officeDialog) dialog.scrollTop = 0;
  });
}
