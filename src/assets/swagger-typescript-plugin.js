(function () {
  "use strict";

  console.log("nestjs-swagger-typescript-plugin loaded");

  function addTypeScriptTabs() {
    const typescriptData = window.__TYPESCRIPT_INTERFACES__;
    if (!typescriptData) {
      console.warn("No TypeScript data found");
      return;
    }

    const operations = document.querySelectorAll(".opblock");

    const knownOperationIds = Object.keys(typescriptData).sort(
      (a, b) => b.length - a.length
    );

    operations.forEach((operation) => {
      const opId = operation.id; // 예: operations-User-UserController_create

      // DOM ID가 "operations-{tag}-{operationId}" 형태이므로,
      // knownOperationId가 opId의 끝부분과 일치하는지 확인
      const actualOperationId = knownOperationIds.find(
        (key) => opId.endsWith(`-${key}`) || opId === key
      );

      if (!actualOperationId) return;

      const tsData = typescriptData[actualOperationId];
      if (!tsData) return;

      if (tsData.query) {
        const paramContainer = operation.querySelector(".parameters-container");

        const paramSection = paramContainer
          ? paramContainer.closest(".opblock-section")
          : null;

        if (
          paramSection &&
          !paramSection.querySelector(".typescript-query-toggle")
        ) {
          addButtonToParameters(paramSection, tsData.query);
        }
      }

      if (tsData.request) {
        const requestBody = operation.querySelector(
          ".opblock-section-request-body"
        );
        if (
          requestBody &&
          !requestBody.querySelector(".typescript-request-toggle")
        ) {
          addButtonToRequest(requestBody, tsData.request);
        }
      }

      if (tsData.responses && Object.keys(tsData.responses).length > 0) {
        const responsesTable = operation.querySelector(".responses-inner");
        if (responsesTable) {
          Object.entries(tsData.responses).forEach(
            ([statusCode, typescript]) => {
              if (typescript) {
                const responseRow = responsesTable.querySelector(
                  `tr[data-code="${statusCode}"]`
                );
                if (
                  responseRow &&
                  !responseRow.querySelector(".typescript-response-toggle") &&
                  !responseRow.classList.contains("ts-pending") // 이 조건 추가됨!
                ) {
                  addButtonToResponse(responseRow, typescript, statusCode);
                }
              }
            }
          );
        }
      }
    });
  }

  function createColoredSpan(text, color) {
    const span = document.createElement("span");
    span.textContent = text;
    span.style.color = color;
    return span;
  }

  function highlightLine(line) {
    const div = document.createElement("div");
    div.style.minHeight = "20px";
    div.style.whiteSpace = "pre";

    let pos = 0;
    const len = line.length;

    while (pos < len) {
      const rest = line.substring(pos);
      let matched = false;

      // 공백
      const spaceMatch = rest.match(/^\s+/);
      if (spaceMatch) {
        div.appendChild(createColoredSpan(spaceMatch[0], "#d4d4d4"));
        pos += spaceMatch[0].length;
        continue;
      }

      // 문자열
      const stringMatch = rest.match(/^(['"])([^\1]*?)\1/);
      if (stringMatch) {
        div.appendChild(createColoredSpan(stringMatch[0], "#ce9178"));
        pos += stringMatch[0].length;
        continue;
      }

      // 프로퍼티 (이름 + ? + :) - 키워드보다 먼저 체크!
      const propMatch = rest.match(
        /^([a-zA-Z_][a-zA-Z0-9_]*)(\s*)(\??)(\s*)(:)/
      );
      if (propMatch) {
        div.appendChild(createColoredSpan(propMatch[1], "#9cdcfe")); // 프로퍼티는 밝은 파란색
        div.appendChild(
          createColoredSpan(
            propMatch[2] + propMatch[3] + propMatch[4] + propMatch[5],
            "#d4d4d4"
          )
        );
        pos += propMatch[0].length;
        continue;
      }

      // 키워드 (interface, type 등) - 프로퍼티 체크 후
      const keywordMatch = rest.match(
        /^(interface|type|enum|class|extends|implements|export|import)\b/
      );
      if (keywordMatch) {
        div.appendChild(createColoredSpan(keywordMatch[0], "#569cd6"));
        pos += keywordMatch[0].length;
        continue;
      }

      // 기본 타입
      const typeMatch = rest.match(
        /^(string|number|boolean|any|void|unknown|never|null|undefined)\b/
      );
      if (typeMatch) {
        div.appendChild(createColoredSpan(typeMatch[0], "#4ec9b0"));
        pos += typeMatch[0].length;
        continue;
      }

      // 대문자 타입명
      const classMatch = rest.match(/^[A-Z][a-zA-Z0-9]*/);
      if (classMatch) {
        div.appendChild(createColoredSpan(classMatch[0], "#4ec9b0"));
        pos += classMatch[0].length;
        continue;
      }

      // 배열
      if (rest.startsWith("[]")) {
        div.appendChild(createColoredSpan("[]", "#d4d4d4"));
        pos += 2;
        continue;
      }

      // 나머지
      div.appendChild(createColoredSpan(rest[0], "#d4d4d4"));
      pos++;
    }

    return div;
  }

  function createTypeScriptDisplay(code) {
    const container = document.createElement("div");
    container.style.backgroundColor = "#1e1e1e";
    container.style.padding = "16px";
    container.style.borderRadius = "4px";
    container.style.overflow = "auto";
    container.style.maxHeight = "400px";
    container.style.border = "1px solid #3e3e3e";
    container.style.fontFamily = "'Consolas', 'Courier New', monospace";
    container.style.fontSize = "13px";
    container.style.lineHeight = "1.6";
    container.style.color = "#d4d4d4";

    const lines = code.split("\n");
    lines.forEach((line) => {
      container.appendChild(highlightLine(line));
    });

    return container;
  }

  function addButtonToParameters(section, code) {
    if (section.querySelector(".typescript-query-toggle")) return;

    const header = section.querySelector(".opblock-section-header");
    const tabHeader = section.querySelector(".tab-header");

    if (!header || !tabHeader) return;

    const tabItem = document.createElement("div");
    tabItem.className = "tab-item";

    tabItem.style.display = "flex";
    tabItem.style.alignItems = "center";
    tabItem.style.marginLeft = "10px";
    tabItem.style.padding = "0";
    tabItem.style.cursor = "pointer";

    const btn = document.createElement("button");
    btn.className = "tablinks typescript-query-toggle";
    btn.textContent = "TS Interface";

    btn.style.border = "none";
    btn.style.background = "none";
    btn.style.color = "#3b4151";
    btn.style.fontFamily = "sans-serif";
    btn.style.fontSize = "12px";
    btn.style.fontWeight = "700";
    btn.style.cursor = "pointer";
    btn.style.padding = "0";
    btn.style.outline = "none";
    btn.style.lineHeight = "1";

    btn.onmouseover = () => {
      if (!btn.classList.contains("active")) btn.style.color = "#000";
    };
    btn.onmouseout = () => {
      if (!btn.classList.contains("active")) btn.style.color = "#3b4151";
    };

    tabItem.appendChild(btn);
    tabHeader.appendChild(tabItem);

    const tsContent = document.createElement("div");
    tsContent.className = "typescript-query-content";
    tsContent.style.display = "none";
    tsContent.style.padding = "0";
    tsContent.style.marginBottom = "10px";

    const codeContainer = createTypeScriptDisplay(code);
    codeContainer.style.padding = "10px";
    tsContent.appendChild(codeContainer);

    header.parentNode.insertBefore(tsContent, header.nextSibling);

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();

      const isHidden = tsContent.style.display === "none";
      tsContent.style.display = isHidden ? "block" : "none";

      if (isHidden) {
        btn.classList.add("active");
        btn.style.color = "#000";
      } else {
        btn.classList.remove("active");
        btn.style.color = "#3b4151";
      }
    });
  }

  function addButtonToRequest(section, code) {
    const modelExample = section.querySelector(".model-example");
    if (!modelExample) return;

    const tabList = modelExample.querySelector("ul.tab");
    if (!tabList) return;

    const tsTab = document.createElement("li");
    tsTab.className = "tabitem";

    const tsBtn = document.createElement("button");
    tsBtn.className = "tablinks typescript-request-toggle";
    tsBtn.textContent = "TS Interface";

    tsTab.appendChild(tsBtn);
    tabList.appendChild(tsTab);

    const tsContent = document.createElement("div");
    tsContent.className = "typescript-request-content";
    tsContent.style.display = "none";
    tsContent.style.marginTop = "12px";
    tsContent.appendChild(createTypeScriptDisplay(code));

    modelExample.appendChild(tsContent);

    tabList
      .querySelectorAll(".tablinks:not(.typescript-request-toggle)")
      .forEach((tab) => {
        tab.addEventListener("click", () => {
          tsTab.classList.remove("active");
          tsBtn.classList.remove("active");
          tsContent.style.display = "none";
        });
      });

    tsBtn.addEventListener("click", (e) => {
      e.preventDefault();
      tabList
        .querySelectorAll(".tabitem")
        .forEach((t) => t.classList.remove("active"));
      tabList
        .querySelectorAll(".tablinks")
        .forEach((b) => b.classList.remove("active"));
      modelExample
        .querySelectorAll('[role="tabpanel"]')
        .forEach((p) => (p.style.display = "none"));
      modelExample
        .querySelectorAll(".typescript-request-content")
        .forEach((c) => (c.style.display = "none"));

      tsTab.classList.add("active");
      tsBtn.classList.add("active");
      tsContent.style.display = "block";
    });
  }

  function addButtonToResponse(row, code, status) {
    row.classList.add("ts-pending"); // Lock

    setTimeout(() => {
      const desc = row.querySelector(".response-col_description");
      if (!desc) {
        row.classList.remove("ts-pending");
        return;
      }

      const modelExample = desc.querySelector(".model-example");
      if (!modelExample) return;

      const tabList = modelExample.querySelector("ul.tab");
      if (!tabList) return;

      // Double Check
      if (tabList.querySelector(".typescript-response-toggle")) {
        row.classList.remove("ts-pending");
        return;
      }

      const tsTab = document.createElement("li");
      tsTab.className = "tabitem";

      const tsBtn = document.createElement("button");
      tsBtn.className = "tablinks typescript-response-toggle";
      tsBtn.textContent = "TS Interface";

      tsTab.appendChild(tsBtn);
      tabList.appendChild(tsTab);

      const tsContent = document.createElement("div");
      tsContent.className = "typescript-response-content";
      tsContent.style.display = "none";
      tsContent.style.marginTop = "12px";
      tsContent.appendChild(createTypeScriptDisplay(code));

      modelExample.appendChild(tsContent);

      tabList
        .querySelectorAll(".tablinks:not(.typescript-response-toggle)")
        .forEach((tab) => {
          tab.addEventListener("click", () => {
            tsTab.classList.remove("active");
            tsBtn.classList.remove("active");
            tsContent.style.display = "none";
          });
        });

      tsBtn.addEventListener("click", (e) => {
        e.preventDefault();
        tabList
          .querySelectorAll(".tabitem")
          .forEach((t) => t.classList.remove("active"));
        tabList
          .querySelectorAll(".tablinks")
          .forEach((b) => b.classList.remove("active"));
        modelExample
          .querySelectorAll('[role="tabpanel"]')
          .forEach((p) => (p.style.display = "none"));
        modelExample
          .querySelectorAll(".typescript-response-content")
          .forEach((c) => (c.style.display = "none"));

        tsTab.classList.add("active");
        tsBtn.classList.add("active");
        tsContent.style.display = "block";
      });

      row.classList.remove("ts-pending"); // Unlock
    }, 500);
  }

  function init() {
    const check = setInterval(() => {
      if (
        window.__TYPESCRIPT_INTERFACES__ &&
        document.querySelector(".swagger-ui")
      ) {
        clearInterval(check);
        setTimeout(() => {
          addTypeScriptTabs();
          const observer = new MutationObserver(addTypeScriptTabs);
          const container = document.querySelector(".swagger-ui");
          if (container) {
            observer.observe(container, { childList: true, subtree: true });
          }
        }, 1000);
      }
    }, 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
