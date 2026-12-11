/* Agenda Mea – teme și culori (comun: Acasă, Sănătate, Buget) */
(function () {
  var K = 'am-theme';
  var PRE = [['Albastru', '#2563eb'], ['Cer', '#0284c7'], ['Turcoaz', '#0d9488'], ['Verde', '#16a34a'], ['Lime', '#65a30d'], ['Muștar', '#ca8a04'], ['Portocaliu', '#ea580c'], ['Roșu', '#dc2626'], ['Roz', '#db2777'], ['Mov', '#9333ea'], ['Indigo', '#4f46e5'], ['Grafit', '#334155']];
  var THEMES = { curat: ['Curat', '#0a4f7c', 0, '#eef3fb'], bancar: ['Bancar', '#b87a08', 0, '#faf6ec'], contrast: ['Clasic alb (contur)', '#1a3fd0', 0, '#ffffff'], colorat: ['Colorat', '#7a3df0', 0, '#f6f0ff'],
    brutal: ['Neo-brutal galben', '#111111', 0, '#fde047'], menta: ['Mentă pastel', '#0f9f6e', 0, '#e8f6ef'], neon: ['Neon noapte', '#00b8ff', 1, '#05060a'], ocean: ['Ocean albastru', '#0b4a8f', 0, '#dcebfb'], sepia: ['Hârtie (sepia)', '#8b5e34', 0, '#f5efe3'],
    mono: ['Monocrom minimal', '#0a0a0a', 0, '#fafafa'], apus: ['Apus de soare', '#e8590c', 0, '#ffe1cc'], padure: ['Pădure întunecată', '#5fbf3a', 1, '#0f1f17'], lavanda: ['Lavandă', '#6d4bd8', 0, '#ece3f6'], galben: ['Negru-galben', '#ffd60a', 1, '#000000'],
    cirese: ['Cireșe', '#be123c', 0, '#fff1f2'], cafea: ['Cafea cu lapte', '#7c4a2d', 0, '#efe4d6'], gheata: ['Gheață', '#0284c7', 0, '#e0f2fe'], grafit: ['Grafit', '#94a3b8', 1, '#1f2329'],
    roz: ['Roz pastel', '#db2777', 0, '#fdf2f8'], oliv: ['Oliv', '#4d6b2e', 0, '#eef0e2'], regal: ['Albastru regal', '#d4a017', 1, '#0b1a3a'], terminal: ['Terminal retro', '#22c55e', 1, '#020a04'], albios: ['Alb iOS', '#007aff', 0, '#f2f2f7'], mentaalb: ['Mentă (albă)', '#10b981', 0, '#f3fbf7'], crem: ['Hârtie crem', '#c2771a', 0, '#fbf8f1'], lavalb: ['Lavandă (albă)', '#8b5cf6', 0, '#f7f5ff'], piersica: ['Piersică', '#fb7c3c', 0, '#fff6f1'], cer: ['Cer senin', '#0ea5e9', 0, '#eff7ff'], pudra: ['Roz pudră', '#e0518b', 0, '#fff4f7'], salvie: ['Salvie', '#6b8f3a', 0, '#f3f6f0'], nisip: ['Nisip', '#b08a3e', 0, '#f8f3ea'], perla: ['Perlă gri', '#475569', 0, '#f4f5f7'], turcoaz: ['Turcoaz', '#14b8a6', 0, '#effbfa'], coralalb: ['Coral (alb)', '#f4515f', 0, '#fff5f3'], bleumarin: ['Bleumarin', '#2b4c9b', 0, '#f6f8fc'], lamaie: ['Lămâie', '#d4a600', 0, '#fffdf0'], minimal: ['Minimal alb', '#111111', 0, '#ffffff'] };
  var CS = ['.c', '.gb', '.stp', '.card', '.tile', '.kpi', '.smc', '.azc', '.wgt', '.stk', '.kpg>div', '.rpc', '.famc', '.hhero'];
  function cs(t, css) { return CS.map(function (x) { return 'html[data-th=' + t + '] ' + x; }).join(',') + '{' + css + '}'; }
  function vr(t, v, dk) { return 'html[data-th=' + t + ']' + (dk ? '[data-m=dark]' : '') + '{' + v + '}'; }
  var NEW = vr('albios','--bg:#f2f2f7;--card:#ffffff;--tx:#111827;--mu:#6b7280;--ln:#e5e7eb')+vr('mentaalb','--bg:#f3fbf7;--card:#ffffff;--tx:#0f2a1f;--mu:#5b7a6e;--ln:#d7efe3')+vr('crem','--bg:#fbf8f1;--card:#ffffff;--tx:#2b2118;--mu:#8a7a6a;--ln:#ede3d1')+vr('lavalb','--bg:#f7f5ff;--card:#ffffff;--tx:#1f1638;--mu:#6e6590;--ln:#e6e0fb')+vr('piersica','--bg:#fff6f1;--card:#ffffff;--tx:#2d1a10;--mu:#8a6f60;--ln:#fbe2d4')+vr('cer','--bg:#eff7ff;--card:#ffffff;--tx:#0c2333;--mu:#5c7a90;--ln:#d6eaf8')+vr('pudra','--bg:#fff4f7;--card:#ffffff;--tx:#2e1320;--mu:#8a6477;--ln:#f8dbe6')+vr('salvie','--bg:#f3f6f0;--card:#ffffff;--tx:#1c2614;--mu:#66735a;--ln:#dfe6d6')+vr('nisip','--bg:#f8f3ea;--card:#ffffff;--tx:#2a2214;--mu:#7d725d;--ln:#ebe1cd')+vr('perla','--bg:#f4f5f7;--card:#ffffff;--tx:#0f172a;--mu:#64748b;--ln:#e2e8f0')+vr('turcoaz','--bg:#effbfa;--card:#ffffff;--tx:#0b2725;--mu:#56807b;--ln:#d2f0ec')+vr('coralalb','--bg:#fff5f3;--card:#ffffff;--tx:#2b1014;--mu:#8a6266;--ln:#fadadd')+vr('bleumarin','--bg:#f6f8fc;--card:#ffffff;--tx:#0f1a33;--mu:#5d6b8a;--ln:#dde4f2')+vr('lamaie','--bg:#fffdf0;--card:#ffffff;--tx:#2a2408;--mu:#7d7550;--ln:#f3ecc4')+vr('minimal','--bg:#ffffff;--card:#ffffff;--tx:#111111;--mu:#6b6b6b;--ln:#e5e5e5')+cs('minimal','box-shadow:none!important;border:1px solid #e5e5e5!important')+vr('brutal', '--bg:#fde047;--card:#fff;--tx:#111;--mu:#3f3f46;--ln:#111') + cs('brutal', 'border:3px solid #111!important;box-shadow:4px 4px 0 #111!important;border-radius:14px!important') + 'html[data-th=brutal] .btn{border:2px solid #111!important;box-shadow:3px 3px 0 #111!important}html[data-th=brutal] body{font-weight:600}' +
    vr('menta', '--bg:#e8f6ef;--card:#fff;--tx:#14332a;--mu:#5b7a6e;--ln:#dcefe5') + cs('menta', 'border:0!important;box-shadow:0 6px 18px rgba(20,83,45,.09)!important;border-radius:24px!important') +
    vr('neon', 'color-scheme:dark;--bg:#05060a;--card:#0e1220;--tx:#e6f7ff;--mu:#8aa0bf;--ln:#1e2a44', 1) + cs('neon', 'border:1px solid #1e2a44!important;box-shadow:0 0 0 1px rgba(0,229,255,.06),0 0 24px rgba(0,229,255,.10)!important') + 'html[data-th=neon] .btn.p,html[data-th=neon].emb .btn:not(.s):not(.d),html[data-th=neon] .adb2{background:linear-gradient(90deg,#00e5ff,#a855f7)!important;color:#05060a!important}' +
    vr('ocean', '--bg:#eef4fb;--card:#fff;--tx:#0b2545;--mu:#5c7393;--ln:#e3ebf5') + 'html[data-th=ocean] body{background:linear-gradient(180deg,#cfe3fa 0,#eef4fb 340px) no-repeat,#eef4fb!important}' + cs('ocean', 'border:0!important;box-shadow:0 8px 22px rgba(11,37,69,.09)!important;border-radius:20px!important') +
    vr('sepia', '--bg:#f5efe3;--card:#fffaf0;--tx:#3b2f22;--mu:#7d6a52;--ln:#e3d5bd') + 'html[data-th=sepia] body,html[data-th=sepia] button,html[data-th=sepia] input,html[data-th=sepia] select,html[data-th=sepia] h1,html[data-th=sepia] h2{font-family:Georgia,"Times New Roman",serif!important}' + cs('sepia', 'border:1px solid #e3d5bd!important;box-shadow:none!important;border-radius:12px!important') +
    vr('mono', '--bg:#fafafa;--card:#fff;--tx:#0a0a0a;--mu:#6b6b6b;--ln:#e5e5e5') + cs('mono', 'border:1px solid #e5e5e5!important;box-shadow:none!important;border-radius:10px!important') +
    vr('apus', '--bg:#fff5ef;--card:#fff;--tx:#3a1c12;--mu:#8a5a48;--ln:#fde7dc') + 'html[data-th=apus] body{background:linear-gradient(180deg,#ffd2b5 0,#ffe3ea 180px,#fff5ef 380px) no-repeat,#fff5ef!important}' + cs('apus', 'border:0!important;box-shadow:0 8px 22px rgba(249,115,22,.11)!important;border-radius:22px!important') +
    vr('padure', 'color-scheme:dark;--bg:#0f1f17;--card:#173026;--tx:#eef5e9;--mu:#9db8a6;--ln:#23463a', 1) + cs('padure', 'border:1px solid #23463a!important;box-shadow:none!important') + 'html[data-th=padure] .btn.p,html[data-th=padure].emb .btn:not(.s):not(.d),html[data-th=padure] .adb2{color:#0f1f17!important}' +
    vr('lavanda', '--bg:#f6f1fb;--card:#ece3f6;--tx:#24133d;--mu:#6f5c8f;--ln:#ddd0ee') + cs('lavanda', 'border:0!important;box-shadow:none!important;border-radius:26px!important') + 'html[data-th=lavanda] input,html[data-th=lavanda] select,html[data-th=lavanda] textarea{background:#fff}' +
    vr('galben', 'color-scheme:dark;--bg:#000;--card:#111;--tx:#fff;--mu:#d4d4d4;--ln:#ffd60a', 1) + cs('galben', 'border:3px solid #ffd60a!important;box-shadow:none!important;border-radius:16px!important') + 'html[data-th=galben] .btn.p,html[data-th=galben].emb .btn:not(.s):not(.d),html[data-th=galben] .adb2{color:#000!important}html[data-th=galben] body{font-weight:600}'+
    vr('cirese', '--bg:#fff1f2;--card:#fff;--tx:#3f0d17;--mu:#8a4b57;--ln:#fbd5dc') + cs('cirese', 'border:0!important;box-shadow:0 6px 18px rgba(190,18,60,.10)!important;border-radius:22px!important') + 'html[data-th=cirese] body{background:linear-gradient(180deg,#ffd6de 0,#fff1f2 300px) no-repeat,#fff1f2!important}' +
    vr('cafea', '--bg:#efe4d6;--card:#fbf6ef;--tx:#3a2416;--mu:#7d6250;--ln:#e3d2bd') + cs('cafea', 'border:1px solid #e3d2bd!important;box-shadow:0 4px 14px rgba(124,74,45,.08)!important;border-radius:18px!important') +
    vr('gheata', '--bg:#eef8ff;--card:#fff;--tx:#0c2a43;--mu:#557089;--ln:#d6ecfb') + cs('gheata', 'border:1px solid #cfe8fa!important;box-shadow:0 8px 22px rgba(2,132,199,.08)!important;border-radius:20px!important') + 'html[data-th=gheata] body{background:linear-gradient(180deg,#d4ecff 0,#eef8ff 320px) no-repeat,#eef8ff!important}' +
    vr('grafit', 'color-scheme:dark;--bg:#16191d;--card:#22262c;--tx:#e5e7eb;--mu:#9aa3ae;--ln:#2f353d', 1) + cs('grafit', 'border:1px solid #2f353d!important;box-shadow:none!important;border-radius:16px!important') + 'html[data-th=grafit] .btn.p,html[data-th=grafit].emb .btn:not(.s):not(.d){color:#16191d!important}' +
    vr('roz', '--bg:#fdf2f8;--card:#fff;--tx:#3b0a24;--mu:#8e5a75;--ln:#fbd3e9') + cs('roz', 'border:0!important;box-shadow:0 6px 18px rgba(219,39,119,.10)!important;border-radius:26px!important') +
    vr('oliv', '--bg:#eef0e2;--card:#fafbf4;--tx:#232b17;--mu:#66704f;--ln:#dde2c8') + cs('oliv', 'border:1px solid #d6dcbd!important;box-shadow:none!important;border-radius:16px!important') +
    vr('regal', 'color-scheme:dark;--bg:#0b1a3a;--card:#13254d;--tx:#f5efe0;--mu:#b6b9c9;--ln:#24386a', 1) + cs('regal', 'border:1px solid #d4a01755!important;box-shadow:0 0 0 1px rgba(212,160,23,.06)!important;border-radius:18px!important') + 'html[data-th=regal] .btn.p,html[data-th=regal].emb .btn:not(.s):not(.d){color:#0b1a3a!important}html[data-th=regal] h1,html[data-th=regal] h2{font-family:Georgia,serif!important}' +
    vr('terminal', 'color-scheme:dark;--bg:#020a04;--card:#06140a;--tx:#86efac;--mu:#4ade80;--ln:#14532d', 1) + cs('terminal', 'border:1px solid #166534!important;box-shadow:0 0 18px rgba(34,197,94,.10)!important;border-radius:6px!important') + 'html[data-th=terminal] body,html[data-th=terminal] button,html[data-th=terminal] input,html[data-th=terminal] h1,html[data-th=terminal] h2{font-family:ui-monospace,Menlo,monospace!important}html[data-th=terminal] .btn.p,html[data-th=terminal].emb .btn:not(.s):not(.d){color:#020a04!important}';
  var THC = 'html[data-th=bancar]{--bg:#faf6ec;--card:#fff;--tx:#1b1608;--mu:#7a7260;--ln:#eadfc4}html[data-th=bancar][data-m=dark]{--bg:#0a0a0a;--card:#1b1b1b;--tx:#f2f2f2;--mu:#9a9a9a;--ln:#2a2a2a}' +
    'html[data-th=contrast]{--bg:#fff;--card:#fff;--tx:#000;--mu:#2b2b2b;--ln:#000}html[data-th=contrast][data-m=dark]{--bg:#000;--card:#000;--tx:#fff;--mu:#d6d6d6;--ln:#fff}' +
    'html[data-th=colorat]{--bg:#f6f0ff;--card:#fff;--tx:#2a1650;--mu:#7a66a3;--ln:#e7dbff}html[data-th=colorat][data-m=dark]{--bg:#150d2b;--card:#221545;--tx:#f0eaff;--mu:#a99bd0;--ln:#33236b}' +
    'html[data-th=bancar] .c,html[data-th=bancar] .card{border-radius:20px}html[data-th=colorat] .c,html[data-th=colorat] .card,html[data-th=colorat] .tile{border-radius:26px}' +
    'html[data-th=contrast] .c,html[data-th=contrast] .card,html[data-th=contrast] .tile,html[data-th=contrast] .row{border:2px solid var(--ln)!important;box-shadow:none!important;border-radius:10px}html[data-th=contrast] body{font-weight:600}html[data-th=contrast] .mu,html[data-th=contrast] small{color:var(--mu)!important}';

  var IOSC = 'html[data-fm=ios] .hd{background:none;color:var(--tx);border-radius:0;padding:calc(16px + env(safe-area-inset-top)) 20px 4px}html[data-fm=ios] .hd small{color:var(--mu);font-size:13px;font-weight:600}html[data-fm=ios] .hd h1{color:var(--tx);font-size:32px;font-weight:700;letter-spacing:-.02em;margin:2px 0 0}' +
    'html[data-fm=ios] .c,html[data-fm=ios] .card,html[data-fm=ios] .azc,html[data-fm=ios] .smc,html[data-fm=ios] .hhero{border:0;box-shadow:none;border-radius:18px}html[data-fm=ios] .smc{border-left:0}' +
    'html[data-fm=ios] .btn{border-radius:999px;font-weight:600}html[data-fm=ios] .btn:not(.p):not(.d){background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac);border:0;box-shadow:none}html[data-fm=ios] .btn.p{background:var(--ac);color:#fff;border:0;box-shadow:none}' +
    'html[data-fm=ios] .sg,html[data-fm=ios] .seg{background:rgba(120,130,150,.18);border-radius:11px;padding:2px;gap:2px;border:0}html[data-fm=ios] .sg button,html[data-fm=ios] .seg button{border-radius:9px;border:0;background:none;box-shadow:none}html[data-fm=ios] .sg button.on,html[data-fm=ios] .seg button.on{background:var(--card);color:var(--tx);box-shadow:0 1px 4px rgba(0,0,0,.22)}' +
    'html[data-fm=ios] nav#nv{margin:6px auto calc(10px + env(safe-area-inset-bottom));width:max-content;max-width:94%;padding:5px;gap:2px;border:1px solid var(--ln);border-radius:999px;background:color-mix(in srgb,var(--card) 90%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 8px 26px rgba(0,0,0,.16)}' +
    'html[data-fm=ios] nav#nv button{flex:none;display:flex;flex-direction:row;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;font-size:13px;font-weight:700;background:none;box-shadow:none}html[data-fm=ios] nav#nv button:not(.on){font-size:0;gap:0;padding:10px 13px}html[data-fm=ios] nav#nv button.on{background:var(--ac);color:#fff;box-shadow:none}html[data-fm=ios] nav#nv .nsp{display:none}' +
    'html[data-fm=ios] #fab{left:auto;right:16px;transform:none;bottom:calc(80px + env(safe-area-inset-bottom));width:56px;height:56px;border:0;background:var(--ac);box-shadow:0 8px 22px rgba(0,0,0,.28)}html[data-fm=ios] #fab.sh{transform:translateY(90px) scale(.8)}' +
    '@media(max-width:900px){html[data-fm=ios] header{background:var(--bg)!important;color:var(--tx)!important;border-radius:0!important;box-shadow:none!important;padding-bottom:6px!important}html[data-fm=ios] header h1{color:var(--tx)!important;font-weight:700}html[data-fm=ios] #hsub{color:var(--mu)!important}html[data-fm=ios] #psel,html[data-fm=ios] header select#psel,html[data-fm=ios] #month{background:rgba(120,130,150,.18)!important;color:var(--tx)!important}html[data-fm=ios] header #back,html[data-fm=ios] header #burger,html[data-fm=ios] #back{background:rgba(120,130,150,.18)!important;color:var(--ac)!important}}' +
    'html[data-fm=ios] .bkb{display:inline-flex;align-items:center;gap:2px;border:0;background:none;color:var(--ac);font:600 16px inherit;font-family:inherit;padding:6px 2px;margin:0 0 4px;cursor:pointer}' ;
  var STY = {"glass": "Sticlă iOS 26", "m3": "Material 3 Expressive", "clean": "Curat (Monarch)", "dark": "Card întunecat (Revolut)", "health": "Sănătate (Apple Fitness)", "min": "Minimal (Things)", "paper": "Hârtie (Notion)", "play": "Jucăuș (Duolingo)", "brut": "Neo-brutal", "dense": "Compact (dens)", "wallet": "Portofel (Apple Wallet)", "timeline": "Jurnalul zilei", "news": "Revistă (Apple News)", "neon": "Neon (cyberpunk)", "sport": "Sport (Strava / Nike)"}, STDK = { dark: 1, health: 1, neon: 1 },
    STMAP = { ios: 'clean', material: 'm3', fluent: 'clean', bootstrap: 'clean', brutal: 'brut', neumorf: 'min', metro: 'dense', ziar: 'paper', compact: 'dense', sticla: 'glass', cartoon: 'play', win95: 'brut', caiet: 'paper', bauhaus: 'brut', admin: 'dense', capsula: 'm3', zen: 'min', lux: 'dark', contur: 'min', gradient: 'glass', hartie: 'paper', terminal: 'dark', bule: 'play', mari: 'clean' };
  var SZ = { mari: 128, normale: 108, mici: 92 };
  function get() { try { var o = JSON.parse(localStorage.getItem(K) || '{}'); return { c: /^#[0-9a-f]{6}$/i.test(o.c || '') ? o.c : PRE[0][1], s: SZ[o.s] ? o.s : 'normale', m: o.m === 'dark' || o.m === 'auto' || o.m === 'eve' ? o.m : 'light', t: 'albios', f: 'ios', y: STY[o.y] ? o.y : (STMAP[o.y] || 'clean') }; } catch (e) { return { c: PRE[0][1], s: 'normale', m: 'light', t: 'albios', f: 'ios', y: 'clean' }; } }
  function hex(n) { return '#' + [n[0], n[1], n[2]].map(function (x) { x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(h, t, k) { var a = rgb(h); return hex(a.map(function (x, i) { return x + (t[i] - x) * k; })); }

  var DK = 'html[data-m=dark]{color-scheme:dark;--bg:#0b0d12;--card:#161a22;--tx:#eef1f6;--mu:#98a2b3;--ln:#262c38;--sh1:0 1px 0 rgba(255,255,255,.05) inset,0 10px 30px rgba(0,0,0,.45);--sh2:0 1px 0 rgba(255,255,255,.06) inset,0 18px 44px rgba(0,0,0,.55)}' +
    'html[data-m=dark] body{background:var(--bg);color:var(--tx)}' +
    'html[data-m=dark] .c,html[data-m=dark] .card,html[data-m=dark] .tile.w,html[data-m=dark] .kpi,html[data-m=dark] .rpc,html[data-m=dark] .q button,html[data-m=dark] dialog,html[data-m=dark] .row,html[data-m=dark] .famc{background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02)),var(--card);border:1px solid rgba(255,255,255,.07);color:var(--tx);box-shadow:var(--sh1)}' +
    'html[data-m=dark] .card .row{background:none;box-shadow:none;border:0;border-bottom:1px solid var(--ln)}html[data-m=dark] .card .row:last-child{border-bottom:0}' +
    'html[data-m=dark] input,html[data-m=dark] select,html[data-m=dark] textarea{background:#0f131a;color:var(--tx);border-color:var(--ln)}' +
    'html[data-m=dark] nav#nv,html[data-m=dark] #nav,html[data-m=dark] .nb{background:rgba(16,19,26,.86)}' +
    'html[data-m=dark] .c,html[data-m=dark] .card,html[data-m=dark] .tile{transition:transform .18s,box-shadow .18s}html[data-m=dark] .tile:active{transform:translateY(-2px) scale(.99)}' +
    'html[data-m=dark] .chip,html[data-m=dark] .chs button,html[data-m=dark] .sg{background:rgba(255,255,255,.06)}html[data-m=dark] .sg button.on{background:var(--a2)!important;color:#fff!important}';
  function inject(d) { try { var q = d.getElementById('am-th'); if (!q) { q = d.createElement('style'); q.id = 'am-th'; d.head.appendChild(q); } q.textContent = IOSC + THC + NEW; } catch (x) { } try { var e = d.getElementById('am-dk'); if (!e) { e = d.createElement('style'); e.id = 'am-dk'; d.head.appendChild(e); } e.textContent = DK; } catch (x) { } }
  function stl(d) { try { if (d.getElementById('am-st')) return; var l = d.createElement('link'); l.id = 'am-st'; l.rel = 'stylesheet'; l.href = 'stiluri.css?v=7.41.0'; (d.head || d.documentElement).appendChild(l); } catch (x) { } }
  function apply(doc) {
    try {
      var t = get(), r = (doc || document).documentElement, st = r.style;
      st.setProperty('--a2', t.c); st.setProperty('--a1', mix(t.c, [255, 255, 255], .22)); st.setProperty('--a3', mix(t.c, [0, 0, 0], .38));
      var dk = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches && !(doc || document).documentElement.classList.contains('emb'); st.setProperty('--ac', dk ? mix(t.c, [255, 255, 255], .4) : mix(t.c, [0, 0, 0], .12)); st.setProperty('--th', SZ[t.s] + 'px'); r.setAttribute('data-sz', t.s); r.setAttribute('data-th', t.t); r.setAttribute('data-fm', t.f); r.setAttribute('data-st', t.y || 'clean'); stl(doc || document); inject(doc || document); if (t.m === 'dark' || (t.m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) || (t.m === 'eve' && (function () { var h = new Date().getHours(); return h >= 20 || h < 7; })()) || STDK[t.y]) { r.setAttribute('data-m', 'dark'); st.setProperty('--ac', mix(t.c, [255, 255, 255], .42)); } else r.removeAttribute('data-m');
      try { var bd = (doc || document).body; if (bd) bd.classList.remove('dark'); } catch (x) { }
      var m = (doc || document).querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', mix(t.c, [0, 0, 0], .38));
      try { if (window.__amLook) window.__amLook(doc || document, t); } catch (x) { }
    } catch (e) { }
  }
  function set(o) {
    var t = get(); if (o.t && THEMES[o.t]) { t.t = o.t; if (!o.c) t.c = THEMES[o.t][1]; } if (o.c) t.c = o.c; if (o.f) t.f = o.f === 'clasic' ? 'clasic' : 'ios'; if (o.s) t.s = o.s; if (o.m) t.m = o.m; if (o.c && typeof o.c === 'string') t.c = o.c; if (o.y && STY[o.y]) t.y = o.y;
    try { localStorage.setItem(K, JSON.stringify(t)); } catch (e) { }
    apply(document);
    ['fs', 'bud'].forEach(function (id) { try { var f = document.getElementById(id); if (f && f.contentDocument) apply(f.contentDocument); } catch (e) { } });
  }
  function applyAll() { apply(document); ['fs', 'bud'].forEach(function (id) { try { var f = document.getElementById(id); if (f && f.contentDocument && f.contentDocument.documentElement) apply(f.contentDocument); } catch (e) { } }); }
  if (window === window.top) {
    addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#nv,[data-nv],[data-g],[data-bg]')) setTimeout(applyAll, 40); }, true);
    addEventListener('DOMContentLoaded', function () { ['fs', 'bud'].forEach(function (id) { var f = document.getElementById(id); if (f) f.addEventListener('load', function () { try { apply(f.contentDocument); } catch (e) { } }); }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) applyAll(); });
  }
  window.AMTheme = { styles: STY, themes: THEMES, get: get, set: set, apply: apply, presets: PRE, applyAll: applyAll, mix: mix };
  if (window === window.top) setInterval(function () { try { if (get().m === 'eve') applyAll(); } catch (e) { } }, 60000);
  apply(document);
  if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { apply(document); }); } catch (e) { } }
  addEventListener('storage', function (e) { if (e.key === K) apply(document); });
})();
/* V7.36: mărime text și butoane (toată aplicația) + fără „Copiați / Traducere” la apăsare lungă */
(function () {
  var KB = 'am-big', KS = 'am-nosel', F = { n: 1, l: 1.08, xl: 1.16 };
  function g(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function css(doc) { if (doc.getElementById('am36css')) return; var s = doc.createElement('style'); s.id = 'am36css';
    s.textContent = 'html.nosel body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html.nosel input,html.nosel textarea,html.nosel select,html.nosel [contenteditable],html.nosel .selok,html.nosel .selok *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}';
    (doc.head || doc.documentElement).appendChild(s); }
  function vp(b) { var m = document.querySelector('meta[name=viewport]'); if (!m) return; if (!m.getAttribute('data-o')) m.setAttribute('data-o', m.getAttribute('content') || '');
    var f = F[b] || 1; if (f === 1) { m.setAttribute('content', m.getAttribute('data-o')); return; }
    var dw = Math.min(screen.width || 390, screen.height || 844), w = Math.round(dw / f);
    m.setAttribute('content', 'width=' + w + ',initial-scale=' + f + ',maximum-scale=' + f + ',user-scalable=no,viewport-fit=cover'); }
  function ap(doc) { doc = doc || document; var r = doc.documentElement, b = g(KB, 'n'); if (!F[b]) b = 'n'; r.setAttribute('data-amsz', b); if (g(KS, '1') !== '0') r.classList.add('nosel'); else r.classList.remove('nosel'); css(doc);
    if (doc === document && window === window.top) vp(b); }
  function all() { ap(document); ['fs', 'bud'].forEach(function (id) { try { var f = document.getElementById(id); if (f && f.contentDocument && f.contentDocument.documentElement) ap(f.contentDocument); } catch (e) { } }); }
  window.AMBig = { get: function () { var b = g(KB, 'n'); return F[b] ? b : 'n'; }, sel: function () { return g(KS, '1') !== '0'; },
    set: function (b) { try { localStorage.setItem(KB, F[b] ? b : 'n'); } catch (e) { } all(); },
    setSel: function (on) { try { localStorage.setItem(KS, on ? '1' : '0'); } catch (e) { } all(); }, apply: ap };
  ap(document);
  if (window === window.top) addEventListener('DOMContentLoaded', function () { ['fs', 'bud'].forEach(function (id) { var f = document.getElementById(id); if (f) f.addEventListener('load', function () { try { ap(f.contentDocument); } catch (e) { } }); }); });
  addEventListener('storage', function (e) { if (e.key === KB || e.key === KS) ap(document); });
})();

/* V7.40.0: Aspect nou — scris, colțuri, iconițe, bara de jos, aranjare Acasă, fundal, culori pe secțiuni, spațiere, contrast, animații, teme gata făcute */
(function () {
  var K = 'am-look', D = { ff: 'std', rad: 'r', ico: 'emoji', nb: 'float', hl: 'tiles', bg: 'grad', sc: 0, sp: 'norm', hc: 0, an: 1 };
  var OK = { ff: ['std', 'rnd', 'ser', 'liz'], rad: ['r', 'm', 'd'], ico: ['emoji', 'line', 'bubble'], nb: ['float', 'full', 'plus'], hl: ['tiles', 'list', 'compact'], bg: ['plain', 'grad', 'pastel', 'aurora'], sp: ['air', 'norm', 'tight'] };
  function get() { var o = {}; try { o = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { } var r = {}; for (var k in D) { var v = o[k]; if (OK[k]) r[k] = OK[k].indexOf(v) >= 0 ? v : D[k]; else r[k] = (v === 0 || v === 1) ? v : D[k]; } return r; }
  var SEC = { buget: '#16a34a', sanatate: '#e11d48' };
  var FF = { rnd: 'ui-rounded,"SF Pro Rounded","Nunito","Quicksand","Poppins",system-ui,-apple-system,"Segoe UI",sans-serif', ser: 'ui-serif,"New York","Iowan Old Style",Georgia,"Lora","Times New Roman",serif', liz: 'Verdana,"Atkinson Hyperlegible",Tahoma,"DejaVu Sans",system-ui,sans-serif' };
  var CARDS = '.c,.card,.tile,.kpi,.smc,.azc,.wgt,.stk,.rpc,.famc,.hhero,.gb,.stp,.bthero,.btt,.btt2,.btcc,.btwk,.btwide,.btok,.hw,.lk-o,.lk-pv,.hv-box,.hv-gen,.bacx,.dha,.shh,.lkc';
  function cs(sel, pre) { return sel.split(',').map(function (x) { return pre + ' ' + x; }).join(','); }
  var CSS = Object.keys(FF).map(function (k) { return 'html[data-ff=' + k + '],html[data-ff=' + k + '] body,html[data-ff=' + k + '] body *:not(svg):not(path):not(circle):not(rect){font-family:' + FF[k] + '!important}'; }).join('') +
    'html[data-ff=liz] body{letter-spacing:.01em}' +
    cs(CARDS, 'html[data-rad=m]') + '{border-radius:14px!important}' + cs(CARDS, 'html[data-rad=d]') + '{border-radius:6px!important}' +
    'html[data-rad=d] .btn,html[data-rad=d] .seg,html[data-rad=d] .sg,html[data-rad=d] .sg button,html[data-rad=d] .seg button{border-radius:6px!important}html[data-rad=m] .btn{border-radius:12px!important}' +
    /* spațiere */
    'html[data-sp=air] .c,html[data-sp=air] .card{margin-bottom:18px}html[data-sp=air] .btsec{margin-top:28px}html[data-sp=air] .btg,html[data-sp=air] .shw{gap:14px!important}' +
    'html[data-sp=tight] .c,html[data-sp=tight] .card{margin-bottom:6px}html[data-sp=tight] .btsec{margin-top:12px}html[data-sp=tight] .btg,html[data-sp=tight] .shw{gap:6px!important}html[data-sp=tight] .btt{min-height:96px}' +
    /* contrast */
    'html[data-hc]{--mu:#1e293b!important;--ln:#64748b!important}html[data-hc][data-m=dark]{--mu:#e2e8f0!important;--ln:#94a3b8!important}' +
    cs(CARDS, 'html[data-hc]') + '{box-shadow:none!important;border:1.5px solid color-mix(in srgb,var(--tx) 45%,transparent)!important}html[data-hc] body{font-weight:500}html[data-hc] small,html[data-hc] .mu{opacity:1!important}' +
    /* animații */
    'html[data-anim="0"] *,html[data-anim="0"] *::before,html[data-anim="0"] *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}' +
    'html[data-anim="1"] :is(.btt,.btt2,.btqa button,.btcc,.btwk,.btwide,.tile,.btn,.lk-o,.hv-r,.bacx,.shq button){transition:transform .12s ease}' +
    'html[data-anim="1"] :is(.btt,.btt2,.btqa button,.btcc,.btwk,.btwide,.tile,.btn,.lk-o,.hv-r,.bacx,.shq button):active{transform:scale(.965)}' +
    
    /* fundal */
    'html[data-bgk=plain] .bt::before{display:none}' +
    'html[data-bgk=pastel][data-bgk] body{background:linear-gradient(165deg,color-mix(in srgb,#f9a8d4 20%,var(--bg)) 0%,color-mix(in srgb,#a5b4fc 22%,var(--bg)) 45%,color-mix(in srgb,#86efac 18%,var(--bg)) 100%) fixed!important}html[data-bgk=pastel] .bt::before{display:none}' +
    'html[data-bgk=aurora][data-bgk] body{background:radial-gradient(110% 55% at 15% 0%,color-mix(in srgb,var(--a2,#7c3aed) 34%,transparent),transparent 62%),radial-gradient(80% 45% at 100% 25%,color-mix(in srgb,#22d3ee 16%,transparent),transparent 60%),var(--bg) fixed!important}html[data-bgk=aurora] .bt::before{display:none}' +
    'html[data-bgk=pastel] main,html[data-bgk=aurora] main,html[data-bgk=pastel] #app,html[data-bgk=aurora] #app,html[data-bgk=pastel] .v,html[data-bgk=aurora] .v{background:transparent!important}' +
    /* iconițe */
    '.ami{display:inline-grid;place-items:center;line-height:1;vertical-align:middle;color:var(--amc,var(--ac))}.ami svg{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block}' +
    'html[data-ico=bubble] .ami{background:var(--amc,var(--ac));color:#fff;border-radius:30%;padding:.22em}html[data-ico=bubble] .ami svg{width:.78em;height:.78em;stroke-width:2.3}' +
    /* antet în Sănătate și Buget: ＋ rotund sus */
    '@media(max-width:900px){html.emb body header{grid-template-columns:auto 1fr auto auto!important;grid-template-areas:"nav . sel add" "ttl ttl ttl ttl" "sub sub sub sub"!important;column-gap:8px}' +
    'html.emb body header>.btn{display:grid!important;grid-area:add;width:42px;height:42px;min-height:0!important;border-radius:50%!important;padding:0!important;font-size:0!important;background:var(--ac)!important;color:#fff!important;place-items:center;border:0!important;box-shadow:0 6px 14px color-mix(in srgb,var(--ac) 35%,transparent)!important;margin:0!important}' +
    'html.emb body header>.btn::after{content:"+";font-size:27px;font-weight:500;line-height:1;margin-top:-2px}html[data-nb=plus].emb body header>.btn{display:none!important}}';
  function inject(d) { try { var q = d.getElementById('am40'); if (!q) { q = d.createElement('style'); q.id = 'am40'; (d.head || d.documentElement).appendChild(q); } if (q.textContent !== CSS) q.textContent = CSS; } catch (e) { } }
  function which(d) { try { var p = (d.location && d.location.pathname) || ''; return /buget/.test(p) ? 'buget' : /sanatate/.test(p) ? 'sanatate' : 'shell'; } catch (e) { return 'shell'; } }
  function ap(d, t) {
    d = d || document; var r = d.documentElement, L = get(); if (!r) return; inject(d);
    r.setAttribute('data-ff', L.ff); r.setAttribute('data-rad', L.rad); r.setAttribute('data-ico', L.ico); r.setAttribute('data-nb', L.nb); r.setAttribute('data-hl', L.hl); r.setAttribute('data-bgk', L.bg); r.setAttribute('data-sp', L.sp); r.setAttribute('data-anim', L.an ? '1' : '0');
    if (L.hc) r.setAttribute('data-hc', '1'); else r.removeAttribute('data-hc'); if (L.sc) r.setAttribute('data-secc', '1'); else r.removeAttribute('data-secc');
    var w = which(d), st = r.style;
    if (L.sc && SEC[w] && window.AMTheme) { var c = SEC[w], dk = r.getAttribute('data-m') === 'dark', mx = AMTheme.mix; st.setProperty('--a2', c); st.setProperty('--a1', mx(c, [255, 255, 255], .22)); st.setProperty('--a3', mx(c, [0, 0, 0], .38)); st.setProperty('--ac', dk ? mx(c, [255, 255, 255], .42) : mx(c, [0, 0, 0], .12)); }
  }
  window.__amLook = ap;
  function all() { if (window.AMTheme && AMTheme.applyAll) AMTheme.applyAll(); else ap(document); }
  /* iconițe contur (aceleași în toată aplicația) */
  var P = {
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1.2"/>',
    pill: '<g transform="rotate(-45 12 12)"><rect x="3" y="8.5" width="18" height="7" rx="3.5"/><path d="M12 8.5v7"/></g>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
    plate: '<path d="M7 3v8M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 11v10M17.5 3c-2 0-3.5 2.2-3.5 5.5S15.5 13 17.5 13v8"/>',
    drop: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.5h11l2-8H6.2"/>',
    box: '<rect x="5" y="2.5" width="14" height="19" rx="3"/><path d="M5 10h14M9 6v1.5M9 13.5v3"/>',
    pot: '<path d="M4 10h16v4.5a5.5 5.5 0 0 1-5.5 5.5h-5A5.5 5.5 0 0 1 4 14.5z"/><path d="M2 10h20M9 6.5c0-1.4 1.3-2.5 3-2.5s3 1.1 3 2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    cal: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    act: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.8"/>',
    receipt: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 7.5h6M9 11.5h6"/>',
    folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-7M2.5 20.5h19"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3"/>',
    sos: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    carrot: '<path d="M14.5 9.5 4 20l.5-4.5L14 6"/><path d="M14 6c2-2 4-2.5 6-2M18 10c2-2 2.5-4 2-6M14.5 9.5l2-2"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.8 2H4.2z"/><path d="M10 21h4"/>',
    money: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9v.5M18 14.5v.5"/>',
    doc: '<path d="M6 2.5h8l4 4V21a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 21z"/><path d="M14 2.5V7h4M9 12h6M9 16h6"/>'
  };
  var EM = { '💸': ['wallet', 'm'], '💰': ['coins', 'm'], '💳': ['card', 'm'], '💵': ['cash', 'm'], '🧾': ['receipt', 'm'], '🎯': ['target', 'm'], '⏰': ['clock', 'm'], '💊': ['pill', 'p'], '❤️': ['heart', 'h'], '❤': ['heart', 'h'], '🍽️': ['plate', 'f'], '🍽': ['plate', 'f'], '💧': ['drop', 'w'], '🛒': ['cart', 'f'], '🧊': ['box', 'f'], '🍲': ['pot', 'f'], '📖': ['book', 'f'], '📋': ['list', 'f'], '🥕': ['carrot', 'f'], '📅': ['cal', 'a'], '🗓️': ['cal', 'a'], '🗓': ['cal', 'a'], '🏃': ['act', 'w'], '📁': ['folder', 'g'], '📊': ['chart', 'g'], '⚙️': ['gear', 'g'], '🧪': ['flask', 'l'], '🆘': ['sos', 'r'], '⏳': ['clock', 'f'] };
  var SC = { m: '#16a34a', p: '#7c3aed', h: '#e11d48', f: '#ea580c', w: '#0284c7', a: '#2563eb', g: '#475569', l: '#0d9488', r: '#dc2626' };
  function ic(e, cls) { var L = get(), x = EM[e]; if (L.ico === 'emoji' || !x) return e; var col = L.sc || L.ico === 'bubble' ? SC[x[1]] : ''; return '<span class="ami' + (cls ? ' ' + cls : '') + '"' + (col ? ' style="--amc:' + col + '"' : '') + '><svg viewBox="0 0 24 24">' + P[x[0]] + '</svg></span>'; }
  function svg(n) { return '<svg viewBox="0 0 24 24" class="amsv">' + (P[n] || '') + '</svg>'; }
  var PRESETS = [
    { k: 'linistit', n: 'Liniștit', s: 'pastel, rotunjit', th: { c: '#8b5cf6', m: 'light', y: 'clean' }, l: { ff: 'rnd', rad: 'r', ico: 'emoji', bg: 'pastel', hl: 'tiles', sc: 0, sp: 'air', hc: 0, nb: 'float' }, pv: ['#f6f3ff', '#8b5cf6', '#fff', '#1e1b4b'] },
    { k: 'clasic', n: 'Clasic', s: 'alb, albastru', th: { c: '#2563eb', m: 'light', y: 'clean' }, l: { ff: 'std', rad: 'm', ico: 'line', bg: 'plain', hl: 'tiles', sc: 0, sp: 'norm', hc: 0, nb: 'float' }, pv: ['#f4f6fa', '#2563eb', '#fff', '#0f172a'] },
    { k: 'noapte', n: 'Noapte', s: 'întunecat', th: { c: '#8b5cf6', m: 'dark', y: 'clean' }, l: { ff: 'std', rad: 'r', ico: 'line', bg: 'aurora', hl: 'tiles', sc: 0, sp: 'norm', hc: 0, nb: 'float' }, pv: ['#0c0a14', '#a78bfa', '#1a1626', '#f4f3f8'] },
    { k: 'mare', n: 'Mare și clar', s: 'text mare, contrast', th: { c: '#1d4ed8', m: 'light', y: 'clean' }, l: { ff: 'liz', rad: 'm', ico: 'line', bg: 'plain', hl: 'list', sc: 0, sp: 'air', hc: 1, nb: 'full' }, big: 'xl', pv: ['#ffffff', '#1d4ed8', '#fff', '#000'] },
    { k: 'banca', n: 'Bancă', s: 'ca BT Pay', th: { c: '#6d28d9', m: 'light', y: 'clean' }, l: { ff: 'std', rad: 'r', ico: 'emoji', bg: 'grad', hl: 'tiles', sc: 0, sp: 'norm', hc: 0, nb: 'float' }, pv: ['#f3f0ff', '#6d28d9', '#fff', '#1e1b4b'] },
    { k: 'natura', n: 'Natură', s: 'verde, cald', th: { c: '#15803d', m: 'light', y: 'clean' }, l: { ff: 'rnd', rad: 'r', ico: 'bubble', bg: 'pastel', hl: 'list', sc: 1, sp: 'norm', hc: 0, nb: 'float' }, pv: ['#f5f3ea', '#15803d', '#fffdf7', '#1c1917'] }];
  function set(o) { var L = get(); for (var k in o) if (k in D) L[k] = o[k]; try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) { } all(); }
  function preset(k) { var p = PRESETS.filter(function (x) { return x.k === k; })[0]; if (!p) return; try { var L = {}; for (var x in D) L[x] = D[x]; for (var y in p.l) L[y] = p.l[y]; localStorage.setItem(K, JSON.stringify(L)); } catch (e) { } if (window.AMBig) { var PB = 'am-bigprev', pv = null; try { pv = localStorage.getItem(PB); } catch (e) { } if (p.big) { if (pv == null) try { localStorage.setItem(PB, AMBig.get()); } catch (e) { } AMBig.set(p.big); } else if (pv != null) { AMBig.set(pv); try { localStorage.removeItem(PB); } catch (e) { } } } if (window.AMTheme) AMTheme.set(p.th); else all(); }
  function cur() { var L = get(), T = window.AMTheme ? AMTheme.get() : {}; for (var i = 0; i < PRESETS.length; i++) { var p = PRESETS[i], ok = T.c && T.c.toLowerCase() === p.th.c && T.m === p.th.m; for (var k in p.l) if (L[k] !== p.l[k]) ok = false; if (ok) return p.k; } return ''; }
  function reset() { try { localStorage.removeItem(K); } catch (e) { } if (window.AMTheme) AMTheme.set({ m: 'light', y: 'clean' }); else all(); }
  window.AMLook = { get: get, set: set, def: D, presets: PRESETS, preset: preset, cur: cur, reset: reset, ic: ic, svg: svg, apply: ap };
  ap(document);
  addEventListener('storage', function (e) { if (e.key === K) ap(document); });
  /* ＋ din antetul Sănătății / Bugetului deschide același meniu de adăugare ca Acasă */
  if (window !== window.top) addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('header>.btn'); if (!b || !document.documentElement.classList.contains('emb')) return; e.preventDefault(); e.stopImmediatePropagation(); try { parent.postMessage({ agenda: 'dial' }, '*'); } catch (x) { } }, true);
})();
