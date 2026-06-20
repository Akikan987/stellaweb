/* =========================================================
   Stella ポリシー描画スクリプト
   ---------------------------------------------------------
   renderStellaPolicy({ mode, mountId, ... }) を呼び出すと、
   policy-data.js のデータをもとに利用規約とプライバシーポリシーを描画します。

   mode:
     "app"  … アプリ読み込み用。装飾なしのシンプルな縦並び（フィルタ無し）
     "full" … サイト用。検索・カテゴリ絞り込み・最終更新日つき
   ========================================================= */
(function () {
  "use strict";

  function el(tag, props) {
    var node = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) { node[k] = props[k]; });
    return node;
  }

  // セクション配列を <section> 要素群に変換
  function buildSections(sections, headingTag) {
    return sections.map(function (sec) {
      var wrap = el("section", { className: "policy-block" });
      wrap.setAttribute("data-categories", (sec.categories || []).join("|"));
      wrap.setAttribute("data-text", (sec.title + " " + stripTags(sec.html)).toLowerCase());
      var h = el(headingTag, { className: "policy-block-title", textContent: sec.title });
      var body = el("div", { className: "policy-block-body" });
      body.innerHTML = sec.html;
      wrap.appendChild(h);
      wrap.appendChild(body);
      return wrap;
    });
  }

  function stripTags(html) {
    var tmp = el("div");
    tmp.innerHTML = html;
    return tmp.textContent || "";
  }

  function renderStellaPolicy(options) {
    options = options || {};
    var data = window.STELLA_POLICY_DATA;
    var mount = document.getElementById(options.mountId);
    if (!data || !mount) return;

    var isApp = options.mode === "app";
    var headingTag = isApp ? "h2" : "h3";
    var docTitleTag = isApp ? "h1" : "h2";

    mount.innerHTML = "";

    // --- アプリモード：更新日を上部に表示 ---
    if (isApp && data.updatedAt) {
      mount.appendChild(el("p", {
        className: "policy-updated",
        textContent: "最終更新日: " + data.updatedAt
      }));
    }

    // --- 利用規約 ---
    var termsHead = el(docTitleTag, { className: "policy-doc-title", textContent: data.termsTitle });
    mount.appendChild(termsHead);
    var termsBlocks = buildSections(data.termsSections, headingTag);
    termsBlocks.forEach(function (b) { mount.appendChild(b); });

    // --- 区切り ---
    mount.appendChild(el("hr", { className: "policy-separator" }));

    // --- プライバシーポリシー ---
    var privacyHead = el(docTitleTag, { className: "policy-doc-title", textContent: data.privacyTitle });
    mount.appendChild(privacyHead);
    var privacyBlocks = buildSections(data.privacySections, headingTag);
    privacyBlocks.forEach(function (b) { mount.appendChild(b); });

    var groups = [
      { head: termsHead, blocks: termsBlocks },
      { head: privacyHead, blocks: privacyBlocks }
    ];

    // --- 最終更新日（full モード） ---
    if (options.updatedAtId) {
      var u = document.getElementById(options.updatedAtId);
      if (u) u.textContent = data.updatedAt || "";
    }

    // --- フィルタ UI（full モードのみ） ---
    if (!isApp && options.filterContainerId) {
      setupFilter(options, data, groups);
    }
  }

  function setupFilter(options, data, groups) {
    var container = document.getElementById(options.filterContainerId);
    if (!container) return;

    var categories = options.filterCategories || data.filterCategories || [];
    var selected = new Set(options.initialSelectedCategories || []);
    var keyword = (options.initialKeyword || "").toLowerCase();

    container.innerHTML = "";

    // ツールバー（検索 + 一括操作）
    var toolbar = el("div", { className: "policy-filter-toolbar" });
    var search = el("input", {
      type: "search",
      className: "policy-filter-search",
      placeholder: "キーワードで絞り込み（例：返金、送金、退会）",
      value: options.initialKeyword || ""
    });
    var actions = el("div", { className: "policy-filter-actions" });
    var selectAll = el("button", { type: "button", className: "policy-filter-action", textContent: "すべて選択" });
    var clearAll = el("button", { type: "button", className: "policy-filter-action", textContent: "すべて解除" });
    actions.appendChild(selectAll);
    actions.appendChild(clearAll);
    toolbar.appendChild(search);
    toolbar.appendChild(actions);
    container.appendChild(toolbar);

    container.appendChild(el("p", { className: "policy-filter-label", textContent: "カテゴリで絞り込む" }));

    var optionsWrap = el("div", { className: "policy-filter-options" });
    var checkboxes = [];
    categories.forEach(function (cat) {
      var label = el("label", { className: "policy-filter-option" });
      var cb = el("input", { type: "checkbox", value: cat, checked: selected.has(cat) });
      var span = el("span", { textContent: cat });
      label.appendChild(cb);
      label.appendChild(span);
      optionsWrap.appendChild(label);
      checkboxes.push(cb);
      cb.addEventListener("change", function () {
        if (cb.checked) selected.add(cat); else selected.delete(cat);
        apply();
      });
    });
    container.appendChild(optionsWrap);

    var countLabel = el("p", { className: "policy-filter-count" });
    container.appendChild(countLabel);

    search.addEventListener("input", function () {
      keyword = search.value.trim().toLowerCase();
      apply();
    });
    selectAll.addEventListener("click", function () {
      checkboxes.forEach(function (cb) { cb.checked = true; selected.add(cb.value); });
      apply();
    });
    clearAll.addEventListener("click", function () {
      checkboxes.forEach(function (cb) { cb.checked = false; });
      selected.clear();
      apply();
    });

    function matches(block) {
      var cats = (block.getAttribute("data-categories") || "").split("|");
      var catOk = selected.size === 0 || cats.some(function (c) { return selected.has(c); });
      var text = block.getAttribute("data-text") || "";
      var kwOk = keyword === "" || text.indexOf(keyword) !== -1;
      return catOk && kwOk;
    }

    function apply() {
      var visible = 0;
      groups.forEach(function (group) {
        var anyVisible = false;
        group.blocks.forEach(function (block) {
          var show = matches(block);
          block.style.display = show ? "" : "none";
          if (show) { anyVisible = true; visible++; }
        });
        group.head.style.display = anyVisible ? "" : "none";
      });
      countLabel.textContent = visible === 0
        ? "条件に一致する項目がありません。"
        : visible + " 件の項目を表示中";
    }

    apply();
  }

  window.renderStellaPolicy = renderStellaPolicy;
})();
