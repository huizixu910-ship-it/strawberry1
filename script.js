(() => {
  "use strict";

  const checks = Array.from(document.querySelectorAll(".observe-check"));
  const count = document.getElementById("progress-count");
  const bar = document.getElementById("progress-bar");
  const fill = document.getElementById("progress-fill");
  const message = document.getElementById("progress-message");
  const emptyHint = document.getElementById("checklist-empty");
  const reset = document.getElementById("reset-checks");

  function updateProgress() {
    const completed = checks.filter((check) => check.checked).length;
    const total = checks.length;
    const finished = completed === total;

    count.textContent = `${completed}/${total} 項已完成`;
    bar.setAttribute("aria-valuenow", String(completed));
    fill.style.width = `${total === 0 ? 0 : (completed / total) * 100}%`;

    if (finished) {
      message.textContent = "三項線索都收集到了，祝你有一趟豐富的大湖小旅行！";
      emptyHint.textContent = "觀察完成！你已整理好三項現場線索。";
    } else if (completed === 0) {
      message.textContent = "還沒開始也沒關係，先挑一個線索觀察看看。";
      emptyHint.textContent = "完成一項後，這裡會顯示你的觀察進度。";
    } else {
      message.textContent = `已完成 ${completed} 項，還有 ${total - completed} 項線索等你發現。`;
      emptyHint.textContent = `已記下 ${completed} 項觀察，繼續看看還有哪些線索。`;
    }
  }

  checks.forEach((check) => {
    check.addEventListener("change", updateProgress);
    // Native checkboxes toggle with Space; support Enter too, as requested.
    check.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        check.checked = !check.checked;
        updateProgress();
      }
    });
  });
  reset.addEventListener("click", () => {
    checks.forEach((check) => { check.checked = false; });
    updateProgress();
    checks[0]?.focus();
  });

  updateProgress();

  // Place directory filters use only published, source-backed attributes.
  const placeFilter = document.getElementById("place-filter");
  const placeCards = Array.from(document.querySelectorAll(".place-card"));
  const placeEmpty = document.getElementById("place-empty");
  function filterPlaces(value) {
    if (placeFilter) placeFilter.value = value;
    document.querySelectorAll("[data-place-filter]").forEach((chip) => {
      const active = chip.dataset.placeFilter === value;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    let visible = 0;
    placeCards.forEach((card) => {
      const show = value === "all"
        || card.dataset.type === value
        || (value === "white" && card.dataset.varieties.split(" ").includes("white"))
        || (value === "transit" && card.dataset.transit === "yes");
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (placeEmpty) placeEmpty.hidden = visible !== 0;
  }
  placeFilter?.addEventListener("change", () => filterPlaces(placeFilter.value));
  document.querySelectorAll("[data-variety-filter]").forEach((link) => link.addEventListener("click", () => filterPlaces(link.dataset.varietyFilter)));
  document.querySelectorAll("[data-place-filter]").forEach((button) => button.addEventListener("click", () => {
    filterPlaces(button.dataset.placeFilter);
    document.getElementById("place-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  // Route planning is handed to Google Maps; no local ETA, coordinates, or history are stored.
  const origin = document.getElementById("route-origin");
  const manualOrigin = document.getElementById("route-origin-manual");
  const destination = document.getElementById("route-destination");
  const routeTime = document.getElementById("route-time");
  const routeMessage = document.getElementById("route-message");
  const routeDialog = document.getElementById("route-dialog");
  const routeMapsLink = document.getElementById("route-maps-link");
  let currentPosition = null;
  document.querySelectorAll(".set-destination").forEach((button) => button.addEventListener("click", () => {
    destination.value = button.dataset.destination;
    document.getElementById("route-title").scrollIntoView({ behavior: "smooth", block: "center" });
    destination.focus({ preventScroll: true });
    routeMessage.textContent = `目的地已設為「${destination.value}」。選擇起點後即可交由 Google 地圖規劃。`;
  }));
  document.getElementById("use-location")?.addEventListener("click", () => {
    if (!navigator.geolocation) {
      routeMessage.textContent = "此瀏覽器不支援定位。請改選常見起點；定位通常也需要 HTTPS 網站。";
      return;
    }
    routeMessage.textContent = "正在等待瀏覽器定位授權……";
    navigator.geolocation.getCurrentPosition((position) => {
      currentPosition = { lat: position.coords.latitude, lng: position.coords.longitude };
      origin.value = "";
      routeMessage.textContent = "已取得本次頁面定位。位置不會保存；只有按下「在 Google 地圖規劃路線」才會傳送給 Google Maps。";
    }, (error) => {
      currentPosition = null;
      routeMessage.textContent = error.code === error.PERMISSION_DENIED ? "你未授權定位。可改選上方常見起點。" : "無法取得位置，請改選常見起點或檢查裝置定位設定。";
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  });
  origin?.addEventListener("change", () => { currentPosition = null; if (manualOrigin) manualOrigin.value = ""; });
  manualOrigin?.addEventListener("input", () => { currentPosition = null; if (origin) origin.value = ""; });
  document.getElementById("open-route")?.addEventListener("click", () => {
    const dest = destination.value.trim();
    if (!dest) {
      routeMessage.textContent = "請先輸入或選擇目的地。";
      destination.focus();
      return;
    }
    const typedOrigin = manualOrigin?.value.trim();
    if (!currentPosition && !origin.value && !typedOrigin) {
      routeMessage.textContent = "請先選擇起點，或按「使用目前位置」取得定位。";
      origin.focus();
      return;
    }
    const start = currentPosition ? `${currentPosition.lat},${currentPosition.lng}` : (typedOrigin || origin.value);
    const params = new URLSearchParams({ api: "1", origin: start, destination: dest, travelmode: "driving" });
    const departure = routeTime?.value ? new Date(routeTime.value) : null;
    const originLabel = currentPosition ? "本次頁面定位" : (typedOrigin || origin.value);
    document.getElementById("route-preview-origin").textContent = originLabel;
    document.getElementById("route-preview-destination").textContent = dest;
    document.getElementById("route-preview-time").textContent = departure && !Number.isNaN(departure.valueOf()) ? departure.toLocaleString("zh-TW") : "未指定";
    routeMapsLink.href = `https://www.google.com/maps/dir/?${params.toString()}`;
    routeMessage.textContent = `已在本站開啟「${dest}」行程摘要。實際路線和交通資訊由 Google 地圖提供。`;
    routeDialog.showModal();
  });
  document.getElementById("close-route-dialog")?.addEventListener("click", () => routeDialog.close());
  document.getElementById("dismiss-route-dialog")?.addEventListener("click", () => routeDialog.close());

  // Lightweight development self-checks: these report failures in the console.
  console.assert(document.querySelectorAll("h1").length === 1, "全站應只有一個 h1");
  console.assert(document.title.trim().length > 0, "需要有效的頁面標題");
  ["about", "observe", "visit", "varieties", "sources"].forEach((id) => {
    console.assert(document.getElementById(id) !== null, `缺少錨點目標 #${id}`);
  });
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    console.assert(id.length > 0 && document.getElementById(id) !== null, `錨點沒有對應目標：${link.getAttribute("href")}`);
  });
  console.assert(document.querySelectorAll(".place-card").length >= 1, "景點列表至少要有一筆來源資訊");
})();
