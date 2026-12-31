/* ==========================================================================
   PART 1: STAY UNTOUCHED
   Core page/language/motion/modal/form engine — rarely needs changes.
   ========================================================================== */

const ROOT = document.body.dataset.root || "";

const TRANSLATIONS = {
  en: {
    toggle_label: "中",
    nav_work: "work",
    nav_about: "info",
    watch_reel: "Showreel",
    modal_client_label: "client",
    modal_credits_label: "credits",
    clock_china: "SHANGHAI, SHENZHEN",
    clock_us: "US ET",
    about_title: "all about ...•o0Ö clumsy hands",
    about_bio:
      "<p>🐛毳手 clumsy hands is an animation & creative studio (also a lil animated caterpillar...•o0Ö) created by a group of independent animation directors in China.</p><p>We make illustration-led films and visual campaigns using tactile 2D animation and experimental, handcrafted techniques.</p><p>Working with brands and agencies around the world, we handle everything from early art direction to the final handcrafted frames.</p>",
    meta_disc_label: "selected clients",
    meta_disc_val: "GIADA, Tencent, SHANGXIA, Short Sentence, OSUGA",
    meta_social_label: "connect",
    meta_inquiries_label: "say hello",
  },
  zh: {
    toggle_label: "EN",
    nav_work: "作品",
    nav_about: "关于",
    watch_reel: "精选作品集",
    modal_client_label: "客户",
    modal_credits_label: "制作名单",
    clock_china: "上海，深圳",
    clock_us: "美国东部",
    about_title: "关于 ...•o0Ö 毳手的一切",
    about_bio:
      "<p>🐛毳手 clumsy hands 是一个独立动画与创意工作室（也是一只动感毛毛虫...•o0Ö），由多位动画影展与广告节奖入围作者创立而成。</p><p>我们专注于以高品质插画为核心的视觉与影像创作，偏爱具有触感的二维动画与实验性的手工表达。</p><p>从概念美术指导到最终的手绘逐帧创作，为不同品牌和创意团队提供完整的全流程制作服务。</p>",
    meta_disc_label: "合作品牌",
    meta_disc_val: "GIADA, 腾讯, 上下, 短句, 大人糖",
    meta_social_label: "关注我们",
    meta_inquiries_label: "打个招呼",
  }
};

let currentLang = localStorage.getItem("chs_lang") === "zh" ? "zh" : "en";
let activeProject = null;
let hasRenderedProjects = false;

const langToggleBtn = document.getElementById("lang-toggle");
const projectGrid = document.getElementById("project-grid");
const modal = document.getElementById("project-modal");
let rollingResizeHandler = null;

function t(key) {
  return TRANSLATIONS[currentLang][key] || TRANSLATIONS.en[key] || "";
}

function getLocalizedText(value, lang = currentLang) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.en || value.zh || "";
}

const LOCATION_CLOCK_FORMATTERS = {
  cst: new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }),
  est: new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Panama",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  })
};

function updateLocationClock() {
  const clock = document.querySelector("[data-location-clock]");
  if (!clock) return;

  const now = new Date();
  clock.querySelectorAll("[data-clock-zone='cst']").forEach((element) => {
    element.textContent = LOCATION_CLOCK_FORMATTERS.cst.format(now);
  });
  clock.querySelectorAll("[data-clock-zone='est']").forEach((element) => {
    element.textContent = LOCATION_CLOCK_FORMATTERS.est.format(now);
  });
  clock.querySelectorAll("time").forEach((element) => {
    element.dateTime = now.toISOString();
  });
}

function initLocationClock() {
  if (!document.querySelector("[data-location-clock]")) return;

  updateLocationClock();
  window.setInterval(updateLocationClock, 1000);
}

function isSafeUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

function applyLanguage() {
  document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";

  if (langToggleBtn) {
    langToggleBtn.textContent = t("toggle_label");
  }

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (el.dataset.i18n === "about_bio") {
      el.innerHTML = t("about_bio");
    } else {
      el.textContent = t(el.dataset.i18n);
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  if (projectGrid) {
    renderProjects();
  }

  if (activeProject && modal && modal.open) {
    updateModalHeader(activeProject);
  }
}

if (langToggleBtn) {
  langToggleBtn.addEventListener("click", () => {
    currentLang = currentLang === "en" ? "zh" : "en";
    localStorage.setItem("chs_lang", currentLang);
    applyLanguage();
  });
}

function buildMinimalYouTubeUrl(videoId, autoplay = true) {
  const params = new URLSearchParams({
    rel: "0",
    iv_load_policy: "3",
    playsinline: "1"
  });
  if (autoplay) params.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

function extractVimeoId(input = "") {
  const match = String(input).match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (match) return match[1];
  const digits = String(input).trim();
  return /^\d+$/.test(digits) ? digits : "";
}

function buildVimeoEmbedUrl(videoIdOrUrl, autoplay = true, loop = false, background = false) {
  const id = extractVimeoId(videoIdOrUrl);
  const params = new URLSearchParams({
    dnt: "1",
    playsinline: "1"
  });
  if (autoplay) {
    params.set("autoplay", "1");
    params.set("muted", "1");
  }
  if (loop) params.set("loop", "1");
  if (background) params.set("background", "1");
  return `https://player.vimeo.com/video/${encodeURIComponent(id)}?${params.toString()}`;
}

function mountVideoPlayer(container, entry, title) {
  const type = (entry.videoType || "").toLowerCase();

  if (type === "mp4" && entry.videoSrc) {
    container.innerHTML = `
      <video controls autoplay playsinline preload="metadata">
        <source src="${entry.videoSrc}" type="video/mp4" />
      </video>
    `;
  } else if (type === "vimeo") {
    const src = buildVimeoEmbedUrl(
      entry.videoId || entry.videoUrl || entry.videoSrc,
      entry.autoplay === true || Boolean(entry.poster),
      entry.loop === true,
      entry.background === true
    );
    container.innerHTML = `
      <iframe
        src="${src}"
        title="${title}"
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      ></iframe>
    `;
  } else {
    container.innerHTML = `
      <iframe
        src="${buildMinimalYouTubeUrl(entry.videoId, true)}"
        title="${title}"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
      ></iframe>
    `;
  }
}

function createMediaElement(entry, title) {
  const box = document.createElement("div");
  box.className = "media-item";

  if (entry.kind === "image") {
    box.innerHTML = `<img src="${entry.src}" alt="${title}" loading="lazy" />`;
    return box;
  }

  box.classList.add("is-video");
  if (entry.aspectRatio) {
    box.style.setProperty("--media-aspect-ratio", entry.aspectRatio);
  }

  if (entry.poster) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "video-poster-btn";
    btn.setAttribute("aria-label", `Play ${title}`);
    btn.innerHTML = `
      <img src="${entry.poster}" alt="${title}" loading="lazy" />
      <span class="play-glyph" aria-hidden="true">▶</span>
    `;
    btn.addEventListener("click", () => mountVideoPlayer(box, entry, title));
    box.appendChild(btn);
  } else {
    mountVideoPlayer(box, entry, title);
  }

  return box;
}

function renderClientBlock(project) {
  const clientBlock = document.getElementById("modal-client-block");
  const clientContainer = document.getElementById("modal-client");
  if (!clientBlock || !clientContainer) return;

  const clientData = project.clientDetail || project.client;
  const clientName =
    typeof clientData === "object" && clientData !== null && "name" in clientData
      ? getLocalizedText(clientData.name)
      : getLocalizedText(clientData);
  const clientUrl =
    typeof clientData === "object" && clientData !== null && "url" in clientData
      ? clientData.url
      : project.clientUrl || "";

  clientContainer.innerHTML = "";

  if (!clientName) {
    clientBlock.hidden = true;
    return;
  }

  clientBlock.hidden = false;

  if (isSafeUrl(clientUrl)) {
    const link = document.createElement("a");
    link.href = clientUrl.trim();
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "sheet-client-link";
    link.textContent = clientName;
    clientContainer.appendChild(link);
  } else {
    const span = document.createElement("span");
    span.className = "sheet-client-text";
    span.textContent = clientName;
    clientContainer.appendChild(span);
  }
}

function renderCreditsBlock(project) {
  const creditsBlock = document.getElementById("modal-credits-block");
  const creditsList = document.getElementById("modal-credits");
  if (!creditsBlock || !creditsList) return;

  const credits = Array.isArray(project.credits) ? project.credits : [];
  creditsList.innerHTML = "";

  if (!credits.length) {
    creditsBlock.hidden = true;
    return;
  }

  creditsBlock.hidden = false;

  credits.forEach((credit) => {
    const li = document.createElement("li");
    li.className = "sheet-credit-item";

    const roleText = getLocalizedText(credit.role);
    const nameText = getLocalizedText(credit.name);
    const lineText = !roleText && !nameText ? getLocalizedText(credit.line || credit) : "";

    if (lineText) {
      li.textContent = lineText;
      creditsList.appendChild(li);
      return;
    }

    if (roleText) {
      const roleSpan = document.createElement("span");
      roleSpan.className = "sheet-credit-role";
      roleSpan.textContent = roleText;
      li.appendChild(roleSpan);
    }

    if (nameText) {
      if (isSafeUrl(credit.url)) {
        const a = document.createElement("a");
        a.href = credit.url.trim();
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "sheet-credit-link";
        a.textContent = nameText;
        li.appendChild(a);
      } else {
        const nameSpan = document.createElement("span");
        nameSpan.className = "sheet-credit-name";
        nameSpan.textContent = nameText;
        li.appendChild(nameSpan);
      }
    }

    creditsList.appendChild(li);
  });
}

function updateModalHeader(project) {
  document.getElementById("modal-title").textContent = getLocalizedText(project.title);
  document.getElementById("modal-description").textContent = getLocalizedText(project.description);
  renderClientBlock(project);
  renderCreditsBlock(project);
}

function startRollingMedia(row, loop = false) {
  let direction = 1;
  let isPaused = false;
  let isPointerOver = false;
  let hasFocus = false;
  let isDragging = false;
  let previousTime = 0;
  let animatedScrollLeft = row.scrollLeft;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  const loopGroup = loop
    ? row.querySelector(".about-marquee-group")
    : null;
  const cursorDot = document.querySelector(".cursor-dot");

  row.tabIndex = 0;
  row.setAttribute("role", "region");
  row.setAttribute("aria-label", row.dataset.projectTitle);

  row.addEventListener("pointerenter", () => {
    isPointerOver = true;
    if (cursorDot) cursorDot.style.opacity = "0";
  });
  row.addEventListener("pointerleave", () => {
    isPointerOver = false;
    isPaused = hasFocus || isDragging;
    if (cursorDot) cursorDot.style.opacity = isDragging ? "0" : "1";
  });
  row.addEventListener("focusin", () => {
    hasFocus = true;
    isPaused = true;
  });
  row.addEventListener("focusout", () => {
    hasFocus = false;
    isPaused = isDragging;
  });
  row.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    isDragging = true;
    isPaused = true;
    dragStartX = event.clientX;
    dragStartScrollLeft = row.scrollLeft;
    row.classList.add("is-dragging");
    row.setPointerCapture(event.pointerId);
    if (cursorDot) cursorDot.style.opacity = "0";
    event.preventDefault();
  });
  row.addEventListener("pointermove", (event) => {
    if (!isDragging) return;
    const scrollLeft = dragStartScrollLeft - (event.clientX - dragStartX);
    if (loopGroup) {
      const loopWidth = loopGroup.getBoundingClientRect().width;
      animatedScrollLeft = loopWidth
        ? ((scrollLeft % loopWidth) + loopWidth) % loopWidth
        : scrollLeft;
      row.scrollLeft = animatedScrollLeft;
    } else {
      row.scrollLeft = scrollLeft;
      animatedScrollLeft = row.scrollLeft;
    }
  });

  const finishDragging = (event) => {
    if (!isDragging) return;
    isDragging = false;
    isPaused = hasFocus;
    row.classList.remove("is-dragging");
    if (row.hasPointerCapture(event.pointerId)) {
      row.releasePointerCapture(event.pointerId);
    }
    if (cursorDot && !isPointerOver) cursorDot.style.opacity = "1";
  };
  row.addEventListener("pointerup", finishDragging);
  row.addEventListener("pointercancel", finishDragging);

  function roll(timestamp) {
    if (!row.isConnected) return;

    const elapsed = previousTime ? Math.min(timestamp - previousTime, 50) : 0;
    previousTime = timestamp;

    const maxScroll = row.scrollWidth - row.clientWidth;
    if (!isPaused && loopGroup) {
      const loopWidth = loopGroup.getBoundingClientRect().width;
      if (loopWidth > 0) {
        animatedScrollLeft = (animatedScrollLeft + elapsed * 0.025) % loopWidth;
        row.scrollLeft = animatedScrollLeft;
      }
    } else if (!isPaused && maxScroll > 0) {
      animatedScrollLeft += direction * elapsed * 0.025;

      if (animatedScrollLeft >= maxScroll) {
        animatedScrollLeft = maxScroll;
        direction = -1;
      } else if (animatedScrollLeft <= 0) {
        animatedScrollLeft = 0;
        direction = 1;
      }
      row.scrollLeft = animatedScrollLeft;
    }

    window.requestAnimationFrame(roll);
  }

  window.requestAnimationFrame(roll);
}

function fitRollingRowsToModal(rows) {
  if (!modal || !modal.open) return;

  const modalRect = modal.getBoundingClientRect();
  rows.forEach((row) => {
    if (!row.isConnected) return;

    const rowTop = row.getBoundingClientRect().top - modalRect.top + modal.scrollTop;
    row.style.height = `${Math.max(180, modal.clientHeight - rowTop)}px`;
  });
}

function openProject(project) {
  if (!modal) return;
  activeProject = project;
  modal.classList.toggle("project-modal--reel", project.isReel === true);
  const gallery = document.getElementById("modal-gallery");
  const title = getLocalizedText(project.title);

  updateModalHeader(project);
  gallery.innerHTML = "";
  modal.scrollTop = 0;

  const blocks = project.media || [];
  let i = 0;

  while (i < blocks.length) {
    const current = blocks[i];
    const next = blocks[i + 1];

    if (current.layout === "rolling") {
      const row = document.createElement("div");
      row.className = "media-row is-rolling";
      row.dataset.projectTitle = title;

      while (i < blocks.length && blocks[i].layout === "rolling") {
        row.appendChild(createMediaElement(blocks[i], title));
        i += 1;
      }

      gallery.appendChild(row);
    } else if (current.layout === "pair" && next && next.layout === "pair") {
      const row = document.createElement("div");
      row.className = "media-row is-two-col";
      row.appendChild(createMediaElement(current, title));
      row.appendChild(createMediaElement(next, title));
      gallery.appendChild(row);
      i += 2;
    } else {
      const row = document.createElement("div");
      row.className = "media-row";
      row.appendChild(createMediaElement(current, title));
      gallery.appendChild(row);
      i += 1;
    }
  }

  if (typeof modal.showModal === "function") {
    modal.showModal();
  } else {
    modal.setAttribute("open", "");
  }
  const rollingRows = Array.from(gallery.querySelectorAll(".media-row.is-rolling"));
  if (rollingRows.length) {
    const fitRows = () => fitRollingRowsToModal(rollingRows);
    rollingResizeHandler = fitRows;
    window.addEventListener("resize", fitRows);
    gallery.querySelectorAll("img").forEach((image) => {
      image.addEventListener("load", fitRows, { once: true });
    });
    fitRows();
    rollingRows.forEach(startRollingMedia);
  }
  const cursorDot = document.querySelector(".cursor-dot");
  if (cursorDot) modal.appendChild(cursorDot);
  document.querySelectorAll(".cursor-tail-dot").forEach((tailDot) => {
    modal.appendChild(tailDot);
  });
}

function closeProject() {
  if (!modal) return;
  activeProject = null;
  modal.classList.remove("project-modal--reel");
  if (rollingResizeHandler) {
    window.removeEventListener("resize", rollingResizeHandler);
    rollingResizeHandler = null;
  }
  document.getElementById("modal-gallery").innerHTML = "";
  if (typeof modal.close === "function" && modal.open) {
    modal.close();
  } else {
    modal.removeAttribute("open");
  }
  const cursorDot = document.querySelector(".cursor-dot");
  if (cursorDot) {
    cursorDot.style.opacity = "1";
    document.body.appendChild(cursorDot);
  }
  document.querySelectorAll(".cursor-tail-dot").forEach((tailDot) => {
    document.body.appendChild(tailDot);
  });
}

function renderProjects() {
  if (!projectGrid) return;
  projectGrid.innerHTML = "";
  const shouldReveal = !hasRenderedProjects;

  PROJECTS.forEach((project) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = shouldReveal
      ? "project-card project-card--reveal"
      : "project-card";

    const subtitle =
      typeof project.cardSub === "object" && project.cardSub !== null
        ? getLocalizedText(project.cardSub)
        : getLocalizedText(project.client);

    card.innerHTML = `
      <div class="thumb-frame ${project.ratioClass}">
        <img src="${project.thumb}" alt="${getLocalizedText(project.title)}" loading="lazy" />
      </div>
      <span class="card-title">${getLocalizedText(project.title)}</span>
      <span class="card-sub">${subtitle}</span>
    `;
    card.addEventListener("click", () => openProject(project));
    projectGrid.appendChild(card);
  });

  if (shouldReveal) {
    revealProjectCards(projectGrid.querySelectorAll(".project-card--reveal"));
    hasRenderedProjects = true;
  }
}

function revealProjectCards(cards) {
  if (!("IntersectionObserver" in window)) {
    cards.forEach((card) => card.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, observer) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) =>
          a.target.compareDocumentPosition(b.target) &
          Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1
        )
        .forEach((entry, index) => {
          entry.target.style.setProperty("--reveal-delay", `${index * 100}ms`);
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
    },
    { threshold: 0.1 }
  );

  cards.forEach((card) => observer.observe(card));
}

if (modal) {
  document.getElementById("close-modal").addEventListener("click", closeProject);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeProject();
  });
  modal.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeProject();
  });
}

const watchReelButton = document.getElementById("watch-reel");
if (watchReelButton && modal) {
  watchReelButton.addEventListener("click", () => {
    openProject({
      isReel: true,
      title: { en: "watch our reel", zh: "观看我们的作品集" },
      description: "",
      media: [
        {
          layout: "single",
          kind: "video",
          videoType: "vimeo",
          videoUrl: "https://vimeo.com/1163651469?share=copy&fl=sv&fe=ci",
          poster: "../assets/thumb.jpg",
          autoplay: false
        }
      ]
    });
  });
}

/* ==========================================================================
   PART 2: UPDATE WHEN ADDING / EDITING PROJECTS
   Each project has a grid thumbnail (`ratioClass`, `thumb`) and a `media` stack
   shown inside the project window.

   In each project:
   - `client`: { name: { en, zh }, url: "https://..." } (or plain string/bilingual object)
   - `credits`: array of `{ role: { en, zh }, name: { en, zh }, url?: "https://..." }`
   ========================================================================== */

const PROJECTS = [
  {
    id: "01",
    title: { en: "GIADA CNY 2026", zh: "GIADA 2026 马年动画" },
    client: {
      name: { en: "GIADA", zh: "GIADA" },
      url: "https://www.giada.com/"
    },
    cardSub: { en: "Campaign, Direction, Art Direction, 2D animation, Illustration", zh: "企划，导演，美术指导，二维动画，插画" },
    year: "2026",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/giadahorsethumb.gif`,
    description: {
      en: "For GIADA's CNY 2026 collection: A frame-by-frame 2D animation for the Year of the Horse, where the scroll unfolds and the spirited horse travels between Eastern landscapes and Western mystery gardens, celebrating a new season of freedom and abundance.",
      zh: "为意大利静奢品牌GIADA制作的马年新春二维动画。画卷舒展，灵马游历于东方山水与西方秘境之间，致意自由丰盈的新春时节。"
    },
    credits: [
      {
        name: { en: "Creative: GIADA team | Direction & Production: clumsy hands | Art Direction: Onon Li | Animation & Illustration: clumsy hands | Music & SFX: maybebaileys ", zh: "创意：GIADA团队 | 制作：毳手 clumsy hands | 美术指导：Onon | 动画与插画：毳手 clumsy hands | 音乐与音效：maybebaileys" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1163653792",
        poster: `${ROOT}assets/giadahorse04.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadahorsever1.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadahorsever2.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadahorsever3.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadahorsever4.png`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorsestoryboard.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorsebts.gif`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giada_horseredpacket.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorse01.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorse02.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorse03.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giada_horse_bg.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giada_horsedesign.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadahorseredpacket.png`
      }
    ]
  },
  {
    id: "02",
    title: { en: "GIADA Flower on the Rock Season 8", zh: "GIADA 岩中花述第八季" },
    client: {
      name: { en: "GIADA", zh: "GIADA" },
      url: "https://www.giada.com/"
    },
    cardSub: { en: "Campaign, Key Visual Design, Art Direction, Creative Direction, Photography", zh: "企划，主视觉设计，美术指导，创意指导，摄影" },
    year: "2025",
    ratioClass: "ratio-3-4",
    thumb: `${ROOT}assets/flowerontherockthumb.png`,
    description: {
      en: "For GIADA's podcast 'Flower on the Rock' Season 8: We explore the experimental and surprising possibilities of lumen printings, using the flow of natural light to create an unpredictable development process with light, time, and flowers. This brings a natural visual expression of feminine power.",
      zh: "为意大利静奢品牌GIADA出品的播客《岩中花述》创作的第八季主视觉设计，在自然光的流动中展开一次实验与惊喜的探索。让光、时间与花共同完成不可预设的显影，为女性力量带来一种自然生长的视觉表达。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Art Direction & Lumen Printing Artist: Onon Li | Creative Direction & Post-Production: Yujie Xu", zh: "制作：毳手 clumsy hands | 美术指导与流明摄影艺术：Onon | 创意指导与后期制作：yujie" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/flowerontherockpod.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP1.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP2.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP4.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP5.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP9.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP3.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP6.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP7.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP8.png`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/flowerontherockS8SP10.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/flowerontherockbts.jpg`
      }
    ]
  },
  {
    id: "03",
    title: { en: "Short Sentence CNY 2023", zh: "短句 2023 兔年动画" },
    client: {
      name: { en: "Short Sentence", zh: "短句" },
      url: "https://shortsentence.com"
    },
    cardSub: { en: "Campaign, Direction, Art Direction, Creative Direction, 2D animation, Illustration", zh: "企划，导演，美术指导，创意指导，二维动画，插画" },
    year: "2022",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/shortsentencegif2.gif`,
    description: {
      en: "For Short Sentence 2023 CNY collection: A sweet story about the secret of Mr.Bunny",
      zh: "为短句2023兔年系列制作的逐帧二维动画：讲述关于兔子先生的小秘密的温暖故事。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Creative Direction: Onon Li, Yujie Xu | Art Direction: Yujie Xu | Animation: clumsy hands", zh: "制作：毳手 clumsy hands | 创意指导：Onon | 美术指导：yujie | 动画：毳手 clumsy hands | 音乐与音效：maybebaileys" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "954597526",
        poster: `${ROOT}assets/shortsentencerabbit2.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shortsentencegif1.gif`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/shortsentencepic1.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/shortsentencepic0.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/shortsentenceselct1 (1).jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/shortsentenceselct1 (2).jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shortsentencerabbit1.jpg`
      },
       {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/shortsentencerebts.gif`
      },
      {
        layout: "pair",
        videoType: "vimeo",
        videoId: "1253623782",
        aspectRatio: "3 / 5",
        autoplay: true,
        loop: true,
        background: true
      },
        {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/ssrabbitpacket1.png`
      },      
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/ssrabbitpacket2.png`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shortsentencerabbitbts.jpg`
      }
    ]
  },
  {
    id: "04",
    title: { en: "Enlightenment Films Identity", zh: "初晓照夜白影业品牌视频" },
    client: {
      name: { en: "Enlightenment Films", zh: "初晓照夜白影业" },
    },
    cardSub: { en: "Direction, Art Direction, Creative Direction, Brand Identity, 2D animation", zh: "导演，美术指导，创意指导，品牌动画，二维动画" },
    year: "2024",
    ratioClass: "ratio-4-3",
    thumb: `${ROOT}assets/EF-logo.gif`,
    description: {
      en: "A brand animation created for Enlightenment Films Pictures. We produced this handcrafted film using the technique of 'lumen printing' (light-based photography). The interplay of light and shadow shapes the entire visual landscape—much like a solitary, glowing screen in a darkened cinema, transporting us into another time and space.",
      zh: "为初晓照夜白影业制作的品牌视频。为初晓照夜白影业制作的品牌视频。我们使用流明摄影（无相机摄影）的技术制作了这部手工影像。光与影的交汇形成了全部的画面，如同黑暗的影院里唯一发着光的荧幕，带我们走进另一个时空。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Lumen Printing Artist: Onon Li | Animation: clumsy hands | Music & SFX: Enlightenment Films, Sijia Luo", zh: "制作：毳手 clumsy hands | 流明摄影艺术：onon | 动画：毳手 clumsy hands | 音乐与音效：初晓照夜白影业团队，罗丝佳" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1256185205",
        poster: `${ROOT}assets/EF03.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/EF01.gif`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/EF02.gif`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/EF-process.jpg`
      }
    ]
  },
  {
    id: "05",
    title: { en: "OSUGA Hangzhou Lab", zh: "大人糖杭州Lab品牌视频" },
    client: {
      name: { en: "OSUGA", zh: "大人糖" },
    },
    cardSub: { en: "Direction, Art Direction, Product Animation, 2D animation", zh: "导演，美术指导，创意指导，产品动画，二维动画" },
    year: "2025",
    ratioClass: "ratio-4-3",
    thumb: `${ROOT}assets/osuga06.gif`,
    description: {
      en: "For the opening of the Hangzhou Lab store of a feminine care brand, OSUGA: we created an animation for the exterior display. We wove a journey of exploration—from the inside out—into a composition of blurred lines and color blocks; the world snaps into focus the very moment it is touched.",
      zh: "为女性用品品牌杭州Lab店开幕制作的外屏动画，我们将由内向外的探索之旅，揉进模糊的线条与色块之间，世界在触碰的那一瞬间变得清晰。"
    },
    credits: [
      {
        name: { en: "Production & Creative Direction: clumsy hands | Art Direction: Yujie Xu | Animation: clumsy hands | Music & SFX: maybebaileys", zh: "制作与创意：毳手 clumsy hands | 美术指导：yujie | 动画：毳手 clumsy hands | 音乐与音效：maybebaileys" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1238826504",
        poster: `${ROOT}assets/osuga03.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/osuga01.gif`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/osuga02.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/osuga04.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/osugabts.gif`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/osuga05.jpg`
      }
    ]
  },
  {
    id: "06",
    title: { en: "Tencent Tech for Good", zh: "腾讯技术公益品牌视频" },
    client: {
      name: { en: "Tencent", zh: "腾讯" },
      url: "https://techforgood.qq.com/"
    },
    cardSub: { en: "Brand Identity, Art Direction, Motion Graphics", zh: "品牌形象，美术指导，MG动画" },
    year: "2024",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/tencenttfg01.gif`,
    description: {
      en: "A brand animation for Tencent Tech for Good, using playful collage animation to break the conventional framework of 'technical' explainers. The visual symbolism conveys the platform's positioning, exploration areas, and target audience in a more intuitive and relaxed manner.",
      zh: "为腾讯技术公益创作的品牌动画，全片使用了趣味拼贴动画的方式来打破常规‘技术’类阐释动画的框架，图形符号化的视觉也更直观和轻松的向观众传达腾讯技术公益的平台定位、探索领域和服务对象是什么。"
    },
    credits: [
      {
        name: { en: "Production: ZAN! | Direction: Zijun Chen(ZAN!) | Copywriter: Gou Ge(ZAN!) | Art Direction: Yujie Xu, Caibei Cai(clumsy hands) | Animation: clumsy hands | Editing & SFX: Zicong(ZAN!) | Sound Mix: Bowei Huang(ZAN!)", zh: "制作：赞制作 | 导演：陈子君(赞制作) | 文案策划：狗哥(赞制作) | 美术指导：yujie、caibei(毳手 clumsy hands) | 动画：毳手 clumsy hands | 剪辑与音效：梓聪(赞制作) | 混音：黄柏玮（赞制作）" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1238816235",
        poster: `${ROOT}assets/tencenttfg02.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencenttfg03.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencenttfg04.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencenttfg05.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencenttfg06.jpg`
      }
    ]
  },
  {
    id: "07",
    title: { en: "Tencent Tech for Good - Wildlife Friends Program", zh: "腾讯技术公益‘野朋友计划’" },
    client: {
      name: { en: "Tencent", zh: "腾讯" },
      url: "https://techforgood.qq.com/"
    },
    cardSub: { en: "Brand Identity, Direction, Art Direction, Motion Graphics", zh: "品牌形象，导演，美术指导，MG动画" },
    year: "2025",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/tencentwlf01.gif`,
    description: {
      en: "Animated explainer video for Tencent Tech for Good's 'Wildlife Friends Program', uses accessible motion graphics to visualize complex field monitoring data, making the scientific methods behind wildlife conservation easier for the public to understand.",
      zh: "为腾讯技术公益扶持项目‘野朋友计划’制作的宣传片，用简单易懂的图形运动可视化枯燥的数据检测，让公众更容易理解野生动物保护的科学方法。"
    },
    credits: [
      {
        name: { en: "Production: ZAN! | Direction: clumsy hands | Copywriter: Gou Ge(ZAN!) | Art Direction: Yujie Xu, Onon Li(clumsy hands) | Animation: Yujie Xu, Onon Li, TT Tang(clumsy hands) | Editing & SFX: Zicong(ZAN!)", zh: "制作：赞制作 | 导演：毳手 clumsy hands | 文案策划：狗哥(赞制作) | 美术指导：yujie、onon(毳手 clumsy hands) | 动画：yujie、onon、TT(毳手 clumsy hands) | 剪辑与音效：梓聪(赞制作)" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1238819313",
        poster: `${ROOT}assets/tencentwlf02.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentwlf03.gif`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentwlf04.gif`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentwlf05.jpg`
      }
    ]
  },
  {
    id: "08",
    title: { en: "Tencent Tech for Good Pitch Plan", zh: "腾讯技术公益创投计划品牌视频" },
    client: {
      name: { en: "Tencent", zh: "腾讯" },
      url: "https://techforgood.qq.com/"
    },
    cardSub: { en: "Brand Identity, Art Direction, Motion Graphics", zh: "品牌形象，美术指导，MG动画" },
    year: "2024",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/tencentpitchthumb.gif`,
    description: {
      en: "A brand animation for Tencent Tech for Good's Pitch Plan, in art direction, we sought to combine digital noises with a collage visual movement, while incorporating hand-drawn elements to add a touch of playfulness to the individual project’s functional components.",
      zh: "为腾讯技术公益创投计划创作的品牌动画，我们尝试在美术设计中将数码颗粒效果与拼贴效果进行结合，同时加入手绘元素为项目功能性部分增添趣味。"
    },
    credits: [
      {
        name: { en: "Production: ZAN! | Direction: Zijun Chen(ZAN!) | Art Direction: Yujie Xu, Onon Li(clumsy hands) | Animation: TT Tang, Yujie Xu, Onon Li(clumsy hands) | Editing & SFX: Zicong(ZAN!) | Sound Mix: Bowei Huang(ZAN!)", zh: "制作：赞制作 | 导演：陈子君(赞制作) | 美术指导：yujie、onon(毳手 clumsy hands) | 动画：毳手 clumsy hands | 剪辑与音效：梓聪(赞制作) | 混音：黄柏玮（赞制作）" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1238818380",
        poster: `${ROOT}assets/tencentpitchplan0.jpg`  
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentpitchplan1.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentpitchplan2.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/tencentpitchplan3.jpg`
      }
    ]
  },
  {
    id: "09",
    title: { en: "Short Sentence SS25", zh: "短句 2025春夏系列" },
    client: {
      name: { en: "Short Sentence", zh: "短句" },
      url: "https://shortsentence.com"
    },
    cardSub: { en: "Campaign, Art Direction, Creative Direction, 2D animation", zh: "美术指导，创意指导，二维动画" },
    year: "2025",
    ratioClass: "ratio-9-16",
    thumb: `${ROOT}assets/shortsentencess25thumb.gif`,
    description: {
      en: "Three vertical animations for Short Sentence's SS25 collection. Inspired by the series theme 'Playful', we aimed to create a warm and fun knitted world, showcasing the brand's unique temperament and creative philosophy.",
      zh: "为品牌短句2025春夏系列制作的三条竖屏动画。以系列主题Playful为创意灵感，我们希望可以打造一个温馨而有趣的针织世界，呈现出品牌的独特气质与创意理念。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Creative Direction: Onon Li, Yujie Xu, Caibei Cai | Animation:Onon Li, Yujie Xu, Caibei Cai, Jie Shen | Music & SFX: maybebaileys", zh: "制作：毳手 clumsy hands | 创意指导：onon, yujie, caibei | 动画：onon, yujie, caibei, jie shen | 音乐与音效：maybebaileys" },
      }
    ],
    media: [
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238810595"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238810825"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238810904"
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shortsentencess25storyboard.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shortsentencess25.gif`
      }
    ]
  },
  {
    id: "10",
    title: { en: "GIADA Christmas 2024", zh: "GIADA 2024 圣诞动态插画" },
    client: {
      name: { en: "GIADA", zh: "GIADA" },
      url: "https://www.giada.com/"
    },
    cardSub: { en: "Illustration, 2D animation", zh: "插画，二维动画" },
    year: "2024",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/giadachritmasthumb.gif`,
    description: {
      en: "Animated illustrations for GIADA's Christmas collection.",
      zh: "为GIADA秋冬系列创作的圣诞动态插画"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Illustration: Yujie Xu, Onon Li | Animation: clumsy hands", zh: "制作：毳手 clumsy hands | 插画：yujie, Onon | 动画：毳手 clumsy hands" },
      }
    ],
    media: [
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806107"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806601"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806606"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806603"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806602"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806644"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806694"
      },
      {
        layout: "rolling",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238806695"
      }
    ]
  },
  {
    id: "11",
    title: { en: "GIADA Mother's Day 2025", zh: "GIADA 2025 母亲节动态插画" },
    client: {
      name: { en: "GIADA", zh: "GIADA" },
      url: "https://www.giada.com/"
    },
    cardSub: { en: "Illustration, 2D animation", zh: "插画，二维动画" },
    year: "2025",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/giadamotherthumb.gif`,
    description: {
      en: "Animated illustrations for GIADA's Mother's Day Campaign.",
      zh: "为GIADA母亲节特辑创作的动态插画"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Illustration: Yujie Xu, Onon Li | Animation: clumsy hands", zh: "制作：毳手 clumsy hands | 插画：yujie, Onon | 动画：毳手 clumsy hands" },
      }
    ],
    media: [
     {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadamother001.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/giadamother002.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadamother1.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/giadamother2.jpg`
      },
     {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        autoplay: true,
        loop: true,
        background: true,
        videoId: "1238808820"
      }
    ]
  },
  {
    id: "12",
    title: { en: "SHANGXIA 2024 CNY", zh: "上下 2024 龙年动画" },
    client: {
      name: { en: "SHANGXIA", zh: "上下" },
      url: "https://www.shangxia.com/"
    },
    cardSub: { en: "Campaign, 2D animation", zh: "企划，创意指导，二维动画" },
    year: "2024",
    ratioClass: "ratio-16-9",
    thumb: `${ROOT}assets/shangxiathumb.gif`,
    description: {
      en: "Animation for SHANGXIA's 2024 CNY collection, following the Peach Blossom Dragon createdby artist Zinan Lam, traveling back and forth between the reality and dreamscape filled with the aroma of tea, receiving gifts from the New Year.",
      zh: "为品牌上下创作的龙年新春动画，跟随艺术家林子楠笔下的桃花龙，一同在茶香四溢的现实与梦境中来回穿梭，收获来自新年的礼物。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Creative Direction: Onon Li, Yujie Xu | Illustration: Zinan Lam | Animation: clumsy hands | Music & SFX: maybebaileys", zh: "制作：毳手 clumsy hands | 创意指导：Onon, yujie | 插画：林子楠 | 动画：毳手 clumsy hands | 音乐与音效：maybebaileys" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "vimeo",
        videoId: "1238803044",
        poster: `${ROOT}assets/shangxia_01.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shangxia_00.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shangxia_03.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shangxia_02.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/shangxia_04.png`
      }
    ]
  },
  {
    id: "13",
    title: { en: "Black Dog Pub Identity", zh: "黑狗酒馆品牌视频" },
    client: {
      name: { en: "Black Dog Pub", zh: "黑狗酒馆" },
      url: "https://www.blackdogpub.us/"
    },
    cardSub: { en: "2D animation", zh: "二维动画" },
    year: "2023",
    ratioClass: "ratio-9-16",
    thumb: `${ROOT}assets/blackdog1.gif`,
    description: {
      en: "We created a brand animation for the Black Dog Pub—a local tavern in Fort Wayne, Indiana, with a 20-year history. The animation weaves together the pub’s distinctive, traditional Scottish-style decor, its signature ‘Black dog’ mascot, and its featured food and drink offerings, all coming together to capture the wonderful atmosphere found within the establishment.",
      zh: "为美国印第安纳州韦恩堡的拥有20年历史的本地酒馆Black Dog Pub制作的品牌动画，我们将品牌独特的传统苏格兰风格装潢、品牌IP黑狗以及主打餐饮搭配在一起，组合成了品牌动画，来呈现店内的美妙氛围。"
    },
    credits: [
      {
        name: { en: "Production: clumsy hands | Music: Charlie Bloom", zh: "制作：毳手 clumsy hands | 音乐：Charlie Bloom" },
      }
    ],
    media: [
      {
        layout: "single",
        kind: "video",
        videoType: "youtube",
        videoId: "2gdLd-_vEmk",
        poster: `${ROOT}assets/blackdog1.gif`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/blackdog2.jpg`
      },
      {
        layout: "pair",
        kind: "image",
        src: `${ROOT}assets/blackdog3.jpg`
      },
      {
        layout: "single",
        kind: "image",
        src: `${ROOT}assets/blackdog4.jpg`
      }
    ]
  }
];


/* ==========================================================================
   PART 3: STARTUP
   ========================================================================== */
function fitCoverIframe() {
  const wrapper = document.querySelector(".trailer-stage .trailer-media--iframe");
  if (!wrapper) return;

  const iframe = wrapper.querySelector("iframe");
  if (!iframe) return;

  const stageWidth = wrapper.clientWidth;
  const stageHeight = wrapper.clientHeight;
  if (!stageWidth || !stageHeight) return;

  const videoRatio = Number(wrapper.dataset.videoRatio) || 16 / 9;
  const stageRatio = stageWidth / stageHeight;

  let targetWidth;
  let targetHeight;

  if (stageRatio > videoRatio) {
    targetWidth = stageWidth;
    targetHeight = stageWidth / videoRatio;
  } else {
    targetHeight = stageHeight;
    targetWidth = stageHeight * videoRatio;
  }

  iframe.style.width = `${Math.ceil(targetWidth)}px`;
  iframe.style.height = `${Math.ceil(targetHeight)}px`;
}

function initTrailerCover() {
  const wrapper = document.querySelector(".trailer-stage .trailer-media--iframe");
  const iframe = wrapper ? wrapper.querySelector("iframe") : null;
  if (!wrapper || !iframe) return;

  fitCoverIframe();
  window.addEventListener("resize", fitCoverIframe, { passive: true });
  window.addEventListener("orientationchange", fitCoverIframe, { passive: true });

  if (window.Vimeo && typeof window.Vimeo.Player === "function") {
    const player = new window.Vimeo.Player(iframe);
    Promise.all([player.getVideoWidth(), player.getVideoHeight()])
      .then(([w, h]) => {
        if (w > 0 && h > 0) {
          wrapper.dataset.videoRatio = String(w / h);
          fitCoverIframe();
        }
      })
      .catch(() => {
        // Keep fallback ratio if Vimeo metadata isn't exposed
      });
  }
}

function initGreenCursor() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  const tailColors = ["#32d390", "#52eb5a", "#9eee96", "#dbffd7"];
  const tail = Array.from({ length: 4 }, (_, index) => {
    const tailDot = document.createElement("span");
    tailDot.className = "cursor-tail-dot";
    tailDot.setAttribute("aria-hidden", "true");
    const size = 18 - index;
    tailDot.style.position = "fixed";
    tailDot.style.top = "0";
    tailDot.style.left = "0";
    tailDot.style.zIndex = "999";
    tailDot.style.width = `${size}px`;
    tailDot.style.height = `${size}px`;
    tailDot.style.borderRadius = "50%";
    tailDot.style.backgroundColor = tailColors[index % tailColors.length];
    tailDot.style.opacity = "0";
    tailDot.style.pointerEvents = "none";
    tailDot.style.transition = "opacity 180ms ease-out";
    tailDot.style.willChange = "transform, opacity";
    document.body.appendChild(tailDot);
    return { element: tailDot, x: 0, y: 0, size, opacity: 1 - index * 0.06 };
  });

  const interactiveSelector =
    'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [role="button"]';
  const homeEnterSelector =
    document.body.dataset.page === "home" ? ".home-enter-link" : null;
  const radius = 7;
  const tailSpacing = 8;
  let pointerX = 0;
  let pointerY = 0;
  let hasPointer = false;
  let animationFrame = null;
  let hideTailTimeout = null;

  function hideTail() {
    hideTailTimeout = null;
    tail.forEach((point) => {
      point.element.style.opacity = "0";
    });
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  }

  function animateTail() {
    let isMoving = false;
    let previousX = pointerX;
    let previousY = pointerY;

    tail.forEach((point) => {
      const dx = previousX - point.x;
      const dy = previousY - point.y;
      const distance = Math.hypot(dx, dy);

      if (distance > 0.1) {
        const targetX = previousX - (dx / distance) * tailSpacing;
        const targetY = previousY - (dy / distance) * tailSpacing;
        point.x += (targetX - point.x) * 0.3;
        point.y += (targetY - point.y) * 0.3;
        point.element.style.transform =
          `translate3d(${point.x - point.size / 2}px, ${point.y - point.size / 2}px, 0)`;
        if (Math.abs(targetX - point.x) > 0.1
          || Math.abs(targetY - point.y) > 0.1) {
          isMoving = true;
        }
      }

      previousX = point.x;
      previousY = point.y;
    });

    if (isMoving) {
      animationFrame = window.requestAnimationFrame(animateTail);
    } else {
      animationFrame = null;
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;

    const hasMoved = !hasPointer
      || pointerX !== event.clientX
      || pointerY !== event.clientY;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!hasPointer) {
      tail.forEach((point) => {
        point.x = pointerX;
        point.y = pointerY;
        point.element.style.transform =
          `translate3d(${point.x - point.size / 2}px, ${point.y - point.size / 2}px, 0)`;
      });
      hasPointer = true;
    }

    const target = event.target instanceof Element
      ? event.target.closest(interactiveSelector)
      : null;
    const isHomeEnter = homeEnterSelector && event.target instanceof Element
      && event.target.closest(homeEnterSelector);
    dot.classList.toggle("is-clickable", Boolean(target));
    dot.classList.toggle("is-home-enter", Boolean(isHomeEnter));
    const x = Math.max(radius, Math.min(event.clientX, window.innerWidth - radius));
    const y = Math.max(radius, Math.min(event.clientY, window.innerHeight - radius));
    dot.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0)`;
    if (hasMoved) {
      if (hideTailTimeout !== null) {
        window.clearTimeout(hideTailTimeout);
      }
      tail.forEach((point) => {
        point.element.style.opacity = String(point.opacity);
      });
      hideTailTimeout = window.setTimeout(hideTail, 120);

      if (animationFrame === null) {
        animationFrame = window.requestAnimationFrame(animateTail);
      }
    }
  }, { passive: true });

  document.documentElement.addEventListener("mouseleave", () => {
    dot.style.opacity = "0";
    if (hideTailTimeout !== null) {
      window.clearTimeout(hideTailTimeout);
      hideTailTimeout = null;
    }
    hideTail();
  });

  document.documentElement.addEventListener("mouseenter", () => {
    dot.style.opacity = "1";
  });
}

initGreenCursor();

initTrailerCover();

const aboutMediaRoll = document.querySelector(".about-marquee");
if (aboutMediaRoll) {
  startRollingMedia(aboutMediaRoll, true);
}
initLocationClock();
applyLanguage();