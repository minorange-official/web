/* Minorange 瞑绒工坊 · 共享交互脚本 v3
   SPA 无刷新切换 · 鹰角式转场 · 音乐淡入淡出 · 自定义光标
   系列换肤全站持久化 · 灵动岛导航 · 文案轮播 · 表单动效 · 问答推荐 */
(function () {
  "use strict";

  var shell = {
    nav: document.querySelector(".nav"),
    main: document.getElementById("page"),
    curtain: document.getElementById("page-curtain"),
    progress: document.getElementById("scroll-progress"),
    preloader: document.getElementById("preloader")
  };
  var busy = false;
  var firstLoad = true;

  /* ---------- 0. 系列换肤：全站记忆（咨询页例外，使用独立配色）
     默认配色 = 铸魂 forge：首次进站（无本地记忆）即启用铸魂；
     用户显式选择"品牌橘"时记忆为 brand，可随时回到品牌默认。 ---------- */
  var SKIN_KEY = "minorange-series";
  var DEFAULT_SKIN = "forge";
  var isQuotePage = !!document.getElementById("quote-form");
  function getSavedSkin() {
    try { return localStorage.getItem(SKIN_KEY) || DEFAULT_SKIN; } catch (e) { return DEFAULT_SKIN; }
  }
  function setSkin(s, remember) {
    if (!isQuotePage) {
      if (s && s !== "brand") document.body.setAttribute("data-series", s);
      else document.body.removeAttribute("data-series");
    }
    if (remember) {
      try {
        localStorage.setItem(SKIN_KEY, s || DEFAULT_SKIN);
      } catch (e) {}
    }
  }
  var savedSkin = getSavedSkin();
  if (!isQuotePage && savedSkin && savedSkin !== "brand") document.body.setAttribute("data-series", savedSkin);

  /* ---------- 0b. 公用导航模板：所有页面共用一份导航结构 ---------- */
  var NAV_INNER =
    '<a class="brand" href="index.html">' +
      '<span class="dot"></span>' +
      '<span>Minorange 瞑绒工坊</span>' +
      '<small>MINORANGE</small>' +
    '</a>' +
    '<button type="button" class="nav-burger" aria-label="菜单 / Menu" aria-expanded="false" aria-controls="site-nav-links"><span></span><span></span><span></span></button>' +
    '<nav class="nav-links" id="site-nav-links">' +
      '<a href="index.html" data-zh="首页" data-en="Home">首页</a>' +
      '<a href="series.html" data-zh="三大系列" data-en="Series">三大系列</a>' +
      '<a href="works.html" data-zh="作品展示" data-en="Works">作品展示</a>' +
      '<a href="process.html" data-zh="制作流程" data-en="Process">制作流程</a>' +
      '<a href="about.html" data-zh="关于我们" data-en="About">关于我们</a>' +
      '<a href="quote.html" class="nav-cta" data-zh="咨询定价" data-en="Get a Quote">咨询定价</a>' +
      '<button class="lang-btn">EN</button>' +
      '<button class="nav-top" aria-label="回到顶部 Back to top" title="回到顶部 Back to top">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
    '</nav>';
  (function mountNav() {
    var inner = document.querySelector(".nav .nav-inner");
    if (!inner || inner.dataset.navMounted === "1") return;
    inner.dataset.navMounted = "1";
    inner.innerHTML = NAV_INNER;
  })();


  /* ---------- 1. 中英双语 ---------- */
  var LANG_KEY = "minorange-lang";
  function currentLang() {
    return document.documentElement.getAttribute("lang") || "zh";
  }
  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang);
    document.querySelectorAll("[data-zh][data-en]").forEach(function (el) {
      var t = el.getAttribute(lang === "en" ? "data-en" : "data-zh");
      if (t !== null) el.innerHTML = t;
    });
    document.querySelectorAll("[data-zh-ph][data-en-ph]").forEach(function (el) {
      var t = el.getAttribute(lang === "en" ? "data-en-ph" : "data-zh-ph");
      if (t !== null) el.setAttribute("placeholder", t);
    });
    document.querySelectorAll(".lang-btn").forEach(function (b) {
      b.textContent = lang === "en" ? "中文" : "EN";
    });
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }
  var saved = "zh";
  try { saved = localStorage.getItem(LANG_KEY) || "zh"; } catch (e) {}
  applyLang(saved);

  /* ---------- 2. 标题逐字遮罩揭示 ---------- */
  function splitChars(el) {
    var targets = [];
    if (el.hasAttribute("data-zh") || !el.querySelector("span")) targets.push(el);
    Array.prototype.forEach.call(el.children, function (c) {
      if (c.tagName === "SPAN" && (!c.classList.contains("grad-text") || c.classList.contains("rotator")) && !c.classList.contains("char")) targets.push(c);
    });
    targets.forEach(function (sp) {
      var text = sp.textContent;
      if (!text || sp.dataset.split === "1") return;
      sp.dataset.split = "1";
      var host = sp;
      if (sp.tagName === "H1") {
        // 标题自身带文本时，建一层遮罩容器
        host = document.createElement("span");
        host.className = "char-mask";
        sp.textContent = "";
        sp.appendChild(host);
      }
      host.textContent = "";
      Array.prototype.forEach.call(text, function (ch, i) {
        var s = document.createElement("span");
        s.className = "char";
        s.textContent = ch === " " ? "\u00A0" : ch;
        s.style.animationDelay = (0.12 + i * 0.055) + "s";
        host.appendChild(s);
      });
      void host.offsetWidth;
      host.querySelectorAll(".char").forEach(function (c) { c.classList.add("go"); });
    });
  }
  function animateTitles() {
    document.querySelectorAll("#page h1.display").forEach(splitChars);
  }

  /* ---------- 3. 滚动渐显 ---------- */
  var io = null;
  function bindReveal() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll("#page .reveal").forEach(function (el) {
      /* 流程页四步由专属观察器接管（更晚触发，保证逐个显现） */
      if (el.closest(".steps")) return;
      io.observe(el);
    });
  }

  /* ---------- 4. 卡片 3D 微倾斜 ---------- */
  function bindTilt() {
    document.querySelectorAll("#page .card, #page .work").forEach(function (el) {
      if (el.dataset.tilt === "1") return;
      el.dataset.tilt = "1";
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "translateY(-6px) perspective(900px) rotateX(" + (-y * 4) + "deg) rotateY(" + (x * 5) + "deg)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- 5. 气泡 ---------- */
  function bindBubbles() {
    document.querySelectorAll("#page .bubbles").forEach(function (box) {
      if (box.childElementCount) return;
      for (var i = 0; i < 16; i++) {
        var b = document.createElement("i");
        b.className = "bubble";
        var size = 6 + Math.random() * 26;
        b.style.width = size + "px";
        b.style.height = size + "px";
        b.style.left = Math.random() * 100 + "%";
        b.style.animationDuration = 7 + Math.random() * 9 + "s";
        b.style.animationDelay = -Math.random() * 12 + "s";
        box.appendChild(b);
      }
    });
  }

  /* ---------- 6. 鼠标视差 ---------- */
  document.addEventListener("mousemove", function (e) {
    var hero = document.querySelector("#page .hero");
    if (!hero) return;
    var bx = hero.querySelector(".bubbles");
    var orb = hero.querySelector(".orange-orb");
    var x = e.clientX / window.innerWidth - 0.5;
    var y = e.clientY / window.innerHeight - 0.5;
    if (bx) bx.style.transform = "translate(" + x * 26 + "px," + y * 18 + "px)";
    if (orb) orb.style.marginRight = x * 24 + "px";
  });

  /* ---------- 7. 自定义光标（点阵跟随双环） ---------- */
  (function initCursor() {
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;
    var dot = document.createElement("div");
    var ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.body.classList.add("has-cursor");
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, dx = mx, dy = my;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
    });
    (function loop() {
      dx += (mx - dx) * 0.9; dy += (my - dy) * 0.9;
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      dot.style.transform = "translate(" + dx + "px," + dy + "px) translate(-50%,-50%)";
      ring.style.transform = "translate(" + rx + "px," + ry + "px) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest ? e.target.closest("a,button,.card,.work,.series-tab,.faq-q") : null;
      var tx = e.target.closest ? e.target.closest("input,textarea,select") : null;
      ring.classList.toggle("text", !!tx);
      dot.classList.toggle("dim", !!tx);
      ring.classList.toggle("hover", !!t && !tx);
    });
    document.addEventListener("mousedown", function () { ring.classList.add("down"); });
    document.addEventListener("mouseup", function () { ring.classList.remove("down"); });
    document.addEventListener("mouseleave", function () {
      dot.style.opacity = 0; ring.style.opacity = 0;
    });
    document.addEventListener("mouseenter", function () {
      dot.style.opacity = 1; ring.style.opacity = 1;
    });
  })();

  /* ---------- 8. 移动端菜单 / 语言按钮 ---------- */
  var burger = document.querySelector(".nav-burger");
  var links = document.querySelector(".nav-links");
  function setMobileMenu(open) {
    if (!burger || !links) return;
    links.classList.toggle("open", open);
    shell.nav.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
  }
  if (burger && links) {
    burger.addEventListener("click", function () {
      setMobileMenu(!links.classList.contains("open"));
    });
    document.addEventListener("click", function (e) {
      if (!burger.contains(e.target) && !links.contains(e.target)) setMobileMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !links.classList.contains("open")) return;
      setMobileMenu(false);
      burger.focus();
    });
    window.matchMedia("(max-width: 960px)").addEventListener("change", function () {
      setMobileMenu(false);
    });
  }
  document.addEventListener("click", function (e) {
    var lb = e.target.closest(".lang-btn");
    if (!lb) return;
    lb.classList.remove("flip");
    void lb.offsetWidth;
    lb.classList.add("flip");
    var next = currentLang() === "en" ? "zh" : "en";
    document.body.classList.add("lang-anim");
    setTimeout(function () {
      applyLang(next);
      syncRotator();
      syncCycle();
      animateTitles();
      document.body.classList.remove("lang-anim");
    }, 250);
  });

  /* ---------- 9. FAQ（委托） ---------- */
  document.addEventListener("click", function (e) {
    var q = e.target.closest(".faq-q");
    if (!q) return;
    var item = q.closest(".faq-item");
    var a = item.querySelector(".faq-a");
    var open = item.classList.toggle("open");
    a.style.maxHeight = open ? a.scrollHeight + "px" : "0";
  });

  /* ---------- 404 页：系列配色即点即换 ---------- */
  document.addEventListener("click", function (e) {
    var chip = e.target.closest(".skin-chip");
    if (!chip) return;
    setSkin(chip.getAttribute("data-s"), true);
    var cur = document.body.getAttribute("data-series") || "brand";
    document.querySelectorAll(".skin-chip").forEach(function (c) {
      c.classList.toggle("on", c.getAttribute("data-s") === cur);
      if (c === chip) {
        c.classList.remove("pop");
        void c.offsetWidth;
        c.classList.add("pop");
      }
    });
  });

  /* ---------- 10. 咨询表单：业务切换动画 + 提交动效（委托） ---------- */
  document.addEventListener("click", function (e) {
    var tab = e.target.closest(".biz-tab");
    if (!tab) return;
    var form = document.getElementById("quote-form");
    if (!form) return;
    form.querySelectorAll(".biz-tab").forEach(function (t) {
      t.classList.remove("active");
      if (t !== tab) t.classList.remove("flash");
    });
    tab.classList.add("active");
    tab.classList.remove("flash");
    void tab.offsetWidth;
    tab.classList.add("flash");
    var biz = tab.getAttribute("data-biz");
    form.setAttribute("data-biz", biz);
    /* 副标题换文案 + 卡片华丽扫光 */
    var head = document.getElementById("biz-headline");
    if (head) {
      head.setAttribute("data-zh", tab.getAttribute("data-head-zh") || "");
      head.setAttribute("data-en", tab.getAttribute("data-head-en") || "");
      head.innerHTML = currentLang() === "en" ? head.getAttribute("data-en") : head.getAttribute("data-zh");
      head.classList.remove("head-swap");
      void head.offsetWidth;
      head.classList.add("head-swap");
    }
    form.classList.remove("biz-flip");
    void form.offsetWidth;
    form.classList.add("biz-flip");
    setTimeout(function () { form.classList.remove("biz-flip"); }, 750);
    form.querySelectorAll("[data-biz-only]").forEach(function (sec) {
      var show = sec.getAttribute("data-biz-only").split(",").indexOf(biz) > -1;
      sec.style.display = show ? "" : "none";
      if (show) {
        sec.classList.remove("swap-in");
        void sec.offsetWidth;
        sec.classList.add("swap-in");
      }
    });
    /* 意向系列由下拉显式选择时才同步全站换肤（业务标签不再联动） */
  });
  document.addEventListener("change", function (e) {
    if (e.target.name === "series") {
      var v = e.target.value;
      if (v === "pure" || v === "forge" || v === "voxel") setSkin(v, true);
    }
  });
  /* 必填校验失败：字段抖动 */
  document.addEventListener("invalid", function (e) {
    var f = e.target.closest(".field");
    if (!f) return;
    f.classList.remove("shake");
    void f.offsetWidth;
    f.classList.add("shake");
  }, true);
  document.addEventListener("submit", function (e) {
    if (e.target.id !== "quote-form") return;
    e.preventDefault();
    var btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.classList.add("loading");
    setTimeout(function () {
      if (btn) {
        btn.classList.remove("loading");
        var r = btn.getBoundingClientRect();
        splash(r.left + r.width / 2, r.top + r.height / 2, 16);
      }
      var mask = document.getElementById("success-mask");
      var summary = document.getElementById("success-biz");
      var active = e.target.querySelector(".biz-tab.active");
      if (mask) {
        if (summary && active) summary.textContent = active.textContent.trim();
        mask.classList.add("show");
        /* 全屏礼花庆祝提交成功（单次） */
        setTimeout(function () { confetti(window.innerWidth / 2, window.innerHeight * 0.42, true); }, 260);
      }
    }, 900);
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest(".success-close")) {
      var m = document.getElementById("success-mask");
      if (m) m.classList.remove("show");
      var f = document.getElementById("quote-form");
      if (f) f.reset();
    }
  });

  /* ---------- 11. 背景音乐：淡入淡出 ---------- */
  var musicBtn = document.querySelector(".music-btn");
  var tip = document.querySelector(".music-tip");
  if (musicBtn) {
    var icon = musicBtn.querySelector(".icon");
    var audio = new Audio(musicBtn.getAttribute("data-src") || "assets/music.m4a");
    audio.loop = true;
    var TARGET = 0.05;
    var playing = false;
    var fadeTimer = null;
    var musicContext = null;
    var musicGain = null;
    var volumeChecked = false;

    function prepareMusicVolume() {
      if (volumeChecked) return;
      volumeChecked = true;
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext || location.protocol === "file:") return;

      // iOS 可能忽略媒体元素的音量设置，改用 Web Audio 增益。
      var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      audio.volume = 0;
      if (!isIOS && audio.volume === 0) return;

      var context;
      try {
        context = new AudioContext();
        var gain = context.createGain();
        gain.gain.value = 0;
        gain.connect(context.destination);
        audio.volume = 1;
        context.createMediaElementSource(audio).connect(gain);
        musicContext = context;
        musicGain = gain;
      } catch (err) {
        if (context) context.close().catch(function () {});
      }
    }

    function setMusicVolume(volume) {
      if (musicGain) musicGain.gain.value = volume;
      else audio.volume = volume;
    }

    /* —— 跨页音乐记忆：离线（file://）整页跳转时也能接上上一页的进度 —— */
    var MUSIC_KEY = "minorange-music";
    var savedMusic = null;
    var resumeTime = 0;
    var wantResume = false;
    try {
      savedMusic = JSON.parse(localStorage.getItem(MUSIC_KEY) || "null");
      if (savedMusic && typeof savedMusic.t === "number" && savedMusic.t > 0) {
        resumeTime = savedMusic.t;
        wantResume = !!savedMusic.on;
      }
    } catch (err) {}
    function saveMusicState() {
      try {
        localStorage.setItem(MUSIC_KEY, JSON.stringify({ t: audio.currentTime || 0, on: playing }));
      } catch (err) {}
    }
    var musicLastSave = 0;
    audio.addEventListener("timeupdate", function () {
      var now = Date.now();
      if (now - musicLastSave > 1000) { musicLastSave = now; saveMusicState(); }
    });
    window.addEventListener("pagehide", saveMusicState);
    window.addEventListener("beforeunload", saveMusicState);
    /* 调试/验证句柄（只读） */
    window.minorangeMusic = {
      get: function () { return { t: Math.round((audio.currentTime || 0) * 10) / 10, on: playing }; }
    };

    function fadeTo(target, ms, done) {
      clearInterval(fadeTimer);
      var from = musicGain ? musicGain.gain.value : audio.volume;
      var steps = Math.max(8, Math.round(ms / 40));
      var i = 0;
      fadeTimer = setInterval(function () {
        i++;
        var t = i / steps;
        setMusicVolume(Math.min(1, Math.max(0, from + (target - from) * t)));
        if (i >= steps) {
          clearInterval(fadeTimer);
          if (done) done();
        }
      }, ms / steps);
    }

    setTimeout(function () {
      if (!playing && tip) {
        tip.classList.add("show");
        setTimeout(function () { tip.classList.remove("show"); }, 5200);
      }
    }, 3400);

    /* 启动播放；被浏览器拦截时等待用户交互重试。 */
    function startMusic() {
      if (playing) {
        if (musicContext && musicContext.state !== "running") musicContext.resume().catch(function () {});
        return;
      }
      prepareMusicVolume();
      if (resumeTime > 0) {
        try { audio.currentTime = resumeTime; } catch (err) {}
        resumeTime = 0;
      }
      clearInterval(fadeTimer);
      setMusicVolume(0);
      var ready = musicContext && musicContext.state !== "running" ? musicContext.resume() : Promise.resolve();
      Promise.all([audio.play(), ready]).then(function () {
        if (playing) return;
        playing = true;
        musicBtn.classList.add("playing");
        if (icon) icon.textContent = "♪";
        if (tip) tip.classList.remove("show");
        fadeTo(TARGET, 1800);
      }).catch(function () { /* 等待首次用户交互 */ });
    }
    /* 上次仍在播放且有播放进度时，尝试从保存的位置续播。 */
    if (wantResume) setTimeout(startMusic, 400);
    var musicEvents = ["pointerdown", "click", "keydown", "wheel", "touchend"];
    function musicKick(e) {
      if (musicBtn.contains(e.target)) return;
      if (playing && (!musicContext || musicContext.state === "running")) {
        musicEvents.forEach(function (type) { document.removeEventListener(type, musicKick); });
        return;
      }
      startMusic();
    }
    musicEvents.forEach(function (type) {
      document.addEventListener(type, musicKick, { passive: true });
    });

    musicBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      /* 点击反馈：WAAPI 叠加弹跳（与旋转动画复合）+ 波纹 + 图标翻转换字 */
      try {
        musicBtn.animate([
          { transform: "scale(1)", composite: "add" },
          { transform: "scale(1.22)", composite: "add", offset: .3 },
          { transform: "scale(.9)", composite: "add", offset: .62 },
          { transform: "scale(1)", composite: "add" }
        ], { duration: 560, easing: "cubic-bezier(.34,1.45,.5,1)" });
      } catch (err) { /* 旧浏览器忽略叠加动画 */ }
      var rip = document.createElement("span");
      rip.className = "ripple";
      musicBtn.appendChild(rip);
      setTimeout(function () { rip.remove(); }, 800);
      if (icon) {
        icon.classList.add("swap");
        setTimeout(function () { icon.classList.remove("swap"); }, 440);
      }
      if (!playing) {
        startMusic();
      } else {
        fadeTo(0, 800, function () {
          audio.pause();
          setMusicVolume(0);
        });
        playing = false;
        musicBtn.classList.remove("playing");
        if (icon) icon.textContent = "▶";
      }
    });
  }

  /* ---------- 12. 滚动进度条 + 灵动岛导航（压缩微弹，参考 island 做法） ---------- */
  var lastCompact = null;
  function updateProgress() {
    if (!shell.progress) return;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    shell.progress.style.width = (max > 0 ? (h.scrollTop || document.body.scrollTop) / max * 100 : 0) + "%";
  }
  function syncNavCompact() {
    if (!shell.nav) return;
    var pill = window.scrollY > 100;
    if (pill === lastCompact) return;
    var changed = lastCompact !== null;
    lastCompact = pill;
    shell.nav.classList.toggle("pill", pill);
    if (changed) {
      shell.nav.classList.remove("bounce");
      void shell.nav.offsetWidth;
      shell.nav.classList.add("bounce");
      setTimeout(function () { shell.nav.classList.remove("bounce"); }, 640);
    }
  }
  function smoothTop() {
    var start = window.scrollY;
    if (start < 10) return;
    var t0 = performance.now();
    var dur = Math.min(1100, 420 + start * 0.35);
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start * (1 - e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  window.addEventListener("scroll", function () {
    updateProgress();
    syncNavCompact();
  }, { passive: true });
  if (shell.nav) {
    shell.nav.addEventListener("click", function (e) {
      if (!shell.nav.classList.contains("pill")) return;
      if (e.target.closest("a, button") || shell.nav.classList.contains("menu-open")) return;
      smoothTop();
    });
  }
  /* 导航栏专用「回到顶部」按钮 */
  var navTopBtn = document.querySelector(".nav-top");
  if (navTopBtn) {
    navTopBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (links && links.classList.contains("open")) {
        setMobileMenu(false);
        burger.focus();
      }
      smoothTop();
    });
  }

  /* ---------- 12d. 礼花庆祝（覆盖全屏，配色随站点主题） ---------- */
  function confettiPalette() {
    var cs = getComputedStyle(document.body);
    var a1 = (cs.getPropertyValue("--acc1") || "").trim() || "#FF3E35";
    var a2 = (cs.getPropertyValue("--acc2") || "").trim() || "#FF7645";
    return [a1, a2, "#FFBC52", "#FFD98E", "#FFFFFF"];
  }
  function confetti(cx, cy, big) {
    var pal = confettiPalette();
    var vw = window.innerWidth, vh = window.innerHeight;
    var reach = Math.max(vw, vh);
    var count = big ? 150 : 70;
    for (var i = 0; i < count; i++) {
      var d = document.createElement("span");
      d.className = "confetti";
      var round = Math.random() < 0.35;
      var scale = big ? 1.35 : 1;
      var w = (round ? 6 + Math.random() * 5 : 5 + Math.random() * 4) * scale;
      var h = (round ? w : 8 + Math.random() * 8) * scale;
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5; /* 向上宽扇形 */
      var dist = reach * (0.22 + Math.random() * 0.56); /* 距离按视口缩放，覆盖全屏 */
      var dx = Math.cos(ang) * dist;
      var dy = Math.sin(ang) * dist;
      var rot = Math.random() * 900 - 450;
      d.style.cssText = "left:" + cx + "px;top:" + cy + "px;width:" + w + "px;height:" + h +
        "px;background:" + pal[i % pal.length] + (round ? ";border-radius:50%" : ";border-radius:2px");
      document.body.appendChild(d);
      var anim = d.animate([
        { transform: "translate(-50%,-50%) rotate(0deg) scale(1)", opacity: 1 },
        { transform: "translate(" + (dx - 50) + "%," + (dy - 50) + "%) rotate(" + rot * 0.6 + "deg) scale(1)", opacity: 1, offset: 0.5 },
        { transform: "translate(" + (dx * 1.3 - 50) + "%," + (dy + vh * 0.55 - 50) + "%) rotate(" + rot + "deg) scale(.7)", opacity: 0 }
      ], { duration: 1150 + Math.random() * 1050, easing: "cubic-bezier(.16,.84,.44,1)" });
      anim.onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }

  /* ---------- 12b. 柑橘爆汁粒子（配色随系列换肤） ---------- */
  var JUICE_SETS = {
    brand: ["#FF3E35", "#FF7645", "#FFBC52", "#FFD98E", "#FF5A3C"],
    pure:  ["#0399B1", "#74D45E", "#A3C14A", "#D9F2BE", "#4FBF8E"],
    forge: ["#FF3132", "#FF7645", "#FFBC52", "#FFD98E", "#FF5A3C"],
    voxel: ["#2E7BFF", "#9B5CFF", "#B49BFF", "#E4D9FF", "#6FA8FF"]
  };
  function juiceColors() {
    var s = document.body.getAttribute("data-series") || "brand";
    return JUICE_SETS[s] || JUICE_SETS.brand;
  }
  function splash(x, y, n) {
    var pal = juiceColors();
    for (var i = 0; i < (n || 12); i++) {
      var d = document.createElement("span");
      d.className = "juice";
      var size = 4 + Math.random() * 9;
      var ang = Math.random() * Math.PI * 2;
      var dist = 34 + Math.random() * 80;
      var dx = Math.cos(ang) * dist;
      var dy = Math.sin(ang) * dist - 26;
      d.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + size + "px;height:" + size +
        "px;background:" + pal[i % pal.length];
      document.body.appendChild(d);
      var anim = d.animate([
        { transform: "translate(-50%,-50%) scale(.2)", opacity: 1 },
        { transform: "translate(" + (dx - 50) + "%, " + (dy - 50) + "%) scale(1.15) rotate(" + (Math.random() * 180 - 90) + "deg)", opacity: 1, offset: 0.55 },
        { transform: "translate(" + (dx * 1.25 - 50) + "%, " + (dy + 90 - 50) + "%) scale(.35)", opacity: 0 }
      ], { duration: 520 + Math.random() * 380, easing: "cubic-bezier(.17,.84,.44,1)" });
      anim.onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest(".btn, .nav-cta, .music-btn, .series-tab, .lang-btn, .biz-tab, .q-opt, .skin-chip")) {
      splash(e.clientX, e.clientY, e.target.closest(".music-btn") ? 16 : 10);
    }
  });

  /* ---------- 12c. 首页标题轮播 ---------- */
  var rotTimer = null;
  function initRotator() {
    if (rotTimer) { clearInterval(rotTimer); rotTimer = null; }
    var el = document.querySelector("#page .rotator");
    if (!el) return;
    el._idx = el._idx || 0;
    function phrase() {
      var arr = (currentLang() === "en" ? el.dataset.rotateEn : el.dataset.rotateZh).split("|");
      return arr;
    }
    rotTimer = setInterval(function () {
      var arr = phrase();
      el._idx = (el._idx + 1) % arr.length;
      var chars = el.querySelectorAll(".char");
      Array.prototype.forEach.call(chars, function (c, i) {
        c.style.animationDelay = (i * 0.022) + "s";
        c.classList.add("out");
      });
      setTimeout(function () {
        el.textContent = arr[el._idx];
        el.dataset.split = "";
        splitChars(el);
      }, 480 + chars.length * 22);
    }, 4200);
  }
  function syncRotator() {
    var el = document.querySelector("#page .rotator");
    if (!el) return;
    var arr = (currentLang() === "en" ? el.dataset.rotateEn : el.dataset.rotateZh).split("|");
    el.textContent = arr[el._idx || 0];
    el.dataset.split = "";
    splitChars(el);
  }

  /* ---------- 12c-2. 首页副文案轮播（hero-cycle 滑换） ---------- */
  var cycTimer = null;
  function cycleWords(box) {
    var raw = currentLang() === "en" ? box.dataset.cycleEn : box.dataset.cycleZh;
    return (raw || "").split("|");
  }
  function stepCycle(box) {
    var arr = cycleWords(box);
    if (arr.length < 2) return;
    box._i = (box._i + 1) % arr.length;
    var old = box.querySelector("b:not(.out)");
    var nb = document.createElement("b");
    nb.className = "in";
    nb.textContent = arr[box._i];
    box.appendChild(nb);
    if (old) {
      old.classList.remove("in");
      old.classList.add("out");
      setTimeout(function () { old.remove(); }, 640);
    }
  }
  function initCycle() {
    if (cycTimer) { clearInterval(cycTimer); cycTimer = null; }
    var box = document.querySelector("#page .hero-cycle .cycle");
    if (!box) return;
    if (typeof box._i === "undefined") box._i = 0;
    cycTimer = setInterval(function () { stepCycle(box); }, 2900);
  }
  function syncCycle() {
    var box = document.querySelector("#page .hero-cycle .cycle");
    if (!box) return;
    var arr = cycleWords(box);
    box.innerHTML = "";
    var b = document.createElement("b");
    b.className = "in";
    b.textContent = arr[box._i || 0] || arr[0];
    box.appendChild(b);
  }

  /* ---------- 13. 系列舞台换肤（全站记忆 + 品牌色复位） ---------- */
  function activateSeries(s, animate) {
    var stage = document.getElementById("series-stage");
    var tabs = document.querySelectorAll(".series-tab");
    if (s !== "brand") setSkin(s, true);
    else setSkin("brand", true);
    tabs.forEach(function (x) { x.classList.toggle("active", x.getAttribute("data-series") === s); });
    if (!stage || s === "brand") return;
    if (stage.getAttribute("data-series") === s && !animate) return;
    stage.setAttribute("data-series", s);
    if (animate) {
      var wipe = stage.querySelector(".stage-wipe");
      if (wipe) {
        wipe.classList.remove("run");
        void wipe.offsetWidth;
        wipe.classList.add("run");
      }
    }
    setTimeout(function () {
      stage.querySelectorAll(".sp").forEach(function (p) {
        p.classList.toggle("on", p.getAttribute("data-series") === s);
      });
    }, animate ? 240 : 0);
  }
  function initSeries() {
    var stage = document.getElementById("series-stage");
    if (!stage) return;
    var tabs = document.querySelectorAll(".series-tab");
    /* 初次进入：跟随已记忆的系列；无记忆则回到页面默认 */
    var cur = getSavedSkin();
    if (cur && cur !== "brand") {
      stage.setAttribute("data-series", cur);
      stage.querySelectorAll(".sp").forEach(function (p) {
        p.classList.toggle("on", p.getAttribute("data-series") === cur);
      });
    } else if (!cur) {
      cur = stage.getAttribute("data-series") || "forge";
    }
    tabs.forEach(function (x) { x.classList.toggle("active", x.getAttribute("data-series") === cur); });
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        activateSeries(t.getAttribute("data-series"), true);
      });
    });
  }

  /* ---------- 13b. 问答式系列推荐（series 页） ---------- */
  var QUIZ = {
    qs: [
      {
        zh: "收到成品的那一刻，你最想喊出哪句？",
        en: "The first thing you shout when it arrives?",
        opts: [
          { zh: "“就是他！一模一样！”", en: "“That's exactly him!”", s: "pure" },
          { zh: "“比我想的还要好！”", en: "“Better than I imagined!”", s: "forge" },
          { zh: "“这到底是怎么做到的？！”", en: "“How is this even real?!”", s: "voxel" }
        ]
      },
      {
        zh: "你的角色，是由什么构成的？",
        en: "What is your character made of?",
        opts: [
          { zh: "毛茸茸的兽装，主流风格", en: "Furry & mainstream styles", s: "pure" },
          { zh: "毛皮之上，还有天马行空的点子", en: "Fur, plus wild imagination", s: "forge" },
          { zh: "机械、鳞片、硬壳的雕塑感", en: "Mech, scales, sculptural shells", s: "voxel" }
        ]
      },
      {
        zh: "你手上的设定资料，更像哪种？",
        en: "Your design material looks most like…",
        opts: [
          { zh: "三视图齐全，细节都定好了", en: "Complete turnarounds, every detail set", s: "pure" },
          { zh: "有气质和草图，想一起把细节磨出来", en: "Vibe & sketch — let's develop it together", s: "forge" },
          { zh: "只有概念碎片，需要从零建模实现", en: "Fragments of a concept needing 3D modeling", s: "voxel" }
        ]
      }
    ],
    r: {
      pure:  { zh: ["安心", "纯粹系列 · Faithful to your design", "万象归轴，形神皆铸。你的笃定，值得一比一的还原。"],
               en: ["REASSURANCE", "Pure Axis · Faithful to your design", "Everything returns to the axis. Your certainty deserves a 1:1 realization."] },
      forge: { zh: ["惊喜", "铸魂系列 · Beyond the ordinary", "熔炼创想，灵魂铸造。那一点超越设定的灵气，交给我们。"],
               en: ["WONDER", "Soul Foundry · Beyond the ordinary", "Imagination smelted into soul. Leave that spark beyond the design to us."] },
      voxel: { zh: ["惊叹", "体素系列 · Layer by layer", "层层叠塑，数字成形。打印头已经预热，等你的角色出场。"],
               en: ["AWE", "Voxel · Layer by layer", "Sculpted layer by layer in digital form. The printer is warm and waiting."] }
    }
  };
  function qAttr(o, label) {
    return 'data-zh="' + o.zh.replace(/"/g, "&quot;") + '" data-en="' + o.en.replace(/"/g, "&quot;") + '"';
  }
  function initQuiz() {
    var host = document.getElementById("series-quiz");
    if (!host) return;
    var idx = 0;
    var score = { pure: 0, forge: 0, voxel: 0 };
    function render() {
      if (idx >= QUIZ.qs.length) { renderResult(); return; }
      var q = QUIZ.qs[idx];
      var pct = Math.round(idx / QUIZ.qs.length * 100);
      var keys = ["A", "B", "C"];
      var html =
        '<div class="quiz-head">' +
          '<span class="q-count" data-zh="第 ' + (idx + 1) + ' 问 / 共 ' + QUIZ.qs.length + ' 问" data-en="Q' + (idx + 1) + ' OF ' + QUIZ.qs.length + '">第 ' + (idx + 1) + ' 问 / 共 ' + QUIZ.qs.length + ' 问</span>' +
          '<span class="q-bar"><i style="width:' + pct + '%"></i></span>' +
        '</div>' +
        '<p class="q-text in" data-zh="' + q.zh + '" data-en="' + q.en + '">' + q.zh + '</p>' +
        '<div class="q-opts">' +
          q.opts.map(function (o, i) {
            return '<button type="button" class="q-opt" data-key="' + keys[i] + '" data-s="' + o.s + '" ' + qAttr(o, i) + '>' + o.zh + '</button>';
          }).join("") +
        '</div>';
      host.innerHTML = html;
      applyLang(currentLang());
    }
    function renderResult() {
      var win = "pure";
      if (score.forge > score[win]) win = "forge";
      if (score.voxel > score[win]) win = "voxel";
      var r = QUIZ.r[win];
      activateSeries(win, true);
      var html =
        '<div class="quiz-head">' +
          '<span class="q-count" data-zh="测试结果" data-en="YOUR MATCH">测试结果</span>' +
          '<span class="q-bar"><i style="width:100%"></i></span>' +
        '</div>' +
        '<div class="quiz-result"><div class="qz-card pop">' +
          '<span class="qz-word" data-zh="' + r.zh[0] + '" data-en="' + r.en[0] + '">' + r.zh[0] + '</span>' +
          '<div class="qz-info"><h4 data-zh="' + r.zh[1] + '" data-en="' + r.en[1] + '">' + r.zh[1] + '</h4>' +
          '<p data-zh="' + r.zh[2] + '" data-en="' + r.en[2] + '">' + r.zh[2] + '</p></div>' +
        '</div>' +
        '<div class="qz-actions">' +
          '<button type="button" class="btn btn-primary qz-view" data-zh="看看 TA 的舞台 →" data-en="See Its Stage →">看看 TA 的舞台 →</button>' +
          '<a class="btn btn-ghost" href="quote.html" data-zh="直接咨询这个系列" data-en="Start a Quote">直接咨询这个系列</a>' +
          '<button type="button" class="qz-again" data-zh="↺ 再测一次" data-en="↺ Try Again">↺ 再测一次</button>' +
        '</div></div>';
      host.innerHTML = html;
      applyLang(currentLang());
      /* 礼花庆祝：从结果卡中心绽放一次，覆盖全屏 */
      var card = host.querySelector(".qz-card");
      if (card) {
        var cr = card.getBoundingClientRect();
        setTimeout(function () { confetti(cr.left + cr.width / 2, cr.top + cr.height * 0.4, true); }, 300);
      }
      var view = host.querySelector(".qz-view");
      if (view) {
        view.addEventListener("click", function () {
          var stage = document.getElementById("series-stage");
          if (stage) stage.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
      var again = host.querySelector(".qz-again");
      if (again) {
        again.addEventListener("click", function () {
          idx = 0;
          score = { pure: 0, forge: 0, voxel: 0 };
          render();
        });
      }
    }
    host.addEventListener("click", function (e) {
      var opt = e.target.closest(".q-opt");
      if (!opt || opt.classList.contains("picked")) return;
      host.querySelectorAll(".q-opt").forEach(function (o) { o.classList.remove("picked"); });
      opt.classList.add("picked");
      score[opt.getAttribute("data-s")]++;
      setTimeout(function () {
        idx++;
        render();
      }, 420);
    });
    render();
  }

  /* ---------- 14. 页面装配 ---------- */
  function initPage() {
    applyLang(currentLang());
    bindReveal();
    bindTilt();
    bindBubbles();
    initSeries();
    initQuiz();
    updateProgress();
    var page = document.body.getAttribute("data-page") || "";
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      var href = (a.getAttribute("href") || "").replace(".html", "");
      a.classList.toggle("active", href === page);
    });
    lastCompact = null;
    syncNavCompact();
    /* 404 页：按当前换肤同步配色芯片的选中态 */
    var curSkin = document.body.getAttribute("data-series") || "brand";
    document.querySelectorAll(".skin-chip").forEach(function (c) {
      c.classList.toggle("on", c.getAttribute("data-s") === curSkin);
    });
    /* 流程页：四步随下滑逐个显现（进入视口上 70% 才点亮）+ 时间轴随滚动填充 */
    var stepsEl = document.querySelector(".steps");
    if (stepsEl) {
      var stepIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            stepIO.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -40% 0px", threshold: 0 });
      stepsEl.querySelectorAll(".step").forEach(function (s) { stepIO.observe(s); });
      var railTick = false;
      var railUpdate = function () {
        var r = stepsEl.getBoundingClientRect();
        var p = (window.innerHeight * 0.60 - r.top) / r.height;
        p = Math.max(0, Math.min(1, p));
        stepsEl.style.setProperty("--rail-p", (p * 100).toFixed(1) + "%");
      };
      window.addEventListener("scroll", function () {
        if (railTick) return;
        railTick = true;
        requestAnimationFrame(function () { railTick = false; railUpdate(); });
      }, { passive: true });
      railUpdate();
    }

    /* 首页潮汐：白色浪层挂在首屏底部，向下滑动时以两倍速上移，
       浪头盖过藏青色首屏与 slogan；随文档自然滚走，无淡出 */
    var tide = document.querySelector("#page .tide-cover");
    if (tide) {
      var tideTicking = false;
      var tideUpdate = function () {
        var heroNow = document.querySelector("#page .hero-dark");
        if (!heroNow) { tide.style.transform = "translateY(0px)"; return; }
        var sy = window.scrollY || document.body.scrollTop || 0;
        var hh = heroNow.offsetHeight;
        var shift = Math.max(0, Math.min(sy, hh));
        tide.style.transform = "translateY(" + (-shift).toFixed(1) + "px)";
      };
      window.addEventListener("scroll", function () {
        if (tideTicking) return;
        tideTicking = true;
        requestAnimationFrame(function () { tideTicking = false; tideUpdate(); });
      }, { passive: true });
      tideUpdate();
    }
    setTimeout(function () {
      document.querySelectorAll("#page .stagger").forEach(function (s) { s.classList.add("go"); });
      animateTitles();
      initRotator();
      syncCycle();
      initCycle();
    }, firstLoad ? 0 : 300);
  }

  /* ---------- 15. SPA 路由 + 条纹转场 ---------- */
  function currentPageName() {
    var p = location.pathname.split("/").pop();
    return !p || p === "" ? "index.html" : p;
  }
  function mount(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var newMain = doc.getElementById("page");
    if (!newMain) { location.reload(); return; }
    document.title = doc.title;
    document.body.setAttribute("data-page", doc.body.getAttribute("data-page") || "");
    document.body.setAttribute("data-nav", doc.body.getAttribute("data-nav") || "light");
    /* 全站换肤记忆优先于页面默认；无记忆时沿用页面自身默认。
       咨询页（quote）使用独立配色，不套用全站皮肤。 */
    var savedNow = getSavedSkin();
    var ds = isQuotePage ? null : ((savedNow && savedNow !== "brand") ? savedNow : doc.body.getAttribute("data-series"));
    if (ds && ds !== "brand") document.body.setAttribute("data-series", ds);
    else document.body.removeAttribute("data-series");
    shell.main.innerHTML = newMain.innerHTML;
    window.scrollTo(0, 0);
    shell.main.classList.remove("leaving");
    /* 剧场式上滑揭幕：新页面内容整体自屏下升起 */
    shell.main.classList.remove("rise");
    void shell.main.offsetWidth;
    shell.main.classList.add("rise");
    /* 动画结束后移除标记：避免 fill:both 的残留 transform 把 #page 变成
       fixed 后代（提交成功弹层等）的包含块，导致“全屏”变成整页高度 */
    setTimeout(function () { shell.main.classList.remove("rise"); }, 1000);
    initPage();
  }
  function go(url, push) {
    if (busy) return;
    setMobileMenu(false);
    /* file:// 离线打开时浏览器禁止 fetch/pushState：直接整页跳转 */
    if (location.protocol === "file:") { location.href = url; return; }
    if (url === currentPageName()) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    busy = true;
    try {
      if (push !== false) history.pushState({ url: url }, "", url);
    } catch (err) {
      location.href = url;
      return;
    }
    shell.curtain.classList.add("cover");
    shell.main.classList.add("leaving");
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error("fetch");
      return r.text();
    }).then(function (html) {
      setTimeout(function () {
        mount(html);
        shell.curtain.classList.add("exit");
        setTimeout(function () {
          shell.curtain.classList.remove("cover", "exit");
          busy = false;
        }, 620);
      }, 760);
    }).catch(function () {
      location.href = url;
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (!/^[a-zA-Z0-9_-]+\.html$/.test(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(href, true);
  });
  window.addEventListener("popstate", function () {
    go(currentPageName(), false);
  });

  /* ---------- 16. 初次载入：柑橘罗盘 + 真实进度 ---------- */
  function hidePreloader() {
    if (!shell.preloader || shell.preloader.classList.contains("done")) return;
    shell.preloader.classList.add("done");
    document.body.classList.add("loaded");
    if (shell.main) {
      shell.main.classList.add("rise");
      setTimeout(function () { shell.main.classList.remove("rise"); }, 1000);
    }
    setTimeout(function () {
      if (shell.preloader) shell.preloader.style.display = "none";
      firstLoad = false;
    }, 1500);
  }
  if (shell.preloader) {
    var plCount = document.getElementById("pl-count");
    var plBar = shell.preloader.querySelector(".pl-bar span");
    var plLoaded = document.readyState === "complete";
    if (!plLoaded) window.addEventListener("load", function () { plLoaded = true; }, { once: true });
    setTimeout(function () { plLoaded = true; }, 3800); /* 网络异常兜底 */
    var plT0 = null;
    function plFrame(now) {
      if (plT0 === null) plT0 = now;
      var el = now - plT0;
      var p;
      if (el < 1400) {
        p = (el / 1400) * 82;                 /* 前段快速爬升到 82% */
      } else if (plLoaded) {
        p = 82 + Math.min(1, (el - 1400) / 600) * 18; /* 就绪后收尾到 100% */
      } else {
        p = 82;                                /* 等待真实加载 */
      }
      var v = Math.round(Math.min(100, p));
      if (plCount) plCount.textContent = v;
      if (plBar) plBar.style.width = v + "%";
      if (v >= 100) { hidePreloader(); return; }
      requestAnimationFrame(plFrame);
    }
    requestAnimationFrame(plFrame);
  }

  initPage();
})();
