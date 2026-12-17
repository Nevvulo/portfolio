import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { useCallback, useState } from "react";
import { CodePlaygroundWrapper, ComponentWrapper } from "../styles";

const SUPPORTED_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
];

export function EditorCodePlayground({ node, selected, updateAttributes }: NodeViewProps) {
  const language = (node.attrs.language || "javascript") as string;
  const code = (node.attrs.code || "") as string;
  const [output] = useState<string>("");
  const [isRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCodeChange = (e: React.FormEvent<HTMLDivElement>) => {
    const newCode = e.currentTarget.textContent || "";
    updateAttributes({ code: newCode });
  };

  const handleRun = useCallback(async () => {
    setError("Sandbox is unavailable in self-hosted mode.");
  }, []);

  return (
    <NodeViewWrapper>
      <ComponentWrapper $selected={selected}>
        <CodePlaygroundWrapper>
          <div className="playground-header">
            <select
              className="playground-language"
              value={language}
              onChange={(e) => updateAttributes({ language: e.target.value })}
              style={{
                background: "transparent",
                border: "1px solid rgba(165, 163, 245, 0.3)",
                borderRadius: "4px",
                padding: "4px 8px",
                color: "#a5a3f5",
                cursor: "pointer",
              }}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="playground-run"
              onClick={handleRun}
              disabled={isRunning || !code.trim()}
            >
              {isRunning ? (
                "Running..."
              ) : (
                <>
                  <svg
                    aria-hidden="true"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Run
                </>
              )}
            </button>
          </div>

          <div
            className="playground-code"
            contentEditable
            suppressContentEditableWarning
            onInput={handleCodeChange}
            spellCheck={false}
          >
            {code}
          </div>

          {(output || error) && (
            <div className="playground-output">
              {error && <span className="error">{error}</span>}
              {output && !error && output}
            </div>
          )}
        </CodePlaygroundWrapper>
      </ComponentWrapper>
    </NodeViewWrapper>
  );
}

export default EditorCodePlayground;
