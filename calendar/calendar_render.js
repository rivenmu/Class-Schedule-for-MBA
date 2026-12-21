(function () {
  const cfg = window.CALENDAR_CONFIG;
  const stage = document.getElementById("stage");
  const quickNav = document.getElementById("quick-nav");
  let edition = (typeof location !== "undefined" && new URLSearchParams(location.search).get("edition") === "B") ? "B" : "A";

  function makeBindingGuide() {
    let holesHtml = "";
    for (let i = 0; i < 26; i++) holesHtml += `<span class="binding-hole"></span>`;
    return `
      <div class="binding-guide" aria-hidden="true">
        <div class="binding-holes">${holesHtml}</div>
        <div class="binding-guide-line"></div>
        <span class="binding-guide-tag">12mm（1.2cm）线圈装订安全区</span>
      </div>
    `;
  }

  function wrapSheet(id, labelTitle, labelMeta, pageHtml) {
    return `
      <section class="sheet-block" id="${id}">
        <div class="sheet-label">
          <strong>${labelTitle}</strong>
        </div>
        <div class="desk-rig">
          <div class="cal-page-wrap">${pageHtml}</div>
          <div class="baseboard-tray" aria-hidden="true">
            <div class="tray-sticky-blue"></div>
            <div class="tray-memo-white"></div>
          </div>
        </div>
      </section>
    `;
  }

  // 1. 第 01 页：封面（A 版：官方白标 + 纪念台历胶囊 + 联合会出品；B 版：顶部纯文字 + 联合会出品）
  function renderCover() {
    const isA = edition === "A";
    const topHeaderHtml = isA
      ? `<img class="cover-override-logo" src="${cfg.meta.coverLogoOverride}" alt="中国科学院大学经济与管理学院" />`
      : `
        <span class="cover-top-title">${cfg.cover.topTitle}</span>
        <div class="cover-top-sub-row">
          <span class="cover-top-rule"></span>
          <span class="cover-top-sub">${cfg.cover.topSubtitle}</span>
          <span class="cover-top-rule"></span>
        </div>
      `;

    const pillHtml = isA
      ? `
        <div class="cover-edition-pill">
          <span class="cover-edition-dot"></span>
          <span class="cover-caption-cn">${cfg.cover.captionCn}</span>
          <span class="cover-edition-dot"></span>
        </div>
      `
      : "";

    const skylineHtml = (cfg.cover.skylineParts && cfg.cover.skylineParts.length)
      ? cfg.cover.skylineParts.map((src, i) => `<img class="skyline-piece" src="${src}" alt="国科大地标剪影 ${i + 1}" />`).join("")
      : `<img class="skyline-piece" src="${cfg.cover.skylineImage}" alt="国科大真实校园建筑剪影" />`;

    const page = `
      <article class="cal-page page-cover ${isA ? "is-edition-a" : ""}">
        <img class="cover-bg" src="${cfg.cover.bgImage}" alt="2027 毛笔艺术字渐变封面" />
        <div class="cover-dawn-blend"></div>
        <div class="cover-vignette-top"></div>
        <div class="cover-horizon-bar"></div>
        <div class="cal-trim">
          <div class="cover-logo-bar">${topHeaderHtml}</div>
          ${pillHtml}
          <div class="cover-producer-line">
            <span class="cover-producer-dash"></span>
            <span class="cover-producer-text">${cfg.cover.producerLine}</span>
            <span class="cover-producer-dash"></span>
          </div>
          <div class="cover-skyline-wrap">${skylineHtml}</div>
          ${makeBindingGuide()}
        </div>
      </article>
    `;
    return wrapSheet("page-01", "第 01 页 · 封面", "", page);
  }

  // 2. 第 02 页：首页背面（2027 全年总览 + 左下角图例 + 右下角监制与唯一署名）
  function renderAnnualOverview() {
    const hol = cfg.annualHolidays2027 || { rest: [], work: [], summary: "" };
    const restSet = new Set(hol.rest);
    const workSet = new Set(hol.work);
    const monthNames = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
    const wkShort = ["日", "一", "二", "三", "四", "五", "六"];

    let gridHtml = "";
    for (let m = 0; m < 12; m++) {
      const firstDay = new Date(cfg.meta.year, m, 1).getDay();
      const daysInMonth = new Date(cfg.meta.year, m + 1, 0).getDate();
      const wkHtml = wkShort.map((lbl, i) => `<span class="${i === 0 || i === 6 ? "wknd" : ""}">${lbl}</span>`).join("");

      let dHtml = "";
      for (let i = 0; i < firstDay; i++) dHtml += `<span class="mini-day empty"></span>`;
      for (let d = 1; d <= daysInMonth; d++) {
        const col = (firstDay + d - 1) % 7;
        const key = `${m + 1}-${d}`;
        const cls = ["mini-day"];
        if (col === 0 || col === 6) cls.push("wknd");
        if (restSet.has(key)) cls.push("rest");
        if (workSet.has(key)) cls.push("work");
        dHtml += `<span class="${cls.join(" ")}">${d}</span>`;
      }
      for (let i = firstDay + daysInMonth; i < 42; i++) dHtml += `<span class="mini-day empty"></span>`;

      gridHtml += `
        <div class="mini-month">
          <div class="mini-m-head">
            <span class="mini-m-num">${String(m + 1).padStart(2, "0")}</span>
            <span class="mini-m-name">${monthNames[m]}</span>
          </div>
          <div class="mini-wk">${wkHtml}</div>
          <div class="mini-days">${dHtml}</div>
        </div>
      `;
    }

    const page = `
      <article class="cal-page page-annual">
        <div class="cal-trim">
          <header class="annual-head">
          <div class="annual-title-group">
            <span class="annual-year">${cfg.meta.year}</span>
            <span class="annual-sep"></span>
            <span class="annual-cn">${cfg.meta.lunarYear} · 全年总览</span>
            <span class="annual-en">ANNUAL OVERVIEW</span>
          </div>
          <div class="annual-brand-right">${
            edition === "A"
              ? `
                <img class="annual-sem-logo" src="${cfg.meta.frontLogoOverride}" alt="国科大经济与管理学院" />
                <span class="brand-divider"></span>
                <img class="annual-grade-art" src="${cfg.meta.gradeArtBrush}" alt="2026级MBA" />
              `
              : `
                <div class="grade-lockup">
                  <img class="grade-emblem" src="${cfg.meta.class2026Emblem}" alt="CLASS OF 2026 · MBA" />
                  <img class="annual-grade-art" src="${cfg.meta.gradeArtBrush}" alt="2026级MBA" />
                </div>
                <span class="brand-divider"></span>
                <div class="union-lockup">
                  <img class="union-emblem" src="${cfg.meta.ucasEmblemBlue}" alt="23RD MBA UNION · UCAS" />
                  <img class="union-title-art" src="${cfg.meta.unionTitleArt}" alt="${cfg.meta.unionTitle}" />
                </div>
              `
          }</div>
        </header>

        <section class="annual-grid" aria-label="2027 全年日历总览">${gridHtml}</section>

        <footer class="annual-footer">
          <div class="annual-footer-left">
            <span class="legend-dot"><i class="legend-chip rest"></i>休 放假</span>
            <span class="legend-dot"><i class="legend-chip work"></i>班 调休</span>
          </div>
          <div class="annual-footer-right">
            <div class="annual-producer">
              <span class="producer-bar"></span>
              <span>${cfg.meta.producerCredit}</span>
            </div>
            <span class="annual-credit-sep"></span>
            <img class="annual-watermark" src="${cfg.meta.designerWatermark}" alt="${cfg.meta.designerCredit}" />
          </div>
        </footer>

          ${makeBindingGuide()}
        </div>
      </article>
    `;
    return wrapSheet("page-02", "第 02 页 · 首页背面（2027 全年总览）", "全年总览 · 宣传部监制 + Design By Riven 穆琪 · 227 × 120 mm", page);
  }

  // 构建无裁脸照片舞台
  function renderPhotoStage(m) {
    const layout = m.layout || "single";

    if (layout === "dual-mixed" && m.photos && m.photos.length >= 2) {
      const [p1, p2] = m.photos;
      return `
        <div class="photo-stage stage-dual-mixed">
          <div class="dm-card dm-card-wide">
            <div class="dm-img-box"><img src="${p1.src}" alt="${p1.label}" style="object-position: ${p1.pos || "center center"};" /></div>
            <span class="stage-caption-pill">${p1.label}</span>
          </div>
          <div class="dm-card dm-card-tall">
            <div class="dm-img-box"><img src="${p2.src}" alt="${p2.label}" style="object-position: ${p2.pos || "center center"};" /></div>
            <span class="stage-caption-pill">${p2.label}</span>
          </div>
        </div>
      `;
    }

    if (layout === "dual-portrait-23" && m.photos && m.photos.length >= 2) {
      const [p1, p2] = m.photos;
      return `
        <div class="photo-stage stage-dual-portrait-23">
          <div class="dm-card dp23-card">
            <div class="dm-img-box"><img src="${p1.src}" alt="${p1.label}" style="object-position: ${p1.pos || "center center"};" /></div>
            <span class="stage-caption-pill">${p1.label}</span>
          </div>
          <div class="dm-card dp23-card">
            <div class="dm-img-box"><img src="${p2.src}" alt="${p2.label}" style="object-position: ${p2.pos || "center center"};" /></div>
            <span class="stage-caption-pill">${p2.label}</span>
          </div>
        </div>
      `;
    }

    if (layout === "dual-stagger" && m.photos && m.photos.length >= 2) {
      const [p1, p2] = m.photos;
      return `
        <div class="photo-stage stage-dual-stagger">
          <div class="ds-deco-ring"></div>
          <div class="ds-card ds-card-a"><img src="${p1.src}" alt="${p1.label}" style="object-position: ${p1.pos || "center center"};" /></div>
          <span class="stage-caption-pill ds-label ds-label-a">${p1.label}</span>
          <div class="ds-card ds-card-b"><img src="${p2.src}" alt="${p2.label}" style="object-position: ${p2.pos || "center center"};" /></div>
          <span class="stage-caption-pill ds-label ds-label-b">${p2.label}</span>
        </div>
      `;
    }

    if (layout === "quad-strip" && m.photos && m.photos.length >= 4) {
      const cells = m.photos.slice(0, 4).map((p) =>
        `<div class="qs-cell"><img src="${p.src}" alt="${p.label}" style="object-position: ${p.pos || "center center"};" /></div>`
      ).join("");
      return `<div class="photo-stage stage-quad-strip">${cells}</div>`;
    }

    if (layout === "multi-dance" && m.photos && m.photos.length >= 1) {
      const hero = m.photos[0];
      const slots = m.photos.slice(1, 3);
      const sideHtml = slots.map((s) =>
        s.src
          ? `<div class="md-slot has-photo"><img src="${s.src}" alt="${s.label}" style="object-position: ${s.pos || "center center"};" /></div>`
          : `<div class="md-slot is-empty">
              <span class="md-slot-icon">+</span>
              <span class="md-slot-label">${s.label}</span>
              <span class="md-slot-hint">在 calendar-data.js 填入照片路径即可</span>
            </div>`
      ).join("");
      return `
        <div class="photo-stage stage-multi-dance">
          <div class="md-hero"><img src="${hero.src}" alt="${hero.label}" style="object-position: ${hero.pos || "center center"};" /></div>
          <div class="md-side">${sideHtml}</div>
        </div>
      `;
    }

    if (layout === "single-contain") {
      return `
        <div class="photo-stage stage-single-contain">
          <img src="${m.photo}" alt="${m.className} 合照" style="object-position: ${m.photoPos || "center center"};" />
        </div>
      `;
    }

    return `
      <div class="photo-stage stage-single">
        <img src="${m.photo}" alt="${m.className} 合照" style="object-position: ${m.photoPos || "center center"};" />
      </div>
    `;
  }

  // 3. 月份正面页
  function renderMonthFront(m, pageNo) {
    const wkLabels = ["日", "一", "二", "三", "四", "五", "六"];
    const wkHtml = wkLabels.map((lbl, i) => `<span class="${i === 0 || i === 6 ? "wknd" : ""}">${lbl}</span>`).join("");
    const totalDays = m.firstDayOffset + m.days.length;
    const rowCount = Math.ceil(totalDays / 7);
    const totalSlots = rowCount * 7;

    let cellsHtml = "";
    for (let i = 0; i < m.firstDayOffset; i++) cellsHtml += `<div class="date-cell empty"></div>`;
    m.days.forEach((item, idx) => {
      const col = (m.firstDayOffset + idx) % 7;
      const classes = ["date-cell"];
      if (col === 0 || col === 6) classes.push("is-wknd");
      if (item.holiday === "休") classes.push("is-holiday");
      if (item.holiday === "班") classes.push("is-work");
      if (item.isTerm) classes.push("is-term");
      if (item.isFestival) classes.push("is-festival");
      if (item.isMonthStart) classes.push("is-month-start");
      const badgeHtml =
        item.holiday === "休" ? `<span class="badge-tag rest">休</span>`
        : item.holiday === "班" ? `<span class="badge-tag work">班</span>` : "";
      cellsHtml += `<div class="${classes.join(" ")}">${badgeHtml}<span class="date-num">${item.d}</span><span class="date-sub">${item.lunar}</span></div>`;
    });
    for (let i = totalDays; i < totalSlots; i++) cellsHtml += `<div class="date-cell empty"></div>`;

    const frontLogoHtml = edition === "A"
      ? `
        <img class="front-override-logo" src="${cfg.meta.frontLogoOverride}" alt="国科大经济与管理学院" />
        <span class="brand-divider"></span>
        <img class="front-grade-art-a" src="${cfg.meta.gradeArtBrush}" alt="2026级MBA" />
      `
      : `
        <div class="grade-lockup">
          <img class="grade-emblem" src="${cfg.meta.class2026Emblem}" alt="CLASS OF 2026 · MBA" />
          <img class="front-grade-art" src="${cfg.meta.gradeArtBrush}" alt="2026级MBA" />
        </div>
        <span class="brand-divider"></span>
        <div class="union-lockup">
          <img class="union-emblem" src="${cfg.meta.ucasEmblemBlue}" alt="23RD MBA UNION · UCAS" />
          <img class="union-title-art" src="${cfg.meta.unionTitleArt}" alt="${cfg.meta.unionTitle}" />
        </div>
      `;

    const crestBadge = (edition === "A" && m.month >= 8) ? cfg.meta.casEmblemBlue : m.badge;

    const isLongName = m.className.length >= 10;
    const badgeStyle = m.badgeScale ? `style="transform: scale(${m.badgeScale});"` : "";
    const layoutTag = m.layout === "dual-mixed" ? "双图混排 · 零裁脸"
      : m.layout === "dual-portrait-23" ? "双竖图并排（2:3 + 2:3）· 零裁脸"
      : m.layout === "dual-stagger" ? "双横图错落 · 零裁脸"
      : m.layout === "quad-strip" ? "四图横铺满框 · 142.5 × 95 mm"
      : m.layout === "multi-dance" ? "竖图 + 预留双槽"
      : m.layout === "single-contain" ? "141 × 94 mm 精裁全员留边合影"
      : "141 × 94 mm 自然比例合影";

    const page = `
      <article class="cal-page page-front">
        <div class="cal-trim">
          <div class="front-corner-arc"></div>
        <div class="photo-halo"></div>
        ${renderPhotoStage(m)}
        <div class="photo-corner-accent"></div>

        <div class="front-bottom-bar">
          <div class="class-crest-pill">
            <div class="class-badge-ring"><img src="${crestBadge}" alt="${m.className} 徽章" ${badgeStyle} /></div>
            <div class="class-info">
              <span class="class-name ${isLongName ? "is-long" : ""}">${m.className}</span>
              <span class="class-meta">${m.classMeta}</span>
            </div>
          </div>
          <div class="photo-motto-inline ${isLongName ? "is-compact" : ""}">
            <span class="motto-line-left"></span>
            <span class="motto-text">${m.motto}</span>
          </div>
        </div>

        <section class="calendar-panel" aria-label="${cfg.meta.year}年${m.cnName}日历">
          <div class="right-brand-lockup">${frontLogoHtml}</div>

          <div class="month-head">
            <div class="month-head-left">
              <span class="month-hero-num">${m.numStr}</span>
              <div class="month-name-stack">
                <span class="month-cn">${m.cnName}</span>
                <span class="month-en">${m.enName}</span>
              </div>
            </div>
            <div class="month-year-right">
              <span class="month-year-line">${cfg.meta.year} · ${cfg.meta.lunarYear}</span>
              <span class="month-lunar-span">${m.lunarSpan}</span>
            </div>
          </div>

          <div class="weekdays-bar">${wkHtml}</div>
          <div class="dates-grid" style="grid-template-rows: repeat(${rowCount}, 1fr);">${cellsHtml}</div>

          <div class="cal-legend">
            <div class="legend-items">
              <span class="legend-dot"><i class="legend-chip rest"></i>休 放假</span>
              <span class="legend-dot"><i class="legend-chip work"></i>班 调休</span>
              <span class="legend-dot"><i class="legend-chip term"></i>节气</span>
            </div>
          </div>
        </section>

          ${makeBindingGuide()}
        </div>
      </article>
    `;
    return wrapSheet(
      `page-${String(pageNo).padStart(2, "0")}`,
      `第 ${String(pageNo).padStart(2, "0")} 页 · ${m.month}月正面（${m.className}）`,
      `${layoutTag} · 227 × 120 mm`,
      page
    );
  }

  // 4. 月份背面页（奇偶交替：奇数月左画右寄语，偶数月左寄语右画）
  function renderMonthBack(m, pageNo) {
    let linesHtml = "";
    const count = m.writingLines || 10;
    for (let i = 0; i < count; i++) linesHtml += `<div class="writing-line"></div>`;
    const isLongBrush = m.backMonthBrush.length >= 3;
    const isFlipped = m.month % 2 === 0;
    const flipTag = isFlipped ? "左寄语右画" : "左画右寄语";

    const page = `
      <article class="cal-page page-back ${isFlipped ? "is-flipped" : ""}">
        <div class="cal-trim">
          <aside class="back-art-panel">
          <div class="back-art-top">
            <div class="brush-month-group">
              <span class="brush-month-text ${isLongBrush ? "is-long" : ""}">${m.backMonthBrush}</span>
              <span class="brush-seal">${m.backSeal}</span>
            </div>
            <div class="back-landmark-tag">
              <span class="landmark-en">${m.enName}</span>
              <span class="landmark-cn">${m.backLandmark}</span>
            </div>
          </div>

          <div class="back-art-frame">
            <img src="${m.backArt}" alt="${m.backArtAlt || m.backLandmark}" />
            <div class="art-feather-top"></div>
            <div class="art-feather-bottom"></div>
          </div>

          <div class="back-art-quote">
            <div class="quote-rule"></div>
            <div class="quote-text">${m.backQuote}</div>
          </div>
        </aside>

        <section class="back-notes-panel">
          <div class="back-notes-head">
            <div class="notes-inline-left">
              <span class="notes-month-num">${m.numStr}</span>
              <span class="notes-sep"></span>
              <span class="notes-title-cn">${m.backSectionTitle}</span>
              <span class="notes-inline-dot"></span>
              <span class="notes-prompt-inline">${m.backPrompt}</span>
            </div>
            <span class="notes-year-badge">${cfg.meta.year} · ${cfg.meta.lunarYear}</span>
          </div>
          <div class="writing-area">${linesHtml}</div>
        </section>

        <img class="back-silhouette-echo" src="${cfg.meta.campusSilhouette}" alt="" aria-hidden="true" />
        <div class="back-colophon">${cfg.meta.editionShort}</div>

          ${makeBindingGuide()}
        </div>
      </article>
    `;
    return wrapSheet(
      `page-${String(pageNo).padStart(2, "0")}`,
      `第 ${String(pageNo).padStart(2, "0")} 页 · ${m.month}月背面（${m.backLandmark}）`,
      `${flipTag} · 官方 2026 水彩 + 毛笔「${m.backMonthBrush}」+ ${count}行多人寄语 · 227 × 120 mm`,
      page
    );
  }

  const btnBaseboard = document.getElementById("btn-baseboard");
  const btnGuides = document.getElementById("btn-guides");
  const btnPrint = document.getElementById("btn-print");
  const btnEdA = document.getElementById("btn-ed-a");
  const btnEdB = document.getElementById("btn-ed-b");

  function renderAll() {
    let html = renderCover() + renderAnnualOverview();
    let navHtml = `<a class="nav-pill" href="#page-01">封面</a><a class="nav-pill" href="#page-02">全年总览</a>`;
    let pageNo = 3;

    cfg.months.forEach((m) => {
      const frontNo = pageNo++;
      const backNo = pageNo++;
      html += renderMonthFront(m, frontNo) + renderMonthBack(m, backNo);
      navHtml += `<a class="nav-pill" href="#page-${String(frontNo).padStart(2, "0")}">${m.month}月</a>`;
    });

    stage.innerHTML = html;
    quickNav.innerHTML = navHtml;
    if (btnEdA) btnEdA.classList.toggle("active", edition === "A");
    if (btnEdB) btnEdB.classList.toggle("active", edition === "B");
  }

  renderAll();

  if (btnEdA) btnEdA.addEventListener("click", () => { if (edition !== "A") { edition = "A"; renderAll(); } });
  if (btnEdB) btnEdB.addEventListener("click", () => { if (edition !== "B") { edition = "B"; renderAll(); } });

  btnBaseboard.addEventListener("click", () => {
    document.body.classList.toggle("show-baseboard");
    btnBaseboard.classList.toggle("active");
  });
  btnGuides.addEventListener("click", () => {
    document.body.classList.toggle("show-guides");
    btnGuides.classList.toggle("active");
  });
  btnPrint.addEventListener("click", () => window.print());
})();
