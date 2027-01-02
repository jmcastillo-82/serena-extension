const REGEX_PRECEDING_KEYWORDS = new Set([
  "return", "typeof", "void", "delete", "in", "of", "instanceof", "new",
  "yield", "await", "case", "throw", "else", "do", "default", "export"
]);

function newlinesOnly(text) {
  return text.match(/\r?\n/g)?.join("") ?? "";
}

export function stripJsComments(source) {
  let out = "";
  let i = 0;
  let lastToken = "start";
  const stack = [{ type: "code", braces: 0, templateExpr: false }];

  while (i < source.length) {
    const ctx = stack[stack.length - 1];
    const ch = source[i];
    const next = source[i + 1];

    if (ctx.type === "template") {
      if (ch === "\\") {
        out += source.slice(i, i + 2);
        i += 2;
      } else if (ch === "`") {
        out += "`";
        i += 1;
        stack.pop();
        lastToken = "value";
      } else if (ch === "$" && next === "{") {
        out += "${";
        i += 2;
        stack.push({ type: "code", braces: 0, templateExpr: true });
        lastToken = "operator";
      } else {
        out += ch;
        i += 1;
      }
      continue;
    }

    if (/\s/.test(ch)) {
      out += ch;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += newlinesOnly(source.slice(i, stop));
      i = stop;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < source.length) {
        if (source[j] === "\\") j += 2;
        else if (source[j] === quote) { j += 1; break; }
        else j += 1;
      }
      out += source.slice(i, j);
      i = j;
      lastToken = "value";
      continue;
    }

    if (ch === "`") {
      out += "`";
      i += 1;
      stack.push({ type: "template" });
      continue;
    }

    if (ch === "/") {
      if (lastToken !== "value") {
        let j = i + 1;
        let inClass = false;
        let closed = false;
        while (j < source.length && source[j] !== "\n") {
          if (source[j] === "\\") { j += 2; continue; }
          if (source[j] === "[") inClass = true;
          else if (source[j] === "]") inClass = false;
          else if (source[j] === "/" && !inClass) { closed = true; j += 1; break; }
          j += 1;
        }
        if (closed) {
          while (j < source.length && /[a-z]/i.test(source[j])) j += 1;
          out += source.slice(i, j);
          i = j;
          lastToken = "value";
          continue;
        }
      }
      if (next === "=") {
        out += "/=";
        i += 2;
      } else {
        out += "/";
        i += 1;
      }
      lastToken = "operator";
      continue;
    }

    if (ch === "{") {
      ctx.braces += 1;
      out += ch;
      i += 1;
      lastToken = "operator";
      continue;
    }

    if (ch === "}") {
      if (ctx.templateExpr && ctx.braces === 0) {
        out += ch;
        i += 1;
        stack.pop();
        lastToken = "operator";
      } else {
        if (ctx.braces > 0) ctx.braces -= 1;
        out += ch;
        i += 1;
        lastToken = "value";
      }
      continue;
    }

    if (ch === "(" || ch === "[") {
      out += ch;
      i += 1;
      lastToken = "operator";
      continue;
    }

    if (ch === ")" || ch === "]") {
      out += ch;
      i += 1;
      lastToken = "value";
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[A-Za-z0-9_$]/.test(source[j])) j += 1;
      const word = source.slice(i, j);
      out += word;
      i = j;
      lastToken = REGEX_PRECEDING_KEYWORDS.has(word) ? "operator" : "value";
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === "." && next && /[0-9]/.test(next))) {
      let j = i + 1;
      while (j < source.length && /[A-Za-z0-9_.]/.test(source[j])) j += 1;
      out += source.slice(i, j);
      i = j;
      lastToken = "value";
      continue;
    }

    if (ch === "+" || ch === "-") {
      if (next === ch) {
        out += ch + ch;
        i += 2;
        lastToken = "value";
        continue;
      }
    }

    out += ch;
    i += 1;
    lastToken = ch === "." ? "value" : "operator";
  }

  return out;
}

export function stripCssComments(source) {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < source.length) {
        if (source[j] === "\\") j += 2;
        else if (source[j] === quote) { j += 1; break; }
        else j += 1;
      }
      out += source.slice(i, j);
      i = j;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += newlinesOnly(source.slice(i, stop));
      i = stop;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

const BLOCK_PATTERN = /(<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>)/gi;
const SCRIPT_INNER = /(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/i;
const STYLE_INNER = /(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/i;

export function stripHtmlComments(html) {
  return html.split(BLOCK_PATTERN).map((part, index) => {
    if (index % 2 === 0) return part.replace(/<!--[\s\S]*?-->/g, "");
    const script = part.match(SCRIPT_INNER);
    if (script) {
      const attrs = script[1];
      const typeMatch = attrs.match(/type\s*=\s*(?:["']([^"']*)["']|([^\s>]+))/i);
      const type = typeMatch ? (typeMatch[1] || typeMatch[2] || "").toLowerCase() : "";
      if (type && type !== "module" && type !== "text/javascript" && type !== "application/javascript") return part;
      if (!script[2].trim()) return part;
      return `${script[1]}${stripJsComments(script[2])}${script[3]}`;
    }
    const style = part.match(STYLE_INNER);
    if (style) return `${style[1]}${stripCssComments(style[2])}${style[3]}`;
    return part;
  }).join("");
}

export function stripCodeComments(content, ext) {
  if (ext === ".js" || ext === ".mjs") return stripJsComments(content);
  if (ext === ".css") return stripCssComments(content);
  if (ext === ".html") return stripHtmlComments(content);
  return content;
}
