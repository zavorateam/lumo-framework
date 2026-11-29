const EDITOR_CSS = ":host {display:block;width:100%;min-height:100vh;isolation:isolate;}\n\n  /* -------------------\n     Core Variables (Windows 10 Style)\n     ------------------- */\n  :host {\n    --font-stack: \"Segoe UI\", Tahoma, Geneva, Verdana, sans-serif;\n    \n    /* Dark Theme (Default) */\n    --win-bg: #111111;\n    --win-panel: #252526;\n    --win-panel-header: #2d2d30;\n    --win-border: #3e3e42;\n    --win-border-light: #555555;\n    \n    --win-text: #f1f1f1;\n    --win-text-muted: #9d9d9d;\n    \n    --win-accent: #0078d7; /* Win10 Blue */\n    --win-accent-hover: #1c97ea;\n    \n    --win-input-bg: #333337;\n    --win-input-border: #3e3e42;\n    --win-input-focus: #0078d7;\n    \n    --win-item-hover: #3e3e40;\n    --win-item-active: #0078d7;\n    \n    --radius: 0px; /* Sharp corners */\n    --shadow: 0 4px 16px rgba(0, 0, 0, 0.4);\n  }\n\n  :host([data-theme=\"light\"]) {\n    --win-bg: #e6e6e6;\n    --win-panel: #ffffff;\n    --win-panel-header: #f2f2f2;\n    --win-border: #cccccc;\n    --win-border-light: #a6a6a6;\n    \n    --win-text: #000000;\n    --win-text-muted: #666666;\n    \n    --win-input-bg: #ffffff;\n    --win-input-border: #7a7a7a;\n    --win-input-focus: #0078d7;\n    \n    --win-item-hover: #e5e5e5;\n    --win-item-active: #cce8ff;\n    \n    --shadow: 0 4px 16px rgba(0, 0, 0, 0.1);\n  }\n\n  /* -------------------\n     Reset & Base\n     ------------------- */\n  * { box-sizing: border-box; outline: none; -webkit-tap-highlight-color: transparent; }\n  :host {\n    margin: 0; padding: 0;\n    font-family: var(--font-stack);\n    background-color: var(--win-bg);\n    color: var(--win-text);\n    min-height: 100vh;\n    overflow-x: hidden;\n    transition: background-color 0.3s ease, color 0.3s ease;\n  }\n\n  /* -------------------\n     Background Ambient (Win10 Light Rays Effect)\n     ------------------- */\n  .ambient-light {\n    position: fixed; top: 0; left: 0; width: 100%; height: 100%;\n    z-index: -1; pointer-events: none; overflow: hidden;\n    background: var(--win-bg);\n  }\n  .ambient-light::before, .ambient-light::after {\n    content: ''; position: absolute;\n    width: 200%; height: 200%;\n    top: -50%; left: -50%;\n    background: conic-gradient(from 0deg at 50% 50%, transparent 0%, rgba(0, 120, 215, 0.08) 15%, transparent 30%, transparent 50%, rgba(0, 120, 215, 0.05) 65%, transparent 80%);\n    animation: spin 60s linear infinite;\n  }\n  .ambient-light::after {\n    animation-duration: 90s;\n    animation-direction: reverse;\n    background: conic-gradient(from 180deg at 50% 50%, transparent 0%, rgba(0, 120, 215, 0.06) 10%, transparent 20%);\n  }\n  @keyframes spin { 100% { transform: rotate(360deg); } }\n\n  /* -------------------\n     Windows 10 Scrollbars\n     ------------------- */\n  ::-webkit-scrollbar { width: 10px; height: 10px; }\n  ::-webkit-scrollbar-track { background: var(--win-bg); }\n  ::-webkit-scrollbar-thumb { background: #686868; border: 1px solid var(--win-bg); }\n  ::-webkit-scrollbar-thumb:hover { background: #9e9e9e; }\n  :host([data-theme=\"light\"]) ::-webkit-scrollbar-thumb { background: #c1c1c1; }\n  :host([data-theme=\"light\"]) ::-webkit-scrollbar-thumb:hover { background: #a8a8a8; }\n\n  /* -------------------\n     Layout (Original Restored: 1fr left, 450px right)\n     ------------------- */\n  .app-container {\n    max-width: 1800px;\n    margin: 0 auto;\n    padding: 20px;\n    display: grid;\n    grid-template-columns: 1fr 450px;\n    gap: 24px;\n    height: 100vh;\n    max-height: 100vh;\n  }\n\n  .col-right {\n    display: flex;\n    flex-direction: column;\n    gap: 16px;\n    height: 100%;\n    overflow: hidden; \n  }\n\n  /* Panels */\n  .panel {\n    background: var(--win-panel);\n    border: 1px solid var(--win-border);\n    border-radius: var(--radius);\n    box-shadow: var(--shadow);\n    display: flex; flex-direction: column;\n    overflow: hidden;\n    position: relative;\n  }\n\n  /* -------------------\n     Sidebar (List Area)\n     ------------------- */\n  .sidebar {\n    display: flex; flex-direction: column;\n    height: 100%;\n    overflow: hidden;\n  }\n\n  header {\n    display: flex; align-items: center; justify-content: space-between;\n    padding-bottom: 20px;\n  }\n\n  .logo-area { display: flex; align-items: center; gap: 12px; }\n  .logo-icon {\n    width: 40px; height: 40px;\n    background: var(--win-accent);\n    display: flex; align-items: center; justify-content: center;\n    color: white; font-weight: bold; font-size: 20px;\n  }\n  h1 { font-size: 18px; margin: 0; font-weight: 400; line-height: 1.2; }\n  .subtitle { font-size: 12px; color: var(--win-text-muted); margin: 0; }\n\n  /* Toggles */\n  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }\n  .toggle-switch {\n    display: flex;\n    border: 1px solid var(--win-border);\n    background: var(--win-input-bg);\n  }\n  .toggle-opt {\n    padding: 4px 10px; font-size: 12px; cursor: pointer;\n    color: var(--win-text-muted); transition: all 0.1s;\n  }\n  .toggle-opt:hover { background: var(--win-item-hover); color: var(--win-text); }\n  .toggle-opt.active { background: var(--win-accent); color: #fff; }\n\n  /* List Container */\n  .list-wrapper { flex: 1; display: flex; flex-direction: column; overflow: hidden; }\n  .list-container {\n    flex: 1; overflow-y: auto; padding: 12px;\n    display: grid;\n    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));\n    gap: 12px; align-content: start;\n  }\n\n  /* Episode Item */\n  .ep-item {\n    display: flex; gap: 12px; padding: 10px;\n    background: var(--win-input-bg);\n    border: 1px solid var(--win-border);\n    cursor: pointer; transition: background 0.1s;\n    height: 100%;\n  }\n  .ep-item:hover { background: var(--win-item-hover); }\n  .ep-item.active {\n    background: var(--win-item-active);\n    border-color: var(--win-accent);\n    color: :host([data-theme=\"light\"]) ? #000 : #fff;\n  }\n  :host([data-theme=\"light\"]) .ep-item.active { color: #000; border-left: 4px solid var(--win-accent); }\n  :host([data-theme=\"dark\"]) .ep-item.active { border-left: 4px solid #fff; }\n\n  .ep-thumb {\n    width: 80px; height: 56px;\n    background: #000; object-fit: cover; flex-shrink: 0;\n    border: 1px solid var(--win-border);\n  }\n  .ep-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }\n  .ep-title { font-weight: 600; font-size: 14px; margin-bottom: 4px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n  .ep-desc { font-size: 12px; color: var(--win-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n  .ep-item.active .ep-desc { color: inherit; opacity: 0.8; }\n\n  #btn-add-wrapper { padding: 16px; border-top: 1px solid var(--win-border); flex-shrink: 0; background: var(--win-panel-header); }\n\n  /* -------------------\n     Controls Panel (Slide-up logic restored)\n     ------------------- */\n/* -------------------\n     Controls Panel (Slide-up logic restored)\n     ------------------- */\n  .controls-panel {\n    flex-shrink: 0; \n    padding: 8px 12px; /* Уменьшили отступы панели (было 16px) */\n    display: flex; flex-wrap: wrap; gap: 8px;\n    align-items: center; justify-content: space-between;\n    transition: all 0.3s ease-in-out;\n    transform: translateY(0);\n    z-index: 10;\n  }\n  .controls-panel.collapsed {\n    max-height: 0; padding-top: 0; padding-bottom: 0; opacity: 0;\n    transform: translateY(-100%); \n    margin-bottom: -16px; \n    border: none; pointer-events: none;\n  }\n\n  /* Делаем кнопки внутри этой панели меньше */\n  .controls-panel .btn {\n    padding: 5px 10px;\n    font-size: 12px;\n  }\n\n  .tool-toggle {\n    width: 26px; height: 26px; /* Уменьшили иконку скрытия панели (было 32px) */\n    display: flex; align-items: center; justify-content: center;\n    cursor: pointer; color: var(--win-text);\n    background: transparent; border: 1px solid transparent;\n    transition: all 0.1s;\n  }\n  .tool-toggle:hover { background: var(--win-item-hover); border-color: var(--win-border-light); }\n  .tool-toggle.active { background: var(--win-accent); color: white; border-color: var(--win-accent); }\n  \n  /* Делаем саму SVG иконку чуть меньше для баланса */\n  .tool-toggle svg { width: 14px; height: 14px; transform-origin: center; transition: transform 0.3s; }\n  .tool-toggle.active svg { transform: rotate(180deg); }\n\n  /* -------------------\n     Editor Area\n     ------------------- */\n  .editor-panel { flex: 1; min-height: 0; padding: 0; display: flex; flex-direction: column; }\n  .editor-scroll { flex: 1; overflow-y: auto; padding: 24px; display: none; /* hidden by default */ }\n  \n  .editor-header {\n    display: flex; justify-content: space-between; align-items: center;\n    padding: 16px 24px; border-bottom: 1px solid var(--win-border);\n    background: var(--win-panel-header); flex-shrink: 0;\n  }\n  .editor-title { font-size: 16px; font-weight: 600; }\n\n  /* Empty State */\n  .empty-state {\n    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;\n    color: var(--win-text-muted); text-align: center; padding: 40px;\n  }\n\n  /* Form Grid */\n  .form-grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 12px; }\n  .col-12 { grid-column: span 12; }\n  .col-6 { grid-column: span 6; }\n  .col-4 { grid-column: span 4; }\n  .col-8 { grid-column: span 8; }\n\n  label {\n    display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;\n    color: var(--win-text-muted); margin-bottom: 4px; font-weight: 600;\n  }\n  \n  input, textarea, select {\n    width: 100%;\n    background: var(--win-input-bg);\n    border: 1px solid var(--win-input-border);\n    color: var(--win-text);\n    padding: 8px 12px;\n    font-family: inherit; font-size: 13px;\n    transition: border-color 0.1s;\n  }\n  input:hover, textarea:hover { border-color: var(--win-border-light); }\n  input:focus, textarea:focus { border-color: var(--win-accent); background: var(--win-input-bg); }\n  textarea { min-height: 80px; resize: vertical; }\n\n  .section-label {\n    grid-column: span 12; margin-top: 16px; margin-bottom: 4px;\n    font-size: 13px; font-weight: bold; color: var(--win-accent);\n    display: flex; align-items: center; gap: 8px;\n  }\n  .section-label::after { content:''; flex:1; height:1px; background: var(--win-border); }\n\n  /* Buttons */\n  .btn {\n    border: 1px solid var(--win-border-light); \n    background: var(--win-input-bg);\n    color: var(--win-text);\n    padding: 8px 14px; \n    cursor: pointer; font-size: 13px;\n    transition: background 0.1s, border-color 0.1s;\n    display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;\n  }\n  .btn:hover { background: var(--win-item-hover); }\n  .btn:active { background: var(--win-border); }\n  \n  .btn.primary { background: var(--win-accent); color: white; border-color: var(--win-accent); }\n  .btn.primary:hover { background: var(--win-accent-hover); border-color: var(--win-accent-hover); }\n\n  .btn.danger { background: transparent; border-color: #e81123; color: #ff6b6b; }\n  .btn.danger:hover { background: #e81123; color: white; border-color: #e81123; }\n\n  .btn-group { display: flex; gap: 8px; }\n\n  /* Radio Buttons */\n  .radio-group {\n    display: flex; border: 1px solid var(--win-input-border);\n  }\n  .custom-radio { position: absolute; opacity: 0; width: 0; height: 0; }\n  .radio-group label {\n    flex: 1; text-align: center; padding: 6px 10px; font-size: 12px;\n    color: var(--win-text); background: var(--win-input-bg);\n    cursor: pointer; margin-bottom: 0; border-right: 1px solid var(--win-input-border);\n    text-transform: none; font-weight: 400; letter-spacing: normal;\n  }\n  .radio-group label:last-child { border-right: none; }\n  .radio-group label:hover { background: var(--win-item-hover); }\n  .custom-radio:checked + label { background: var(--win-accent); color: white; }\n\n  /* Status Bar */\n  .status-bar {\n    position: fixed; bottom: 0; left: 0; right: 0;\n    background: var(--win-accent); color: white;\n    padding: 6px 20px; font-size: 12px;\n    display: flex; align-items: center; gap: 8px;\n    z-index: 100; transform: translateY(100%); transition: transform 0.2s;\n  }\n  .status-bar.visible { transform: translateY(0); }\n\n  /* Mobile Response */\n  @media (max-width: 900px) {\n    .app-container { grid-template-columns: 1fr; padding: 10px; height: auto; min-height: 100vh; display: block; }\n    .col-right { height: auto; margin-top: 20px; }\n    .sidebar { height: auto; max-height: 60vh; margin-bottom: 0; }\n    .list-wrapper { max-height: 50vh; }\n    .list-container { max-height: 40vh; display: block; } \n    .ep-item { margin-bottom: 8px; height: auto; }\n    .editor-panel { min-height: 70vh; }\n    .controls-panel.collapsed { max-height: none !important; opacity: 1 !important; transform: none !important; margin-bottom: 16px; border: 1px solid var(--win-border); pointer-events: auto;}\n    .tool-toggle { display: none; }\n    .ambient-light { display: none; } /* Better perf on mobile */\n  }\n";
const EDITOR_MARKUP = "<div class=\"ambient-light\"></div>\n\n<div class=\"app-container\">\n  \n  <!-- LEFT: Sidebar (LIST) -->\n  <aside class=\"sidebar\">\n    <header>\n      <div class=\"logo-area\">\n        <div class=\"logo-icon\">TE</div>\n        <div>\n          <h1 id=\"ui-title\">Timeline Editor Pro</h1>\n          <p class=\"subtitle\" id=\"ui-sub\">Управление базой фильмов</p>\n        </div>\n      </div>\n      \n      <!-- View Controls -->\n      <div class=\"toolbar\">\n        <div class=\"toggle-switch\">\n          <div class=\"toggle-opt active\" id=\"lang-ru\">RU</div>\n          <div class=\"toggle-opt\" id=\"lang-en\">EN</div>\n        </div>\n        <div class=\"toggle-switch\">\n          <div class=\"toggle-opt active\" id=\"theme-dark\">Dark</div>\n          <div class=\"toggle-opt\" id=\"theme-light\">Light</div>\n        </div>\n      </div>\n    </header>\n\n    <div class=\"list-wrapper panel\">\n        <div class=\"list-container\" id=\"list-container\">\n            <!-- List items injected here -->\n        </div>\n        <div id=\"btn-add-wrapper\">\n            <button id=\"btn-add\" class=\"btn primary\" style=\"width:100%; justify-content: center;\">+ Новый Эпизод</button>\n        </div>\n    </div>\n  </aside>\n\n  <!-- RIGHT: Editor Column (Fixed 450px) -->\n  <div class=\"col-right\">\n    \n    <!-- Controls Panel (Collapsible) -->\n    <div class=\"panel controls-panel\" id=\"controls-panel\">\n      <div style=\"display: flex; justify-content: space-between; align-items: center; width: 100%;\">\n          <div class=\"btn-group\">\n            <button id=\"btn-load\" class=\"btn\">Load Cloud</button>\n            <button id=\"btn-save\" class=\"btn primary\">Save Cloud</button>\n          </div>\n          <div class=\"btn-group\">\n            <button id=\"btn-import\" class=\"btn\">Import</button>\n            <button id=\"btn-export\" class=\"btn primary\">Export</button>\n          </div>\n          <div class=\"tool-toggle active\" id=\"toggle-controls\" title=\"Toggle Controls\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m7 15 5 5 5-5\"/><path d=\"m7 9 5-5 5 5\"/></svg>\n          </div>\n      </div>\n    </div>\n\n    <!-- Main Editor -->\n    <main class=\"panel editor-panel\" id=\"editor-view\">\n      \n      <div class=\"editor-header\">\n        <div class=\"editor-title\" id=\"lbl-editor\">Редактор</div>\n        <div class=\"btn-group\" id=\"editor-actions\" style=\"display:none;\">\n          <button id=\"btn-dup\" class=\"btn\">Dup</button>\n          <button id=\"btn-del\" class=\"btn danger\">Del</button>\n        </div>\n      </div>\n\n      <!-- Empty State -->\n      <div class=\"empty-state\" id=\"empty-state\">\n        <svg width=\"48\" height=\"48\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" style=\"margin-bottom: 16px; opacity: 0.5;\">\n          <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" ry=\"2\"></rect>\n          <line x1=\"3\" y1=\"9\" x2=\"21\" y2=\"9\"></line>\n          <line x1=\"9\" y1=\"21\" x2=\"9\" y2=\"9\"></line>\n        </svg>\n        <span id=\"lbl-empty\">Элемент не выбран. Выберите карточку слева или создайте новую.</span>\n      </div>\n\n      <!-- Editor Form -->\n      <div class=\"editor-scroll\" id=\"editor-inner\">\n        <div id=\"form-container\" class=\"form-grid\">\n          \n          <!-- Meta Section -->\n          <div class=\"section-label\" id=\"sec-date\">Дата и Мета</div>\n          <div class=\"col-4\">\n            <label id=\"lbl-year\">Год</label>\n            <input type=\"number\" id=\"inp-year\" placeholder=\"2023\">\n          </div>\n          <div class=\"col-4\">\n            <label id=\"lbl-month\">Месяц</label>\n            <input type=\"number\" id=\"inp-month\" placeholder=\"1-12\">\n          </div>\n          <div class=\"col-4\">\n            <label id=\"lbl-week\">Неделя</label>\n            <input type=\"number\" id=\"inp-week\" placeholder=\"1-52\">\n          </div>\n\n          <div class=\"col-4\">\n            <label id=\"lbl-rating\">Рейтинг (0-10)</label>\n            <input type=\"number\" id=\"inp-rating\" placeholder=\"7.5\" step=\"0.1\" min=\"0\" max=\"10\">\n          </div>\n          <div class=\"col-8\"></div>\n\n          <div class=\"col-6\">\n            <label id=\"lbl-production-group\">Производство</label>\n            <div class=\"radio-group\" id=\"production-group\">\n              <input type=\"radio\" id=\"prod-domestic\" name=\"production\" value=\"domestic\" class=\"custom-radio\">\n              <label for=\"prod-domestic\" id=\"lbl-prod-domestic\">Отечеств.</label>\n              <input type=\"radio\" id=\"prod-foreign\" name=\"production\" value=\"foreign\" class=\"custom-radio\">\n              <label for=\"prod-foreign\" id=\"lbl-prod-foreign\">Заруб.</label>\n            </div>\n          </div>\n          \n          <div class=\"col-6\">\n            <label id=\"lbl-media-group\">Тип Контента</label>\n            <div class=\"radio-group\" id=\"media-group\">\n              <input type=\"radio\" id=\"type-movie\" name=\"media_type\" value=\"movie\" class=\"custom-radio\">\n              <label for=\"type-movie\" id=\"lbl-type-movie\">Фильм</label>\n              <input type=\"radio\" id=\"type-series\" name=\"media_type\" value=\"series\" class=\"custom-radio\">\n              <label for=\"type-series\" id=\"lbl-type-series\">Сериал</label>\n            </div>\n          </div>\n\n          <div class=\"col-4\">\n            <label id=\"lbl-length\">Длина (Дни)</label>\n            <input type=\"number\" id=\"inp-length\" placeholder=\"1-1000\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-authors\">Авторы</label>\n            <input type=\"text\" id=\"inp-authors\" placeholder=\"Сценаристы\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-actors\">Актеры</label>\n            <input type=\"text\" id=\"inp-actors\" placeholder=\"Главные роли\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-director\">Режиссер</label>\n            <input type=\"text\" id=\"inp-director\" placeholder=\"Имя режиссера\">\n          </div>\n\n          <!-- Content RU Section -->\n          <div class=\"section-label\" id=\"sec-ru\">Контент (RU)</div>\n          <div class=\"col-12\">\n            <label id=\"lbl-title\">Заголовок (RU)</label>\n            <input type=\"text\" id=\"inp-title\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-desc\">Описание (RU)</label>\n            <textarea id=\"inp-desc\"></textarea>\n          </div>\n\n          <!-- Content EN Section -->\n          <div class=\"section-label\" id=\"sec-en\">Контент (EN)</div>\n          <div class=\"col-12\">\n            <label id=\"lbl-title-en\">Title (EN)</label>\n            <input type=\"text\" id=\"inp-title-en\" placeholder=\"English Title\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-desc-en\">Description (EN)</label>\n            <textarea id=\"inp-desc-en\" placeholder=\"English description text...\"></textarea>\n          </div>\n\n          <!-- Media Section -->\n          <div class=\"section-label\" id=\"sec-media\">Медиа и Ссылки</div>\n          <div class=\"col-6\">\n            <label id=\"lbl-preview\">Превью (URL)</label>\n            <input type=\"text\" id=\"inp-preview\">\n          </div>\n          <div class=\"col-6\">\n            <label id=\"lbl-video\">Видео (Ссылка)</label>\n            <input type=\"text\" id=\"inp-video\">\n          </div>\n          <div class=\"col-12\">\n            <label id=\"lbl-history\">Источник (Ссылка)</label>\n            <input type=\"text\" id=\"inp-history\">\n          </div>\n\n          <!-- Custom Fields -->\n          <div class=\"section-label\" id=\"sec-custom\">Доп. поля</div>\n          <div class=\"col-6\">\n            <label id=\"lbl-f1\">Поле 1</label>\n            <input type=\"text\" id=\"inp-f1\">\n          </div>\n          <div class=\"col-6\">\n            <label id=\"lbl-f2\">Поле 2</label>\n            <input type=\"text\" id=\"inp-f2\">\n          </div>\n\n        </div>\n      </div>\n    </main>\n  </div>\n</div>\n\n<!-- Status Toast -->\n<div id=\"status-toast\" class=\"status-bar\">\n  <span id=\"status-text\">Ready</span>\n</div>\n\n<!-- Hidden File Input -->\n<input type=\"file\" id=\"file-input\" style=\"display:none\" accept=\".json,.xlsx,.xls\">";

export default Object.freeze({
  apiVersion: 1,
  root: "section",
  props: {},
  events: {},
  create(context) {
    const root = document.createElement("section");
    root.className = "lumo-timeline-editor";
    root.dataset.theme = "dark";
    const shadow = root.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = EDITOR_CSS;
    const template = document.createElement("template");
    template.innerHTML = EDITOR_MARKUP;
    shadow.append(style, template.content.cloneNode(true));
    const scope = shadow;
    localStorage.removeItem("tl_gist_token");

    let destroyed = false;
    let gistToken = null;
    const pendingTimers = new Set();
    const pendingFrames = new Set();
    const activeReaders = new Set();
    const objectUrls = new Set();
    const teardownController = new AbortController();
    function schedule(callback, delay = 0) { const timer = window.setTimeout(() => { pendingTimers.delete(timer); if (!destroyed) callback(); }, delay); pendingTimers.add(timer); return timer; }
    function scheduleFrame(callback) { const frame = window.requestAnimationFrame((time) => { pendingFrames.delete(frame); if (!destroyed) callback(time); }); pendingFrames.add(frame); return frame; }
    function createFileReader() { const reader = new FileReader(); activeReaders.add(reader); reader.addEventListener('loadend', () => activeReaders.delete(reader), { once: true }); return reader; }
    function createObjectURL(blob) { const url = URL.createObjectURL(blob); objectUrls.add(url); return url; }
    async function fetchWithSignal(input, init = {}) { const controller = new AbortController(); const abort = () => controller.abort(teardownController.signal.reason); teardownController.signal.addEventListener('abort', abort, { once: true }); try { return await fetch(input, { ...init, signal: controller.signal }); } finally { teardownController.signal.removeEventListener('abort', abort); } }
    function requestGistToken() { if (gistToken) return gistToken; const value = prompt('Enter GitHub Personal Access Token (gist scope). It will stay in memory only.'); if (typeof value !== 'string' || !value.trim()) return null; gistToken = value.trim(); return gistToken; }
    function destroyResources() { if (destroyed) return; destroyed = true; teardownController.abort(); for (const timer of pendingTimers) window.clearTimeout(timer); for (const frame of pendingFrames) window.cancelAnimationFrame(frame); for (const reader of activeReaders) { try { reader.abort(); } catch {} } for (const url of objectUrls) URL.revokeObjectURL(url); pendingTimers.clear(); pendingFrames.clear(); activeReaders.clear(); objectUrls.clear(); gistToken = null; }



/* -------------------------------------------
   Configuration & State
   ------------------------------------------- */
const CONFIG = {
  gistIdDefault: 'b973e400c1b9bea04411240195566b68', 
  fileName: 'timeline-data.json'
};

const STATE = {
  data: [],
  selectedIdx: -1,
  locale: 'ru',
  theme: 'dark',
  isControlsCollapsed: false
};

const UI = {
  ru: {
    title: 'Редактор Timeline Pro', sub: 'Управление базой фильмов',
    load: 'Загрузить', save: 'Сохранить', import: 'Импорт (.xlsx, .json)', export: 'Экспорт',
    add: '+ Новый Эпизод', editor: 'Редактор', empty: 'Элемент не выбран. Выберите карточку слева или создайте новую.',
    btnDup: 'Копировать', btnDel: 'Удалить',
    lblYear:'Год', lblMonth:'Месяц', lblWeek:'Неделя',
    lblTitle:'Заголовок (RU)', lblDesc:'Описание (RU)',
    lblTitleEn:'Заголовок (EN)', lblDescEn:'Описание (EN)',
    lblPreview:'Превью (URL)', lblVideo:'Видео (Ссылка)', lblHistory:'Источник (Ссылка)',
    lblLength: 'Длина (Дни)', lblAuthors: 'Авторы', lblActors: 'Актеры', lblDirector: 'Режиссер',
    lblRating: 'Рейтинг (0-10)',
    lblProductionGroup: 'Производство', lblProdDomestic: 'Отечеств.', lblProdForeign: 'Заруб.',
    lblMediaGroup: 'Тип Контента', lblTypeMovie: 'Фильм', lblTypeSeries: 'Сериал',
    lblF1: 'Текст 1', lblF2: 'Текст 2',
    secDate: 'Дата и Мета', secRu: 'Контент (RU - Основной)', secEn: 'Контент (EN - Перевод)', secMedia: 'Медиа и Ссылки', secCustom: 'Доп. поля',
    msgSaved: 'Сохранено!', msgErr: 'Ошибка', msgLoad: 'Данные загружены', msgImportSuccess: 'Импортировано: {count} записей', msgNoData: 'Список пуст'
  },
  en: {
    title: 'Timeline Editor Pro', sub: 'Movie Database Manager',
    load: 'Load Cloud', save: 'Save Cloud', import: 'Import (.xlsx, .json)', export: 'Export',
    add: '+ New Episode', editor: 'Editor', empty: 'No item selected. Select a card on the left or create a new one.',
    btnDup: 'Duplicate', btnDel: 'Delete',
    lblYear:'Year', lblMonth:'Month', lblWeek:'Week',
    lblTitle:'Title (RU)', lblDesc:'Description (RU)',
    lblTitleEn:'Title (EN)', lblDescEn:'Description (EN)',
    lblPreview:'Preview (URL)', lblVideo:'Video (Link)', lblHistory:'History (Link)',
    lblLength: 'Length (Days)', lblAuthors: 'Authors', lblActors: 'Actors', lblDirector: 'Director',
    lblRating: 'Rating (0-10)',
    lblProductionGroup: 'Production Type', lblProdDomestic: 'Domestic', lblProdForeign: 'Foreign',
    lblMediaGroup: 'Media Type', lblTypeMovie: 'Movie', lblTypeSeries: 'Series',
    lblF1: 'Field 1', lblF2: 'Field 2',
    secDate: 'Date & Meta', secRu: 'Content (RU - Default)', secEn: 'Content (EN - International)', secMedia: 'Media & Links', secCustom: 'Custom Fields',
    msgSaved: 'Saved Successfully!', msgErr: 'Error', msgLoad: 'Data Loaded', msgImportSuccess: 'Imported: {count} records', msgNoData: 'List is empty'
  }
};

/* -------------------------------------------
   Core Logic
   ------------------------------------------- */
function initializeEditor() {
  const savedTheme = localStorage.getItem('tl_theme') || 'dark';
  setTheme(savedTheme);

  const savedLang = localStorage.getItem('tl_lang') || 'ru';
  setLang(savedLang);

  bindEvents();
  renderList();
  setEditorVisible(false); // Make sure empty state is shown initially
}

function bindEvents() {
  scope.getElementById('theme-dark').onclick = () => setTheme('dark');
  scope.getElementById('theme-light').onclick = () => setTheme('light');
  scope.getElementById('lang-ru').onclick = () => setLang('ru');
  scope.getElementById('lang-en').onclick = () => setLang('en');

  scope.getElementById('btn-add').onclick = addEpisode;
  scope.getElementById('btn-del').onclick = deleteEpisode;
  scope.getElementById('btn-dup').onclick = duplicateEpisode;
  
  scope.getElementById('btn-export').onclick = exportData;
  scope.getElementById('btn-import').onclick = () => scope.getElementById('file-input').click();
  scope.getElementById('file-input').onchange = handleFileUpload;

  scope.getElementById('btn-load').onclick = loadFromGist;
  scope.getElementById('btn-save').onclick = saveToGist;
  
  scope.getElementById('toggle-controls').onclick = toggleControlsPanel;

  const inputs = scope.querySelectorAll('input[type="text"], input[type="number"], textarea');
  inputs.forEach(el => { el.addEventListener('input', updateStateFromForm); });
  
  const radios = scope.querySelectorAll('input[type="radio"]');
  radios.forEach(el => { el.addEventListener('change', updateStateFromForm); });
}

/* -------------------------------------------
   UI & Localization Functions
   ------------------------------------------- */
function toggleControlsPanel() {
  STATE.isControlsCollapsed = !STATE.isControlsCollapsed;
  const panel = scope.getElementById('controls-panel');
  const toggleBtn = scope.getElementById('toggle-controls');
  let handle = scope.querySelector('.toggle-controls-handle');

  if (STATE.isControlsCollapsed) {
    panel.classList.add('collapsed');
    toggleBtn.classList.add('active');

    if (!handle) {
      handle = document.createElement('button');
      handle.className = 'toggle-controls-handle';
      handle.style.cssText = `
        color:var(--win-text-muted); position:fixed; top:-30px; right:15em;
        transform:translate(-50%,-50%); margin-top:8px; z-index:9999;
        width:40px; height:40px; display:flex; align-items:center; justify-content:center;
        background:var(--win-panel); border:1px solid var(--win-border);
        box-shadow:0 4px 12px rgba(0,0,0,0.3); cursor:pointer; opacity:0;
        transition:transform .22s ease, opacity .18s ease; border-radius:0;
      `;
      handle.textContent = "⌄";
      handle.addEventListener('click', (ev) => { ev.stopPropagation(); toggleControlsPanel(); });
      scope.appendChild(handle);
      scheduleFrame(() => {
        handle.style.transform = 'translate(-50%, 10px)';
        handle.style.opacity = '1';
      });
    } else {
      handle.style.transform = 'translate(-50%, 10px)';
      handle.style.opacity = '1';
    }
  } else {
    panel.classList.remove('collapsed');
    toggleBtn.classList.remove('active');
    if (handle) {
      handle.style.opacity = '0';
      handle.style.transform = 'translate(-50%,-50%)';
      schedule(() => { if (handle && handle.parentNode) handle.parentNode.removeChild(handle); }, 220);
    }
  }
}

function setTheme(t) {
  STATE.theme = t;
  root.dataset.theme = t;
  localStorage.setItem('tl_theme', t);
  scope.getElementById('theme-dark').className = `toggle-opt ${t==='dark'?'active':''}`;
  scope.getElementById('theme-light').className = `toggle-opt ${t==='light'?'active':''}`;
}

function setLang(l) {
  STATE.locale = l;
  localStorage.setItem('tl_lang', l);
  scope.getElementById('lang-ru').className = `toggle-opt ${l==='ru'?'active':''}`;
  scope.getElementById('lang-en').className = `toggle-opt ${l==='en'?'active':''}`;
  
  const dict = UI[l];
  scope.getElementById('ui-title').innerText = dict.title;
  scope.getElementById('ui-sub').innerText = dict.sub;
  scope.getElementById('btn-load').innerText = dict.load;
  scope.getElementById('btn-save').innerText = dict.save;
  scope.getElementById('btn-import').innerText = dict.import;
  scope.getElementById('btn-export').innerText = dict.export;
  scope.getElementById('btn-add').innerText = dict.add;
  scope.getElementById('lbl-editor').innerText = dict.editor;
  scope.getElementById('lbl-empty').innerText = dict.empty;
  scope.getElementById('btn-dup').innerText = dict.btnDup;
  scope.getElementById('btn-del').innerText = dict.btnDel;
  
  scope.getElementById('lbl-year').innerText = dict.lblYear;
  scope.getElementById('lbl-month').innerText = dict.lblMonth;
  scope.getElementById('lbl-week').innerText = dict.lblWeek;
  scope.getElementById('lbl-title').innerText = dict.lblTitle;
  scope.getElementById('lbl-desc').innerText = dict.lblDesc;
  scope.getElementById('lbl-title-en').innerText = dict.lblTitleEn;
  scope.getElementById('lbl-desc-en').innerText = dict.lblDescEn;
  scope.getElementById('lbl-preview').innerText = dict.lblPreview;
  scope.getElementById('lbl-video').innerText = dict.lblVideo;
  scope.getElementById('lbl-history').innerText = dict.lblHistory;
  
  scope.getElementById('lbl-length').innerText = dict.lblLength;
  scope.getElementById('lbl-authors').innerText = dict.lblAuthors;
  scope.getElementById('lbl-actors').innerText = dict.lblActors;
  scope.getElementById('lbl-director').innerText = dict.lblDirector;
  scope.getElementById('lbl-rating').innerText = dict.lblRating;
  
  scope.getElementById('lbl-production-group').innerText = dict.lblProductionGroup;
  scope.getElementById('lbl-prod-domestic').innerText = dict.lblProdDomestic;
  scope.getElementById('lbl-prod-foreign').innerText = dict.lblProdForeign;
  scope.getElementById('lbl-media-group').innerText = dict.lblMediaGroup;
  scope.getElementById('lbl-type-movie').innerText = dict.lblTypeMovie;
  scope.getElementById('lbl-type-series').innerText = dict.lblTypeSeries;
  
  scope.getElementById('lbl-f1').innerText = dict.lblF1;
  scope.getElementById('lbl-f2').innerText = dict.lblF2;

  scope.getElementById('sec-date').innerText = dict.secDate;
  scope.getElementById('sec-ru').innerText = dict.secRu;
  scope.getElementById('sec-en').innerText = dict.secEn;
  scope.getElementById('sec-media').innerText = dict.secMedia;
  scope.getElementById('sec-custom').innerText = dict.secCustom;

  renderList();
}

function showStatus(text, type='neutral') {
  if (destroyed) return;
  const el = scope.getElementById('status-toast');
  const txt = scope.getElementById('status-text');
  txt.innerText = text;
  el.className = 'status-bar visible';
  
  if(type === 'error') el.style.background = '#e81123';
  else if(type === 'success') el.style.background = '#107c10';
  else el.style.background = '#0078d7';

  schedule(() => { el.className = 'status-bar'; }, 4000);
}

function setEditorVisible(isVisible) {
  scope.getElementById('editor-inner').style.display = isVisible ? 'block' : 'none';
  scope.getElementById('editor-actions').style.display = isVisible ? 'flex' : 'none';
  scope.getElementById('empty-state').style.display = isVisible ? 'none' : 'flex';
}

/* -------------------------------------------
   Data Logic
   ------------------------------------------- */
function renderList() {
  const container = scope.getElementById('list-container');
  container.replaceChildren();
  
  if(STATE.data.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-list-message";
    empty.textContent = UI[STATE.locale].msgNoData;
    container.append(empty);
    setEditorVisible(false);
    return;
  }

  STATE.data.forEach((ep, idx) => {
    const div = document.createElement('div');
    div.className = `ep-item ${idx === STATE.selectedIdx ? 'active' : ''}`;
    div.id = `ep-item-${idx}`;
    div.onclick = () => selectEpisode(idx);
    
    let displayTitle = ep.title || 'Без названия';
    let displayDesc = ep.description || '';
    if(STATE.locale === 'en' && ep.title_en) {
      displayTitle = ep.title_en;
      displayDesc = ep.description_en || displayDesc;
    }

    const image = document.createElement("img");
    image.className = "ep-thumb";
    image.alt = "";
    image.loading = "lazy";
    const previewUrl = safeMediaUrl(ep.preview);
    if (previewUrl) image.src = previewUrl;
    else image.classList.add("placeholder");
    image.addEventListener("error", () => {
      image.removeAttribute("src");
      image.classList.add("placeholder");
    }, { once: true });
    const info = document.createElement("div");
    info.className = "ep-info";
    const title = document.createElement("div");
    title.className = "ep-title";
    title.title = String(displayTitle);
    title.textContent = String(displayTitle);
    const description = document.createElement("div");
    description.className = "ep-desc";
    description.textContent = String(displayDesc);
    info.append(title, description);
    div.append(image, info);
    container.appendChild(div);
  });
}

function selectEpisode(idx) {
  STATE.selectedIdx = idx;
  renderList();
  
  const ep = STATE.data[idx];
  if(!ep) {
    setEditorVisible(false);
    return;
  }

  setEditorVisible(true);

  scope.getElementById('inp-year').value = ep.year ?? '';
  scope.getElementById('inp-month').value = ep.month ?? '';
  scope.getElementById('inp-week').value = ep.week ?? '';
  scope.getElementById('inp-length').value = ep.length ?? '';
  scope.getElementById('inp-authors').value = ep.authors ?? '';
  scope.getElementById('inp-actors').value = ep.actors ?? '';
  scope.getElementById('inp-director').value = ep.director ?? '';
  scope.getElementById('inp-rating').value = ep.rating ?? '';
  
  scope.getElementById('inp-title').value = ep.title ?? '';
  scope.getElementById('inp-desc').value = ep.description ?? '';
  scope.getElementById('inp-title-en').value = ep.title_en ?? '';
  scope.getElementById('inp-desc-en').value = ep.description_en ?? '';
  
  scope.getElementById('inp-preview').value = ep.preview ?? '';
  scope.getElementById('inp-video').value = ep.video_link ?? ep.video ?? '';
  scope.getElementById('inp-history').value = ep.history_link ?? ep.history ?? '';
  scope.getElementById('inp-f1').value = ep.field1 ?? '';
  scope.getElementById('inp-f2').value = ep.field2 ?? '';

  const prodVal = ep.production || 'domestic';
  const prodRadio = [...scope.querySelectorAll('input[name="production"]')].find((item) => item.value === prodVal);
  if(prodRadio) prodRadio.checked = true;

  const mediaVal = ep.media_type || 'movie';
  const mediaRadio = [...scope.querySelectorAll('input[name="media_type"]')].find((item) => item.value === mediaVal);
  if(mediaRadio) mediaRadio.checked = true;

  if(window.innerWidth < 900) {
    scope.getElementById('editor-view').scrollIntoView({behavior: 'smooth'});
  }
}

function updateStateFromForm() {
  if(STATE.selectedIdx === -1) return;
  const ep = STATE.data[STATE.selectedIdx];
  
  ep.year = parseInt(scope.getElementById('inp-year').value) || null;
  ep.month = parseInt(scope.getElementById('inp-month').value) || null;
  ep.week = parseInt(scope.getElementById('inp-week').value) || null;
  ep.length = parseInt(scope.getElementById('inp-length').value) || null;
  ep.rating = parseFloat(scope.getElementById('inp-rating').value) || null;
  
  ep.authors = scope.getElementById('inp-authors').value;
  ep.actors = scope.getElementById('inp-actors').value;
  ep.director = scope.getElementById('inp-director').value;
  
  ep.production = scope.querySelector('input[name="production"]:checked')?.value || 'domestic';
  ep.media_type = scope.querySelector('input[name="media_type"]:checked')?.value || 'movie';

  ep.title = scope.getElementById('inp-title').value;
  ep.description = scope.getElementById('inp-desc').value;
  ep.title_en = scope.getElementById('inp-title-en').value;
  ep.description_en = scope.getElementById('inp-desc-en').value;
  
  ep.preview = scope.getElementById('inp-preview').value;
  ep.video_link = scope.getElementById('inp-video').value;
  ep.history_link = scope.getElementById('inp-history').value;
  ep.field1 = scope.getElementById('inp-f1').value;
  ep.field2 = scope.getElementById('inp-f2').value;

  renderList();
}

function addEpisode() {
  const newEp = {
    title: STATE.locale === 'ru' ? 'Новая запись' : 'New Record',
    title_en: '',
    year: new Date().getFullYear(),
    month: 1, week: null, length: 0,
    authors: '', actors: '', director: '', rating: 0,
    production: 'domestic', media_type: 'movie',
    description: '', description_en: '',
    preview: '', video_link: '', history_link: '',
    field1: '', field2: ''
  };
  STATE.data.push(newEp);
  
  const newIdx = STATE.data.length - 1;
  selectEpisode(newIdx);
  
  schedule(() => {
    const el = scope.getElementById(`ep-item-${newIdx}`);
    if(el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
  }, 50);
}

function duplicateEpisode() {
  if(STATE.selectedIdx === -1) return;
  const copy = JSON.parse(JSON.stringify(STATE.data[STATE.selectedIdx]));
  copy.title += ' (Copy)';
  if(copy.title_en) copy.title_en += ' (Copy)';
  
  STATE.data.splice(STATE.selectedIdx + 1, 0, copy);
  selectEpisode(STATE.selectedIdx + 1);
}

function deleteEpisode() {
  if(STATE.selectedIdx === -1) return;
  const msg = STATE.locale === 'ru' ? 'Удалить эту запись?' : 'Delete this record?';
  if(confirm(msg)) {
    STATE.data.splice(STATE.selectedIdx, 1);
    STATE.selectedIdx = -1;
    renderList(); // This clears the selection visually
    scope.querySelectorAll('input, textarea').forEach(i => i.value = '');
    setEditorVisible(false); // CRITICAL FIX: Hide the form!
  }
}

/* -------------------------------------------
   IO: Import/Export
   ------------------------------------------- */
function validateDataset(value) {
  if (!Array.isArray(value) || value.length > 10000) throw new Error('Dataset must be an array containing at most 10,000 records.');
  const fields = ['title', 'title_en', 'description', 'description_en', 'authors', 'actors', 'director', 'history_link', 'preview', 'video_link', 'field1', 'field2'];
  return value.map((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid record at index ' + index + '.');
    const copy = { ...record };
    for (const field of fields) { if (copy[field] == null) continue; if (typeof copy[field] !== 'string') copy[field] = String(copy[field]); if (copy[field].length > 20000) throw new Error('Field ' + field + ' is too long in record ' + index + '.'); }
    return copy;
  });
}
function safeMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try { const url = new URL(value.trim(), location.href); if (url.protocol !== 'https:' && !(url.origin === location.origin && url.protocol === location.protocol)) return ''; if (url.username || url.password) return ''; return url.href; }
  catch { return ''; }
}
function exportData() {
  const str = JSON.stringify(STATE.data, null, 2);
  const blob = new Blob([str], {type: 'application/json'});
  const url = createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = CONFIG.fileName;
  a.click();
  schedule(() => { URL.revokeObjectURL(url); objectUrls.delete(url); }, 1000);
}

function parseDateFromText(value) {
  if (!value) return { year: 1940, month: 1, week: null };
  if (value instanceof Date && !isNaN(value.getTime())) {
    return { year: value.getFullYear(), month: value.getMonth() + 1, week: null };
  }
  const text = String(value).trim();
  const ddmmyyyyMatch = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (ddmmyyyyMatch) {
    const month = parseInt(ddmmyyyyMatch[2]);
    if (month >= 1 && month <= 12) return { year: parseInt(ddmmyyyyMatch[3]), month, week: null };
  }
  const lowerText = text.toLowerCase();
  const yearMatch = lowerText.match(/(\d{4})/);
  const year = yearMatch ? parseInt(yearMatch[1]) : 1940;
  const months = {
    'янв': 1, 'фев': 2, 'мар': 3, 'апр': 4, 'май': 5, 'мая': 5, 'июн': 6,
    'июл': 7, 'авг': 8, 'сен': 9, 'окт': 10, 'ноя': 11, 'дек': 12,
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
    'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
  };
  let month = 1;
  for (const [name, num] of Object.entries(months)) {
    if (lowerText.includes(name)) { month = num; break; }
  }
  const weekMatch = lowerText.match(/неделя?\s*(\d+)|week\s*(\d+)/i);
  const week = weekMatch ? parseInt(weekMatch[1] || weekMatch[2]) : null;
  return { year, month, week };
}

function parseProductionAndMediaType(sheetName) {
  const lowerName = sheetName.toLowerCase();
  let media_type = 'movie';
  if (lowerName.includes('сериал') || lowerName.includes('series') || lowerName.includes('serial')) {
    media_type = 'series';
  }
  let production = 'foreign';
  if (lowerName.match(/росси|russia|ссср|soviet|отечествен|domestic|русск/)) {
    production = 'domestic';
  }
  return { production, media_type };
}

function handleFileUpload(e) {
  const file = e.target.files[0];
  if(!file) return;
  if (file.size > 20 * 1024 * 1024) return showStatus('File exceeds the 20 MiB import limit.', 'error');

  const isXlsx = /\.(xlsx|xls)$/i.test(file.name);
  const reader = createFileReader();

  reader.onload = (event) => {
    try {
      let data = [];
      if (isXlsx) {
        if (typeof globalThis.XLSX === "undefined") throw new Error("Spreadsheet import is unavailable: the local SheetJS bundle is not installed.");
        const workbook = XLSX.read(event.target.result, { type: 'array', cellDates: true });
        
        workbook.SheetNames.forEach(sheetName => {
          const worksheet = workbook.Sheets[sheetName];
          if (!worksheet) return;
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          if (!jsonData || jsonData.length === 0) return;
          
          const { production, media_type } = parseProductionAndMediaType(sheetName);
          
          const sheetData = jsonData.slice(1)
            .filter(row => row.length > 0 && (row[0] || row[1] || row[3]))
            .map(row => {
              const dateInfo = parseDateFromText(row[2] || '');
              return {
                year: dateInfo.year, month: dateInfo.month, week: dateInfo.week,
                title: String(row[0] || '').trim(),
                title_en: String(row[1] || '').trim(),
                description: String(row[3] || '').trim(),
                description_en: '',
                director: String(row[6] || '').trim(),
                authors: String(row[6] || '').trim(),
                actors: String(row[7] || '').trim(),
                history_link: String(row[8] || '').trim(),
                preview: String(row[4] || '').trim(),
                video_link: String(row[5] || '').trim(),
                field1: '', field2: '',
                production: production, media_type: media_type,
                rating: 0, length: 0
              };
            });
          data.push(...sheetData);
        });
      } else {
        data = validateDataset(JSON.parse(event.target.result));
      }

      if (!Array.isArray(data) || data.length === 0) throw new Error('File is empty or invalid format.');
      
      STATE.data = validateDataset(data);
      selectEpisode(0);
      showStatus(UI[STATE.locale].msgImportSuccess.replace('{count}', data.length), 'success');
      
    } catch(err) {
      console.error(err);
      showStatus(`${UI[STATE.locale].msgImportErr}: ${err.message}`, 'error');
    }
    e.target.value = ''; 
  };

  if(isXlsx) reader.readAsArrayBuffer(file);
  else reader.readAsText(file);
}

/* -------------------------------------------
   IO: Cloud (Gist)
   ------------------------------------------- */
function normalizeGistId(value) {
  const id = String(value || '').trim();
  if (!/^[a-f0-9]{32}$/i.test(id)) throw new Error('Invalid GitHub Gist ID.');
  return id;
}

async function loadFromGist() {
  const savedGist = localStorage.getItem('tl_gist_id');
  let gistId = savedGist && savedGist.trim() !== '' ? savedGist : prompt(`Enter Gist ID for ${CONFIG.fileName}:`, CONFIG.gistIdDefault);
  if (!gistId) return;
  try { gistId = normalizeGistId(gistId); } catch (error) { return showStatus(error.message, 'error'); }
  localStorage.setItem('tl_gist_id', gistId);

  const token = requestGistToken();
  if (!token) return showStatus('GitHub token required for this session.', 'error');

  showStatus('Loading...', 'neutral');
  try {
    const res = await fetchWithSignal(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      headers: { "Accept": "application/vnd.github+json", "Authorization": `Bearer ${token}` }
    });
    if (res.status === 401 || res.status === 403) {
      gistToken = null;
      throw new Error('Unauthorized/Rate-limited. Token removed.');
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();
    if (!json.files || !json.files[CONFIG.fileName]) throw new Error(`File '${CONFIG.fileName}' not found.`);

    STATE.data = validateDataset(JSON.parse(json.files[CONFIG.fileName].content));
    selectEpisode(0);
    showStatus(UI[STATE.locale].msgLoad, 'success');
  } catch (err) {
    showStatus(`Load Failed: ${err.message}`, 'error');
  }
}

async function saveToGist() {
  const token = requestGistToken();
  if (!token) return showStatus('GitHub token required for this session.', 'error');

  let gistId = localStorage.getItem('tl_gist_id');
  if (!gistId || !gistId.trim()) {
    gistId = prompt('Enter Gist ID to save to:', CONFIG.gistIdDefault);
    if (!gistId) return showStatus('Gist ID required.', 'error');
    try { gistId = normalizeGistId(gistId); } catch (error) { return showStatus(error.message, 'error'); }
    localStorage.setItem('tl_gist_id', gistId);
  }

  showStatus('Saving...', 'neutral');
  const payload = { files: { [CONFIG.fileName]: { content: JSON.stringify(STATE.data, null, 2) } } };

  try {
    const res = await fetchWithSignal(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      method: 'PATCH',
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.status === 401) {
      gistToken = null;
      throw new Error('Unauthorized. Token removed.');
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    showStatus(UI[STATE.locale].msgSaved, 'success');
  } catch (err) {
    showStatus(`Save Failed: ${err.message}`, 'error');
  }
}

function escapeHtml(text) {
  if(!text) return '';
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}


    initializeEditor();

    return {
      root,
      destroy() {
        destroyResources();
        shadow.replaceChildren();
      }
    };
  }
});
