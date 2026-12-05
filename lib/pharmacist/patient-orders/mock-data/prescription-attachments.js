/**
 * Synthetic, locally stored prescription previews. These are clearly labelled
 * demo SVG placeholders — not real prescriptions and not uploaded to a server.
 */
export const DEMO_ATTACHMENT_URL = "/images/demo-prescription.svg";

export const attachments = [
  {
    id: "rx-demo-01",
    fileName: "prescription-demo-01.svg",
    mimeType: "image/svg+xml",
    url: DEMO_ATTACHMENT_URL,
    label: "روشتة تجريبية ١ — لا بيانات طبية حقيقية",
    sizeLabel: "عينة محلية",
  },
  {
    id: "rx-demo-02",
    fileName: "prescription-demo-02.svg",
    mimeType: "image/svg+xml",
    url: DEMO_ATTACHMENT_URL,
    label: "روشتة تجريبية ٢ — لا بيانات طبية حقيقية",
    sizeLabel: "عينة محلية",
  },
];

export function getAttachment(id) {
  return attachments.find((a) => a.id === id) ?? null;
}
