
/** Root layout is deliberately pass-through: the dashboard route group owns
 * the guarded shell and the login pages provide their own full-screen layout. */
export default function AdminRootLayout({ children }) {
  return children;
}
