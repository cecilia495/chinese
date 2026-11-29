"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesColumnIncreasing, Home, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function StudentNavigation({ locale }: { locale: Locale }) {
  const path = usePathname();
  if (path.startsWith("/teacher")) return null;
  const labels = locale === "zh"
    ? ["首页", "学习中文", "AI 对话", "我的学习"]
    : ["Home", "Learn Chinese", "AI conversation", "My learning"];
  const destinations = [
    { href: "/", icon: Home, active: path === "/" },
    { href: "/learn/topics", icon: BookOpen, active: path.startsWith("/learn") },
    { href: "/talk", icon: MessageCircle, active: path.startsWith("/talk") || path.startsWith("/topics") },
    { href: "/progress", icon: ChartNoAxesColumnIncreasing, active: path.startsWith("/progress") || path.startsWith("/vocabulary") },
  ];
  return <nav className="student-mobile-nav" aria-label={locale === "zh" ? "学生导航" : "Student navigation"}>
    {destinations.map(({ href, icon: Icon, active }, index) => (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={20} aria-hidden="true" />{labels[index]}</Link>
    ))}
  </nav>;
}
