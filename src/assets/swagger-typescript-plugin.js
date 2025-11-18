function tokenize(line) {
  const tokens = [];
  const keywords = [
    "interface",
    "type",
    "enum",
    "class",
    "extends",
    "implements",
    "export",
    "import",
    "from",
    "const",
    "let",
    "var",
    "function",
    "return",
  ];
  const types = [
    "string",
    "number",
    "boolean",
    "any",
    "void",
    "unknown",
    "never",
    "null",
    "undefined",
  ];

  let currentPos = 0;
  let lastToken = null;

  while (currentPos < line.length) {
    // 공백
    if (/\s/.test(line[currentPos])) {
      tokens.push({ type: "whitespace", value: line[currentPos] });
      currentPos++;
      continue;
    }

    // 키워드 또는 식별자
    if (/[a-zA-Z_]/.test(line[currentPos])) {
      let word = "";
      const startPos = currentPos;
      while (
        currentPos < line.length &&
        /[a-zA-Z0-9_]/.test(line[currentPos])
      ) {
        word += line[currentPos];
        currentPos++;
      }

      // 컨텍스트 확인: 콜론(:) 바로 앞이면 프로퍼티 이름
      let nextNonWhitespace = "";
      let tempPos = currentPos;
      while (tempPos < line.length && /\s/.test(line[tempPos])) {
        tempPos++;
      }
      if (tempPos < line.length) {
        nextNonWhitespace = line[tempPos];
      }

      // 프로퍼티 이름인 경우 (뒤에 : 또는 ? 가 오는 경우)
      if (nextNonWhitespace === ":" || nextNonWhitespace === "?") {
        tokens.push({ type: "property", value: word });
        lastToken = "property";
      }
      // interface, type 뒤에 오는 이름
      else if (
        lastToken === "interface-keyword" ||
        lastToken === "type-keyword"
      ) {
        tokens.push({ type: "class", value: word });
        lastToken = "class-name";
      }
      // 키워드
      else if (word === "interface" || word === "type") {
        tokens.push({ type: "keyword", value: word });
        lastToken = word === "interface" ? "interface-keyword" : "type-keyword";
      } else if (keywords.includes(word)) {
        tokens.push({ type: "keyword", value: word });
        lastToken = "keyword";
      }
      // 타입 이름
      else if (types.includes(word)) {
        tokens.push({ type: "type", value: word });
        lastToken = "type";
      }
      // 대문자로 시작하는 식별자 (클래스/인터페이스명)
      else if (/^[A-Z]/.test(word)) {
        tokens.push({ type: "class", value: word });
        lastToken = "class";
      }
      // 일반 식별자
      else {
        tokens.push({ type: "identifier", value: word });
        lastToken = "identifier";
      }
      continue;
    }

    // 문자열
    if (line[currentPos] === '"' || line[currentPos] === "'") {
      const quote = line[currentPos];
      let str = quote;
      currentPos++;
      while (currentPos < line.length && line[currentPos] !== quote) {
        str += line[currentPos];
        currentPos++;
      }
      if (currentPos < line.length) {
        str += line[currentPos];
        currentPos++;
      }
      tokens.push({ type: "string", value: str });
      lastToken = "string";
      continue;
    }

    // 심볼
    const symbol = line[currentPos];
    tokens.push({ type: "symbol", value: symbol });
    if (symbol !== " ") {
      lastToken = "symbol";
    }
    currentPos++;
  }

  return tokens;
}

function getColorForToken(type) {
  const colors = {
    keyword: "#569cd6",
    type: "#4ec9b0",
    class: "#4ec9b0",
    string: "#ce9178",
    symbol: "#d4d4d4",
    identifier: "#9cdcfe",
    property: "#9cdcfe", // 프로퍼티 이름은 밝은 파란색
    whitespace: "#d4d4d4",
  };
  return colors[type] || "#d4d4d4";
}
