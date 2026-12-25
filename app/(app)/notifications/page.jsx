import { redirect } from "next/navigation";

/** Notifications page — redirects to patient notifications. */
export default function NotificationsPage() {
  redirect("/patient/notifications");
}