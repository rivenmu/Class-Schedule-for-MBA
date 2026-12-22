(function () {
  const cfg = window.CALENDAR_CONFIG;
  const stage = document.getElementById("stage");
  const quickNav = document.getElementById("quick-nav");
  let edition = (typeof location !== "undefined" && new URLSearchParams(location.search).get("edition") === "B") ? "B" : "A";
  let coverStyle = (typeof location !== "undefined" && new URLSearchParams(location.search).get("cover") === "svg") ? "svg" : "classic";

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

  const coverSvgBg = `
    <svg class="cover-svg-bg" viewBox="0 0 227 120" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="skyMist" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#BEE0DF" />
          <stop offset="46%" stop-color="#DFEEEC" />
          <stop offset="100%" stop-color="#F6F3EA" />
        </linearGradient>
        <linearGradient id="sunGlow" x1="0.7" y1="0.1" x2="0.3" y2="0.9">
          <stop offset="0%" stop-color="#FFF9EC" stop-opacity="0.7" />
          <stop offset="100%" stop-color="#FFF9EC" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="hillTeal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7BC4C7" stop-opacity="0.46" />
          <stop offset="70%" stop-color="#9BD3D4" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#F6F3EA" stop-opacity="0.04" />
        </linearGradient>
        <linearGradient id="hillSlate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4A80A4" stop-opacity="0.42" />
          <stop offset="75%" stop-color="#2B587E" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#1E3F66" stop-opacity="0.12" />
        </linearGradient>
        <linearGradient id="hillAmber" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="#ECC27A" stop-opacity="0.34" />
          <stop offset="100%" stop-color="#F6F3EA" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="hillMistBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0" />
          <stop offset="60%" stop-color="#F4F8F8" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#F6F3EA" stop-opacity="0.68" />
        </linearGradient>
      </defs>
      <rect x="-3" y="-3" width="233" height="126" fill="url(#skyMist)" />
      <circle cx="176" cy="24" r="56" fill="url(#sunGlow)" />
      <path d="M128,24 Q148,18 172,22 T227,18 L227,32 Q190,34 156,28 Z" fill="#FFFFFF" opacity="0.32" />
      <g fill="none" stroke="#2B527E" stroke-width="0.44" stroke-linecap="round" opacity="0.48">
        <path d="M162,21 Q164,19 166,21 Q168,19 170,21" />
        <path d="M175,16 Q176.6,14.4 178.2,16 Q179.8,14.4 181.4,16" />
        <path d="M185,23 Q186.4,21.6 187.8,23 Q189.2,21.6 190.6,23" />
      </g>
      <path d="M-3,102 Q24,91 52,96 Q84,101 114,84 Q144,68 176,76 Q204,83 230,58 L230,123 L-3,123 Z" fill="#B2D8D7" opacity="0.38" />
      <path d="M-3,108 Q30,97 64,103 Q98,108 134,90 Q168,74 198,84 Q215,90 230,72 L230,123 L-3,123 Z" fill="url(#hillTeal)" />
      <path d="M126,112 Q158,84 186,88 Q210,92 230,78 L230,123 L126,123 Z" fill="url(#hillAmber)" />
      <path d="M-3,112 Q42,102 86,108 Q128,113 166,101 Q198,92 230,99 L230,123 L-3,123 Z" fill="url(#hillSlate)" />
      <rect x="-3" y="88" width="233" height="30" fill="url(#hillMistBand)" />
      <path d="M-3,115.2 Q64,114.2 128,115.0 Q186,113.8 230,114.6 L230,123 L-3,123 Z" fill="#142B52" opacity="0.92" />
      <g transform="translate(11, 83.5)">
        <rect x="0" y="9" width="7.2" height="23" fill="#C44B31" rx="0.3" />
        <rect x="1.1" y="10.2" width="5" height="4.8" fill="#F6F3EA" opacity="0.92" rx="0.4" />
        <circle cx="3.6" cy="12.6" r="1.7" fill="none" stroke="#142B52" stroke-width="0.45" />
        <path d="M3.6,12.6 L3.6,11.4 M3.6,12.6 L4.5,12.6" stroke="#142B52" stroke-width="0.4" stroke-linecap="round" />
        <rect x="2.4" y="17" width="2.4" height="12" fill="#142B52" opacity="0.45" rx="0.2" />
        <rect x="7.2" y="16" width="22" height="16" fill="#D25D41" />
        <rect x="7.2" y="14.8" width="22" height="1.4" fill="#142B52" opacity="0.85" />
        <g fill="#EBF4F6" opacity="0.85">
          <rect x="9.5" y="18.5" width="2.6" height="3.2" rx="0.2" /><rect x="13.8" y="18.5" width="2.6" height="3.2" rx="0.2" />
          <rect x="18.1" y="18.5" width="2.6" height="3.2" rx="0.2" /><rect x="22.4" y="18.5" width="2.6" height="3.2" rx="0.2" />
          <rect x="9.5" y="23.5" width="2.6" height="3.2" rx="0.2" /><rect x="13.8" y="23.5" width="2.6" height="3.2" rx="0.2" />
          <rect x="18.1" y="23.5" width="2.6" height="3.2" rx="0.2" /><rect x="22.4" y="23.5" width="2.6" height="3.2" rx="0.2" />
        </g>
      </g>
      <g transform="translate(62, 87.5)">
        <polygon points="15,0.8 29.5,7.2 0.5,7.2" fill="#E3AA52" stroke="#142B52" stroke-width="0.45" stroke-linejoin="round" />
        <rect x="0" y="7.0" width="30" height="1.3" fill="#142B52" rx="0.2" />
        <rect x="1.5" y="8.3" width="27" height="17.8" fill="#2E6487" />
        <g fill="#DCEEF2">
          <rect x="3.1" y="9.2" width="2.8" height="1.3" rx="0.15" />
          <rect x="3.1" y="11.2" width="1.25" height="1.5" /><rect x="4.65" y="11.2" width="1.25" height="1.5" />
          <rect x="3.1" y="13.0" width="1.25" height="1.5" /><rect x="4.65" y="13.0" width="1.25" height="1.5" />
          <rect x="8.3" y="9.2" width="2.8" height="1.3" rx="0.15" />
          <rect x="8.3" y="11.2" width="1.25" height="1.5" /><rect x="9.85" y="11.2" width="1.25" height="1.5" />
          <rect x="8.3" y="13.0" width="1.25" height="1.5" /><rect x="9.85" y="13.0" width="1.25" height="1.5" />
          <rect x="13.6" y="9.2" width="2.8" height="1.3" rx="0.15" />
          <rect x="13.6" y="11.2" width="1.25" height="1.5" /><rect x="15.15" y="11.2" width="1.25" height="1.5" />
          <rect x="13.6" y="13.0" width="1.25" height="1.5" /><rect x="15.15" y="13.0" width="1.25" height="1.5" />
          <rect x="18.9" y="9.2" width="2.8" height="1.3" rx="0.15" />
          <rect x="18.9" y="11.2" width="1.25" height="1.5" /><rect x="20.45" y="11.2" width="1.25" height="1.5" />
          <rect x="18.9" y="13.0" width="1.25" height="1.5" /><rect x="20.45" y="13.0" width="1.25" height="1.5" />
          <rect x="24.1" y="9.2" width="2.8" height="1.3" rx="0.15" />
          <rect x="24.1" y="11.2" width="1.25" height="1.5" /><rect x="25.65" y="11.2" width="1.25" height="1.5" />
          <rect x="24.1" y="13.0" width="1.25" height="1.5" /><rect x="25.65" y="13.0" width="1.25" height="1.5" />
        </g>
        <rect x="0.8" y="15.4" width="28.4" height="1.2" fill="#142B52" rx="0.2" />
        <g fill="#142B52" opacity="0.45">
          <rect x="3.0" y="17.2" width="3.0" height="7.6" rx="0.2" />
          <rect x="8.2" y="17.2" width="3.0" height="7.6" rx="0.2" />
          <rect x="13.5" y="17.2" width="3.0" height="7.6" rx="0.2" />
          <rect x="18.8" y="17.2" width="3.0" height="7.6" rx="0.2" />
          <rect x="24.0" y="17.2" width="3.0" height="7.6" rx="0.2" />
        </g>
        <rect x="0.5" y="25.1" width="29" height="1.2" fill="#142B52" rx="0.2" />
        <rect x="0" y="26.1" width="30" height="1.2" fill="#142B52" rx="0.2" />
        <path d="M5.2,23.2 C4.6,22.5 3.6,22.9 3.9,23.8 C4.2,24.4 5.2,25.0 5.2,25.0 C5.2,25.0 6.2,24.4 6.5,23.8 C6.8,22.9 5.8,22.5 5.2,23.2 Z" fill="#C44B31" />
        <text x="8.2" y="24.7" font-family="'PingFang SC','Microsoft YaHei',sans-serif" font-size="2.6" font-weight="700" fill="#F6F3EA" letter-spacing="0.4">@UCAS</text>
      </g>
      <g transform="translate(115, 86.5)">
        <line x1="15.2" y1="0" x2="15.2" y2="14.8" stroke="#142B52" stroke-width="0.6" />
        <path d="M15.2,0.5 Q18.8,1.5 22.8,2.2 Q19.2,3.7 15.2,4.7 Z" fill="#C44B31" />
        <rect x="0" y="9.2" width="30.5" height="14.5" fill="#3B6E91" rx="0.25" />
        <rect x="-0.4" y="8.8" width="31.3" height="0.8" fill="#142B52" rx="0.15" />
        <g fill="#F6F3EA" opacity="0.65">
          <rect x="1.8" y="10.8" width="2.0" height="2.4" /><rect x="4.8" y="10.8" width="2.0" height="2.4" /><rect x="7.8" y="10.8" width="2.0" height="2.4" />
          <rect x="20.7" y="10.8" width="2.0" height="2.4" /><rect x="23.7" y="10.8" width="2.0" height="2.4" /><rect x="26.7" y="10.8" width="2.0" height="2.4" />
          <rect x="1.8" y="14.2" width="2.0" height="2.4" /><rect x="4.8" y="14.2" width="2.0" height="2.4" /><rect x="7.8" y="14.2" width="2.0" height="2.4" />
          <rect x="20.7" y="14.2" width="2.0" height="2.4" /><rect x="23.7" y="14.2" width="2.0" height="2.4" /><rect x="26.7" y="14.2" width="2.0" height="2.4" />
        </g>
        <path d="M2.5,25.8 L3.2,21.8 Q5.5,20.2 8.2,18.2 Q12.5,14.8 16.2,14.6 Q20,14.8 23.2,17.8 Q26.5,19.5 27.6,22.2 L28.2,25.8 Z" fill="#F0C778" stroke="#142B52" stroke-width="0.45" stroke-linejoin="round" />
        <g stroke="#142B52" stroke-width="0.5" opacity="0.6" stroke-linecap="round">
          <line x1="8.2" y1="21.4" x2="11.2" y2="21.2" />
          <line x1="12.6" y1="21.1" x2="16.4" y2="21.1" />
          <line x1="17.8" y1="21.2" x2="21.8" y2="21.4" />
        </g>
        <rect x="1.5" y="25.6" width="27.5" height="1.1" fill="#2E5F83" rx="0.2" />
        <rect x="0.5" y="26.6" width="29.5" height="1.2" fill="#142B52" rx="0.2" />
      </g>
      <g transform="translate(175, 80.5) scale(0.76)">
        <rect x="0" y="22" width="12" height="24" fill="#C44B31" />
        <g fill="#DCEEF2" opacity="0.82">
          <rect x="2" y="24.5" width="2" height="14" /><rect x="5.2" y="24.5" width="2" height="14" /><rect x="8.4" y="24.5" width="2" height="14" />
        </g>
        <rect x="12" y="2" width="16" height="44" fill="#C95238" rx="0.4" />
        <path d="M16.5,8.5 A3.5,4.2 0 0,1 23.5,8.5 L23.5,14 L16.5,14 Z" fill="#DFEEEC" />
        <polygon points="14,14 20,11 26,14 26,46 14,46" fill="#3B8AC4" />
        <polygon points="20,11 26,14 26,46 20,46" fill="#1F5E94" opacity="0.75" />
        <g stroke="#DCEEF2" stroke-width="0.28" opacity="0.65">
          <line x1="14" y1="20" x2="26" y2="20" /><line x1="14" y1="26" x2="26" y2="26" />
          <line x1="14" y1="32" x2="26" y2="32" /><line x1="14" y1="38" x2="26" y2="38" />
          <line x1="20" y1="11" x2="20" y2="46" />
        </g>
        <rect x="28" y="18" width="14" height="28" fill="#D46648" />
        <g fill="#F6F3EA" opacity="0.82">
          <rect x="30.2" y="21" width="2.2" height="18" /><rect x="34" y="21" width="2.2" height="18" /><rect x="37.8" y="21" width="2.2" height="18" />
        </g>
      </g>
    </svg>
  `;

  function renderCoverSvg() {
    const brandHtml = edition === "A"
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

    const navy2027Src = (cfg.cover && cfg.cover.brush2027NavySvg) || "assets/cover_2027_brush_navy.svg";
    const page = `
      <article class="cal-page page-cover-svg">
        ${coverSvgBg}
        <div class="cal-trim">
          <div class="cover-asym-wrap">
            <div class="cover-asym-brand">${brandHtml}</div>
            <div class="cover-hero-row">
              <img class="cover-2027-navy" src="${navy2027Src}" alt="2027" />
              <span class="cover-seal-dingwei">丁未</span>
            </div>
            <div class="cover-title-block">
              <div class="cover-main-cn">${cfg.cover.topTitle}</div>
              <div class="cover-sub-producer">
                <span class="cover-sub-bar"></span>
                <span>${cfg.cover.producerLine}</span>
              </div>
            </div>
          </div>
          ${makeBindingGuide()}
        </div>
      </article>
    `;
    return wrapSheet("page-01", "第 01 页 · 封面", "", page);
  }

  // 1. 第 01 页：封面（支持 经典渐变 / 远山SVG 切换）
  function renderCover() {
    if (coverStyle === "svg") return renderCoverSvg();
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
        <div class="cover-vignette-top"></div>
        <div class="cover-horizon-bar"></div>
        <div class="cal-trim">
          <div class="cover-logo-bar">${topHeaderHtml}</div>
          <img class="cover-brush-2027" src="${cfg.cover.brush2027Svg}" alt="2027" />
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
  const btnCovClassic = document.getElementById("btn-cov-classic");
  const btnCovSvg = document.getElementById("btn-cov-svg");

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
    if (btnCovClassic) btnCovClassic.classList.toggle("active", coverStyle === "classic");
    if (btnCovSvg) btnCovSvg.classList.toggle("active", coverStyle === "svg");
  }

  renderAll();

  if (btnEdA) btnEdA.addEventListener("click", () => { if (edition !== "A") { edition = "A"; renderAll(); } });
  if (btnEdB) btnEdB.addEventListener("click", () => { if (edition !== "B") { edition = "B"; renderAll(); } });
  if (btnCovClassic) btnCovClassic.addEventListener("click", () => { if (coverStyle !== "classic") { coverStyle = "classic"; renderAll(); } });
  if (btnCovSvg) btnCovSvg.addEventListener("click", () => { if (coverStyle !== "svg") { coverStyle = "svg"; renderAll(); } });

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
