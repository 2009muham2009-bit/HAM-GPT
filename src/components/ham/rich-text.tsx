type Block =
  | { type: "code"; text: string }
  | { type: "list"; items: string[] }
  | { type: "text"; text: string };

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  const re = /```[\w-]*\n?([\s\S]*?)```/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(src))) {
    if (match.index > last) pushText(blocks, src.slice(last, match.index));
    blocks.push({ type: "code", text: match[1].replace(/\n$/, "") });
    last = match.index + match[0].length;
  }
  const rest = src.slice(last);
  const open = rest.match(/```[\w-]*\n?([\s\S]*)$/);
  if (open && open.index !== undefined) {
    if (open.index > 0) pushText(blocks, rest.slice(0, open.index));
    blocks.push({ type: "code", text: open[1] });
  } else if (rest) {
    pushText(blocks, rest);
  }
  return blocks;
}

function pushText(blocks: Block[], raw: string) {
  const chunks = raw.split(/\n{2,}/);
  for (const chunk of chunks) {
    const text = chunk.trim();
    if (!text) continue;
    const lines = text.split("\n");
    if (lines.every((line) => /^[-*]\s+/.test(line.trim()))) {
      blocks.push({
        type: "list",
        items: lines.map((line) => line.trim().replace(/^[-*]\s+/, "")),
      });
    } else {
      blocks.push({ type: "text", text });
    }
  }
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
          return (
            <code key={i} dir="ltr" className="rounded bg-bone/10 px-1 py-0.5 font-mono text-sm">
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export function RichText({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((block, i) => {
        if (block.type === "code") {
          return (
            <pre
              key={i}
              dir="ltr"
              className="overflow-x-auto rounded-xl bg-bone/10 p-3 text-start font-mono text-sm leading-relaxed text-bone"
            >
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={i} className="list-disc space-y-1 ps-5">
              {block.items.map((item, j) => (
                <li key={j}>
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} dir="auto" className="whitespace-pre-wrap text-pretty">
            <Inline text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
