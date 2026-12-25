import { AuthErrorCode } from "./errors";

/**
 * Google account-linking decision logic.
 *
 * Rules:
 *  1. `emailVerified !== true`          -> reject with EMAIL_NOT_VERIFIED.
 *  2. Email exists and linked to Google -> sign in (idempotent).
 *  3. Email exists but not linked       -> link googleId after confirmation;
 *     an email linked to a different Google id is ACCOUNT_LINK_CONFLICT.
 *  4. Email does not exist              -> create a new patient account.
 *
 * Every step is idempotent: retrying with the same Google profile never creates
 * a duplicate account and always converges on the same user.
 */

export interface GoogleProfile {
  googleId: string;
  email: string;
  emailVerified: boolean;
  fullName?: string | null;
}

export interface ExistingAccount {
  id: string | number;
  email: string;
  googleId?: string | null;
  role?: string;
  fullName?: string | null;
}

export interface LinkAccountStore {
  findByGoogleId(googleId: string): ExistingAccount | null | Promise<ExistingAccount | null>;
  findByEmail(email: string): ExistingAccount | null | Promise<ExistingAccount | null>;
  linkGoogleId(
    userId: string | number,
    googleId: string,
  ): ExistingAccount | null | Promise<ExistingAccount | null>;
  createPatient(input: {
    email: string;
    fullName: string;
    googleId: string;
  }): ExistingAccount | Promise<ExistingAccount>;
}

export type LinkAccountResult =
  | {
      action: "reject";
      code: typeof AuthErrorCode.EMAIL_NOT_VERIFIED | typeof AuthErrorCode.ACCOUNT_LINK_CONFLICT;
    }
  | { action: "login"; user: ExistingAccount; linked: true }
  | { action: "link_required"; user: ExistingAccount }
  | { action: "create"; user: ExistingAccount };

export interface ResolveOptions {
  /** True after the user explicitly confirmed ownership of the existing account. */
  confirmed?: boolean;
}

export async function resolveGoogleAccount(
  profile: GoogleProfile,
  store: LinkAccountStore,
  options: ResolveOptions = {},
): Promise<LinkAccountResult> {
  // 1. Unverified email is never trusted, even if Google returned it.
  if (profile.emailVerified !== true) {
    return { action: "reject", code: AuthErrorCode.EMAIL_NOT_VERIFIED };
  }

  const googleId = profile.googleId;
  const email = String(profile.email || "").trim().toLowerCase();

  if (!googleId || !email) {
    return { action: "reject", code: AuthErrorCode.ACCOUNT_LINK_CONFLICT };
  }

  // 2. Already linked to this Google id -> login (idempotent retry).
  const byGoogle = await store.findByGoogleId(googleId);
  if (byGoogle) {
    return { action: "login", user: byGoogle, linked: true };
  }

  const byEmail = await store.findByEmail(email);

  // 3. Existing account with the same email.
  if (byEmail) {
    if (byEmail.googleId === googleId) {
      return { action: "login", user: byEmail, linked: true };
    }
    if (byEmail.googleId && byEmail.googleId !== googleId) {
      return { action: "reject", code: AuthErrorCode.ACCOUNT_LINK_CONFLICT };
    }
    if (options.confirmed !== true) {
      return { action: "link_required", user: byEmail };
    }
    const linked = await store.linkGoogleId(byEmail.id, googleId);
    if (!linked) {
      return { action: "reject", code: AuthErrorCode.ACCOUNT_LINK_CONFLICT };
    }
    return { action: "login", user: linked, linked: true };
  }

  // 4. Brand new account -> create a patient account only.
  const created = await store.createPatient({
    email,
    fullName: (profile.fullName || "").trim() || email,
    googleId,
  });
  return { action: "create", user: created };
}

/** Confirmed linking flow (after password ownership verification). */
export async function confirmAndLinkGoogleAccount(
  profile: GoogleProfile,
  store: LinkAccountStore,
): Promise<LinkAccountResult> {
  return resolveGoogleAccount(profile, store, { confirmed: true });
}
