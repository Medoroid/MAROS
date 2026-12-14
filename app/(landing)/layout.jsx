export const metadata = {
  title: "MARO — منصة الأدوية المتكاملة",
  description: "منصة MARO تربط المرضى بالصيدليات ومخازن الأدوية في مصر. ابحث عن أدويتك، قارن الأسعار، وأدر المخزون والتوريد في مكان واحد.",
  keywords: ["أدوية", "صيدليات", "مخازن", "مصر", "منصة طبية", "توريد أدوية"],
  authors: [{ name: "MARO Team" }],
  openGraph: {
    title: "MARO — منصة الأدوية المتكاملة",
    description: "منصة MARO تربط المرضى بالصيدليات ومخازن الأدوية في مصر.",
    type: "website",
    locale: "ar_EG",
  },
};

export default function LandingLayout({ children }) {
  return children;
}
