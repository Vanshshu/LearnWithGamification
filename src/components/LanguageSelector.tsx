/** Globe + current language button with a dropdown of every supported language. */
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGUAGES } from "@/i18n/languages";
import { useLanguage } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

export function LanguageSelector({ mobile = false }: { mobile?: boolean }) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0]!;

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", mobile && "w-full")}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Choose your language"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-1.5 rounded-xl border border-nav-border text-nav-chip transition-colors hover:text-nav-foreground",
          mobile ? "w-full justify-between px-3 py-2 text-sm font-semibold" : "h-9 px-2.5 text-xs font-semibold",
        )}
      >
        <Globe className="h-4 w-4 shrink-0" aria-hidden />
        <span className={cn("max-w-24 truncate", mobile && "max-w-none")}>{current.native}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open ? (
        <div
          className={cn(
            "absolute z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-nav-border bg-nav p-1 shadow-xl",
            mobile ? "relative mt-1 w-full" : "right-0 w-52",
          )}
        >
          {LANGUAGES.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => {
                setOpen(false);
                if (option.code !== language) void setLanguage(option.code);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-nav-active",
                option.code === language && "bg-nav-active text-nav-highlight",
              )}
            >
              <span className="truncate">
                <span className="font-semibold">{option.native}</span>
                {option.code === "en" ? null : <span className="ml-2 text-xs opacity-60">{option.english}</span>}
              </span>
              {option.code === language ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
