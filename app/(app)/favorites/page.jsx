import { redirect } from "next/navigation";

/** Favorites page — redirects to patient saved medicines. */
export default function FavoritesPage() {
  redirect("/patient/saved-medicines");
}