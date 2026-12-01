/**
 * Auth flows (forgot / reset password) without the public chrome or
 * master redirects that would interrupt recovery sessions.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main>{children}</main>;
}
