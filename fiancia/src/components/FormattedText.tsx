import React from "react";

interface FormattedTextProps {
  text: string;
  isDarkBg?: boolean;
}

export default function FormattedText({ text, isDarkBg = false }: FormattedTextProps) {
  if (!text) return null;

  // Split content into lines
  const lines = text.split("\n");
  
  const parseInlineStyles = (content: string) => {
    // Match **bold** patterns and replace them
    const regex = /(\*\*.*?\*\*)/g;
    const parts = content.split(regex);
    
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong 
            key={index} 
            className={`font-semibold px-1 rounded ${
              isDarkBg ? "text-white bg-white/15" : "text-slate-950 bg-indigo-50/50"
            }`}
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className={`space-y-2 text-xs leading-relaxed font-sans ${isDarkBg ? "text-slate-100" : "text-slate-800"}`}>
      {lines.map((line, idx) => {
        const trimmedLine = line.trim();
        
        // Headers
        if (trimmedLine.startsWith("###")) {
          return (
            <h5 
              key={idx} 
              className={`font-bold text-sm border-b pb-1 mt-4 mb-2 ${
                isDarkBg ? "text-white border-white/10" : "text-slate-900 border-slate-100"
              }`}
            >
              {parseInlineStyles(trimmedLine.slice(3).trim())}
            </h5>
          );
        }
        
        if (trimmedLine.startsWith("##")) {
          return (
            <h4 
              key={idx} 
              className={`font-bold text-sm mt-5 mb-2.5 ${
                isDarkBg ? "text-white" : "text-slate-900"
              }`}
            >
              {parseInlineStyles(trimmedLine.slice(2).trim())}
            </h4>
          );
        }

        // Warning alerts (always high contrast amber)
        if (trimmedLine.startsWith("⚠️")) {
          return (
            <div key={idx} className="my-3 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-305 font-medium text-[11px] flex items-start gap-2 shadow-xs">
              <span className="shrink-0 text-amber-500 mt-0.5">⚠️</span>
              <div className="flex-1">{parseInlineStyles(trimmedLine.slice(2).trim())}</div>
            </div>
          );
        }

        // Bullet list item
        if (trimmedLine.startsWith("-") || trimmedLine.startsWith("*")) {
          return (
            <div key={idx} className="flex items-start gap-2 ml-1 py-0.5">
              <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isDarkBg ? "bg-indigo-305" : "bg-indigo-500"}`} />
              <div className={`flex-1 ${isDarkBg ? "text-slate-200" : "text-slate-700"}`}>
                {parseInlineStyles(trimmedLine.slice(1).trim())}
              </div>
            </div>
          );
        }

        // Number lists
        const matchNumList = trimmedLine.match(/^(\d+)\.\s+(.*)$/);
        if (matchNumList) {
          const num = matchNumList[1];
          const rest = matchNumList[2];
          return (
            <div key={idx} className="flex items-start gap-2 ml-1 py-0.5">
              <span className={`font-bold min-w-4 text-xs ${isDarkBg ? "text-indigo-300" : "text-indigo-600"}`}>{num}.</span>
              <div className={`flex-1 ${isDarkBg ? "text-slate-200" : "text-slate-700"}`}>
                {parseInlineStyles(rest)}
              </div>
            </div>
          );
        }

        // Empty lines
        if (trimmedLine === "") {
          return <div key={idx} className="h-1" />;
        }

        // Default paragraph
        return (
          <p key={idx} className={isDarkBg ? "text-slate-200" : "text-slate-700"}>
            {parseInlineStyles(line)}
          </p>
        );
      })}
    </div>
  );
}
