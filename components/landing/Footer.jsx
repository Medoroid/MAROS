"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Pill, Mail, Phone, MapPin, Globe, Code, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const subscribeToNothing = () => () => {};
const getCurrentYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

export const Footer = () => {
  const currentYear = useSyncExternalStore(subscribeToNothing, getCurrentYear, getServerYear);

  const footerLinks = {
    المنصة: [
      { label: "الرئيسية", href: "/" },
      { label: "كيف تعمل", href: "#how-it-works" },
      { label: "المميزات", href: "#features" },
      { label: "الأسئلة الشائعة", href: "#faq" },
    ],
    الأدوار: [
      { label: "بوابة المريض", href: "/auth/patient/login" },
      { label: "بوابة الصيدلي", href: "/auth/pharmacist/login" },
      { label: "بوابة المخزن", href: "/auth/warehouse/login" },
      { label: "لوحة الإدارة", href: "/admin/login" },
    ],
    الدعم: [
      { label: "اتصل بنا", href: "#contact" },
      { label: "الشروط والأحكام", href: "#terms" },
      { label: "سياسة الخصوصية", href: "#privacy" },
      { label: "الأسئلة الشائعة", href: "#faq" },
    ],
    المطورين: [
      { label: "توثيق API", href: "#api-docs" },
      { label: "دليل التكامل", href: "#integration" },
      { label: "GitHub", href: "https://github.com", external: true },
      { label: "الإبلاغ عن خطأ", href: "#bug-report" },
    ],
  };

  const socialLinks = [
    { icon: Globe, href: "https://maro.demo", label: "الموقع الرسمي" },
    { icon: Code, href: "https://github.com", label: "المستودع" },
    { icon: Heart, href: "#", label: "صنع بحب" },
  ];

  const contactInfo = [
    { icon: Mail, text: "info@maro.demo", href: "mailto:info@maro.demo" },
    { icon: Phone, text: "+20 2 1234 5678", href: "tel:+20212345678" },
    { icon: MapPin, text: "القاهرة، مصر - منطقة تجارية تجريبية", href: "#" },
  ];

  return (
    <footer className="bg-navy text-white/90" role="contentinfo">
      <div className="mx-auto max-w-6xl px-4 md:px-6 py-12 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="MARO - الرئيسية">
              <div className="size-10 rounded-xl bg-white/10 flex items-center justify-center">
                <Pill className="size-6 text-white" />
              </div>
              <span className="font-brand text-xl font-bold tracking-wide">MARO</span>
            </Link>
            <p className="text-sm text-white/60 leading-relaxed mb-6">
              منصة الأدوية المتكاملة في مصر. تربط المرضى بالصيدليات والمخازن في منظومة رقمية واحدة.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="size-10 rounded-lg bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 hover:text-white transition-colors"
                >
                  <social.icon className="size-5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <nav key={category} aria-label={category}>
              <h3 className="font-semibold text-white mb-4">{category}</h3>
              <ul className="space-y-3" role="list">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      className="text-sm text-white/70 hover:text-white transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Contact Info */}
        <div className="border-t border-white/10 pt-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {contactInfo.map((contact) => (
              <a
                key={contact.text}
                href={contact.href}
                className="flex items-center gap-3 text-sm text-white/70 hover:text-white transition-colors"
              >
                <span className="size-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                  <contact.icon className="size-5" aria-hidden="true" />
                </span>
                <span>{contact.text}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t border-white/10 pt-8">
          <p className="text-sm text-white/50 text-center md:text-start">
            © {currentYear} MARO. جميع الحقوق محفوظة. نسخة تجريبية — بيانات وهمية.
          </p>
          <div className="flex items-center gap-6 text-sm text-white/50">
            <span>مصنوع بـ Next.js 16 + React 19 + Tailwind CSS v4</span>
            <span className="flex items-center gap-1.5">
              <Pill className="size-4 text-teal" aria-hidden="true" />
              منصة تجريبية
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};