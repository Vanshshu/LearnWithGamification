import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, Menu, Moon, Sun, X, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useIsAdmin, useProfile } from "@/hooks/useAuth";
import { LanguageSelector } from "@/components/LanguageSelector";
import { cn } from "@/lib/utils";

const mainLinks = [
  { to: "/dashboard", key: "navigation.dashboard" },
  { to: "/subjects", key: "navigation.subjects" },
  { to: "/quizzes", key: "navigation.quizzes" },
  { to: "/games", key: "navigation.games" },
  { to: "/progress", key: "navigation.progress" },
  { to: "/achievements", key: "navigation.achievements" },
  { to: "/challenges", key: "navigation.challenges" },
  { to: "/ai-tutor", key: "navigation.aiTutor" },
] as const;

const moreLinks = [
  { to: "/recommendations", key: "navigation.recommendations" },
  { to: "/notifications", key: "navigation.notifications" },
  { to: "/profile", key: "navigation.profile" },
  { to: "/settings", key: "navigation.settings" },
] as const;

const linkCls =
  "whitespace-nowrap rounded-xl px-2.5 py-1.5 text-sm font-medium text-nav-foreground/80 transition-colors hover:text-nav-foreground";
const activeCls = "bg-nav-active text-nav-highlight ring-1 ring-nav-highlight/30";

function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(localStorage.getItem("theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return {
    dark,
    toggle: () =>
      setDark((d) => {
        localStorage.setItem("theme", d ? "light" : "dark");
        return !d;
      }),
  };
}

export function TopNav() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  }

  const extra = [...moreLinks, ...(isAdmin ? [{ to: "/admin", key: "navigation.admin" } as const] : [])];

  return (
    <div className="sticky top-0 z-40 px-3 pt-3">
      <nav className="mx-auto flex max-w-7xl items-center gap-3 rounded-2xl border border-nav-border bg-nav px-3 py-2.5 text-nav-foreground shadow-lg backdrop-blur">
        <Link to={user ? "/dashboard" : "/"} className="flex shrink-0 items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[image:var(--gradient-brand)] p-[2px]">
            <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-nav font-display text-lg font-bold">
              G
            </span>
          </span>
          <span className="hidden font-display text-lg font-bold sm:inline">{t("navigation.brandName")}</span>
          <span className="hidden rounded-lg bg-nav-active px-2 py-0.5 font-mono text-xs text-nav-tag 2xl:inline">
            {t("navigation.brandTag")}
          </span>
        </Link>

        <ul className="mx-auto hidden items-center gap-1 xl:flex">
          {user ? (
            <>
              {mainLinks.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={linkCls} activeProps={{ className: activeCls }}>
                    {t(l.key)}
                  </Link>
                </li>
              ))}
              <li className="relative">
                <button type="button" onClick={() => setMore((v) => !v)} className={cn(linkCls, "inline-flex items-center gap-1")}>
                  {t("navigation.more")} <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {more ? (
                  <div className="absolute end-0 mt-2 w-48 rounded-xl border border-nav-border bg-nav p-1 shadow-xl">
                    {extra.map((l) => (
                      <Link key={l.to} to={l.to} onClick={() => setMore(false)} className={cn(linkCls, "block")} activeProps={{ className: activeCls }}>
                        {t(l.key)}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </li>
            </>
          ) : (
            <>
              <li><Link to="/" className={linkCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>{t("navigation.home")}</Link></li>
              <li><a href="#features" className={linkCls}>{t("navigation.features")}</a></li>
              <li><a href="#how" className={linkCls}>{t("navigation.howItWorks")}</a></li>
              <li><a href="#subjects" className={linkCls}>{t("navigation.subjects")}</a></li>
              <li><Link to="/login" className={linkCls}>{t("navigation.login")}</Link></li>
            </>
          )}
        </ul>

        <div className="ms-auto flex shrink-0 items-center gap-2 xl:ms-0">
          {profile ? (
            <span className="hidden items-center gap-1 rounded-xl border border-nav-chip/50 bg-nav-chip/10 px-2.5 py-1.5 font-mono text-xs whitespace-nowrap text-nav-chip 2xl:inline-flex">
              <Zap className="h-3.5 w-3.5" /> {t("common.levelShort", { level: profile.level })} · {profile.xp} {t("navigation.xp")}
            </span>
          ) : null}
          <div className="hidden sm:block">
            <LanguageSelector />
          </div>
          <button
            type="button"
            onClick={theme.toggle}
            aria-label={t("navigation.theme")}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-nav-border text-nav-chip"
          >
            {theme.dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {user ? (
            <button type="button" onClick={logout} className="hidden rounded-xl bg-[image:var(--gradient-brand)] px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground sm:block">
              {t("navigation.logout")}
            </button>
          ) : (
            <Link to="/signup" className="rounded-xl bg-[image:var(--gradient-brand)] px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground">
              {t("navigation.signup")}
            </Link>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label={t("navigation.more")} className="flex h-9 w-9 items-center justify-center rounded-xl border border-nav-border xl:hidden">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open ? (
        <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-nav-border bg-nav p-2 text-nav-foreground shadow-lg xl:hidden">
          <div className="mb-2 sm:hidden">
            <LanguageSelector mobile />
          </div>
          {user ? (
            <>
              {[...mainLinks, ...extra].map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={cn(linkCls, "block")} activeProps={{ className: activeCls }}>
                  {t(l.key)}
                </Link>
              ))}
              <button type="button" onClick={logout} className={cn(linkCls, "block w-full text-start")}>{t("navigation.logout")}</button>
            </>
          ) : (
            <>
              <a href="#features" onClick={() => setOpen(false)} className={cn(linkCls, "block")}>{t("navigation.features")}</a>
              <a href="#how" onClick={() => setOpen(false)} className={cn(linkCls, "block")}>{t("navigation.howItWorks")}</a>
              <a href="#subjects" onClick={() => setOpen(false)} className={cn(linkCls, "block")}>{t("navigation.subjects")}</a>
              <Link to="/login" className={cn(linkCls, "block")}>{t("navigation.login")}</Link>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
