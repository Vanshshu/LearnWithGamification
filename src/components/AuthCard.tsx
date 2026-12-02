import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/LanguageSelector";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 rounded-xl bg-nav p-1 text-nav-foreground">
        <LanguageSelector />
      </div>
      <Link to="/" className="mb-6 flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <GraduationCap className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-sm leading-tight font-semibold">
          {t("navigation.brandName")}
          <span className="block text-xs font-normal text-muted-foreground">{t("navigation.brandSubtitle")}</span>
        </span>
      </Link>
      <div className="surface-card w-full max-w-sm p-6">
        <h1 className="text-2xl">{title}</h1>
        {subtitle ? <p className="mt-1 mb-4 text-sm text-muted-foreground">{subtitle}</p> : <div className="mb-4" />}
        {children}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">{t("common.appName")}</p>
    </div>
  );
}
