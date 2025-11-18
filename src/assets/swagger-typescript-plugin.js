(function () {
  window.addEventListener("load", function () {
    setTimeout(injectTypeScriptTabs, 1000);
  });

  function injectTypeScriptTabs() {
    const modelContainers = document.querySelectorAll(".model-container");

    modelContainers.forEach((container) => {
      const modelBox = container.querySelector(".model-box");
      if (!modelBox || container.querySelector(".typescript-tab")) return;

      const modelTitle = container
        .querySelector(".model-title")
        ?.textContent?.trim();
      if (!modelTitle) return;

      const spec = window.ui?.specSelectors?.specJson()?.toJS();
      const typescript =
        spec?.components?.schemas?.[modelTitle]?.["x-typescript"];
      if (!typescript) return;

      const tabContainer = document.createElement("div");
      tabContainer.className = "typescript-tab";
      tabContainer.style.cssText =
        "margin-top:10px;border-top:1px solid #ddd;padding-top:10px";

      const tabButton = document.createElement("button");
      tabButton.textContent = "TypeScript";
      tabButton.style.cssText =
        "padding:5px 10px;margin-right:5px;cursor:pointer";

      const codeBlock = document.createElement("pre");
      codeBlock.style.cssText =
        "display:none;background:#f5f5f5;padding:10px;border-radius:4px;overflow:auto";

      const code = document.createElement("code");
      code.className = "language-typescript";
      code.textContent = typescript;
      codeBlock.appendChild(code);

      let isVisible = false;
      tabButton.addEventListener("click", function () {
        isVisible = !isVisible;
        codeBlock.style.display = isVisible ? "block" : "none";
        tabButton.style.fontWeight = isVisible ? "bold" : "normal";
      });

      tabContainer.appendChild(tabButton);
      tabContainer.appendChild(codeBlock);
      modelBox.appendChild(tabContainer);
    });
  }

  const observer = new MutationObserver(injectTypeScriptTabs);
  observer.observe(document.body, { childList: true, subtree: true });
})();
