import { describe, expect, it } from "vitest";
import {
  confirmAndLinkGoogleAccount,
  resolveGoogleAccount,
  type ExistingAccount,
  type LinkAccountStore,
} from "@/lib/auth/link-account";
import { AuthErrorCode } from "@/lib/auth/errors";

function createMemoryStore(seed: ExistingAccount[] = []) {
  const accounts = new Map<string, ExistingAccount>();
  for (const account of seed) accounts.set(String(account.id), { ...account });
  let nextId = seed.length + 1;

  const store: LinkAccountStore = {
    findByGoogleId(googleId) {
      for (const account of accounts.values()) {
        if (account.googleId === googleId) return account;
      }
      return null;
    },
    findByEmail(email) {
      const normalized = email.trim().toLowerCase();
      for (const account of accounts.values()) {
        if (account.email.toLowerCase() === normalized) return account;
      }
      return null;
    },
    linkGoogleId(userId, googleId) {
      const account = accounts.get(String(userId));
      if (!account) return null;
      if (account.googleId && account.googleId !== googleId) return null;
      account.googleId = googleId;
      return account;
    },
    createPatient(input) {
      const account: ExistingAccount = {
        id: nextId++,
        email: input.email,
        fullName: input.fullName,
        role: "patient",
        googleId: input.googleId,
      };
      accounts.set(String(account.id), account);
      return account;
    },
  };

  return { store, accounts };
}

const verifiedProfile = (overrides = {}) => ({
  googleId: "google-1",
  email: "patient@example.com",
  emailVerified: true,
  fullName: "Patient One",
  ...overrides,
});

describe("resolveGoogleAccount — account linking rules", () => {
  it("1. rejects when email_verified !== true", async () => {
    const { store, accounts } = createMemoryStore();
    const result = await resolveGoogleAccount(
      verifiedProfile({ emailVerified: false }),
      store,
    );
    expect(result).toEqual({
      action: "reject",
      code: AuthErrorCode.EMAIL_NOT_VERIFIED,
    });
    expect(accounts.size).toBe(0);
  });

  it("1b. rejects when emailVerified is missing", async () => {
    const { store } = createMemoryStore();
    const result = await resolveGoogleAccount(
      verifiedProfile({ emailVerified: undefined as unknown as boolean }),
      store,
    );
    expect(result.action).toBe("reject");
    if (result.action === "reject") {
      expect(result.code).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);
    }
  });

  it("2. logs in when the email is already linked to this Google id", async () => {
    const { store, accounts } = createMemoryStore([
      { id: 1, email: "patient@example.com", googleId: "google-1", role: "patient" },
    ]);
    const result = await resolveGoogleAccount(verifiedProfile(), store);
    expect(result.action).toBe("login");
    if (result.action === "login") {
      expect(result.linked).toBe(true);
      expect(result.user.id).toBe(1);
    }
    expect(accounts.size).toBe(1);
  });

  it("2b. logs in by googleId even if the email changed on Google", async () => {
    const { store } = createMemoryStore([
      { id: 1, email: "old@example.com", googleId: "google-1", role: "patient" },
    ]);
    const result = await resolveGoogleAccount(
      verifiedProfile({ email: "new@example.com" }),
      store,
    );
    expect(result.action).toBe("login");
  });

  it("3a. requires confirmation when the email exists but is not linked", async () => {
    const { store, accounts } = createMemoryStore([
      { id: 1, email: "patient@example.com", googleId: null, role: "patient" },
    ]);
    const result = await resolveGoogleAccount(verifiedProfile(), store);
    expect(result.action).toBe("link_required");
    if (result.action === "link_required") {
      expect(result.user.id).toBe(1);
    }
    expect(accounts.get("1")?.googleId).toBeNull();
  });

  it("3b. links after confirmation and logs in, preserving the role", async () => {
    const { store, accounts } = createMemoryStore([
      { id: 1, email: "patient@example.com", googleId: null, role: "patient" },
    ]);
    const result = await confirmAndLinkGoogleAccount(verifiedProfile(), store);
    expect(result.action).toBe("login");
    if (result.action === "login") {
      expect(result.user.id).toBe(1);
      expect(result.user.role).toBe("patient");
      expect(result.user.googleId).toBe("google-1");
    }
    expect(accounts.size).toBe(1);
  });

  it("3c. is idempotent when confirmation is repeated", async () => {
    const { store, accounts } = createMemoryStore([
      { id: 1, email: "patient@example.com", googleId: null, role: "patient" },
    ]);
    const first = await confirmAndLinkGoogleAccount(verifiedProfile(), store);
    const second = await confirmAndLinkGoogleAccount(verifiedProfile(), store);
    const third = await resolveGoogleAccount(verifiedProfile(), store, { confirmed: true });
    expect(first.action).toBe("login");
    expect(second.action).toBe("login");
    expect(third.action).toBe("login");
    expect(accounts.size).toBe(1);
  });

  it("3d. rejects with ACCOUNT_LINK_CONFLICT when linked to a different Google id", async () => {
    const { store } = createMemoryStore([
      { id: 1, email: "patient@example.com", googleId: "google-other", role: "patient" },
    ]);
    const result = await resolveGoogleAccount(
      verifiedProfile(),
      store,
      { confirmed: true },
    );
    expect(result).toEqual({
      action: "reject",
      code: AuthErrorCode.ACCOUNT_LINK_CONFLICT,
    });
  });

  it("4. creates a new patient account when the email does not exist", async () => {
    const { store, accounts } = createMemoryStore();
    const result = await resolveGoogleAccount(verifiedProfile(), store);
    expect(result.action).toBe("create");
    if (result.action === "create") {
      expect(result.user.email).toBe("patient@example.com");
      expect(result.user.googleId).toBe("google-1");
      expect(result.user.role).toBe("patient");
    }
    expect(accounts.size).toBe(1);
  });

  it("4b. is idempotent on retry after creation (no duplicate account)", async () => {
    const { store, accounts } = createMemoryStore();
    const first = await resolveGoogleAccount(verifiedProfile(), store);
    const second = await resolveGoogleAccount(verifiedProfile(), store);
    expect(first.action).toBe("create");
    expect(second.action).toBe("login");
    expect(accounts.size).toBe(1);
  });

  it("normalizes email casing for matching", async () => {
    const { store } = createMemoryStore([
      { id: 1, email: "Patient@Example.com", googleId: null, role: "patient" },
    ]);
    const result = await resolveGoogleAccount(
      verifiedProfile({ email: "  PATIENT@example.com " }),
      store,
    );
    expect(result.action).toBe("link_required");
  });
});
