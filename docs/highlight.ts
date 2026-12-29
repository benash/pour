export function highlight(line: string) {
  const fragment = document.createDocumentFragment()
  const tokens = /("[^"]*")|(^\s*\/\/.*|#.*)|\b(export|import|from|type|class|new|as|function|const|let|return|if|else|match|case|switch|default|break|for|of|expect)\b|\b([A-Z]\w*|\w+(?=\())/g
  let cursor = 0
  for (const match of line.matchAll(tokens)) {
    const token = document.createElement("span")
    token.className = match[1] ? "literal" : match[2] ? "comment" : match[3] ? "keyword" : "call"
    token.textContent = match[0]
    fragment.append(line.slice(cursor, match.index), token)
    cursor = match.index + match[0].length
  }
  fragment.append(line.slice(cursor))
  return fragment
}
