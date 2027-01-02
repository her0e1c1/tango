import { act, render, screen } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { replaceAuthSession } from "@/entities/auth";
import { AuthProvider } from "./index";
const persistentCache = vi.hoisted(() => ({ unavailable: false }));
vi.mock("@/shared/firebase", () => ({ auth: {}, isPersistentCacheUnavailable: () => persistentCache.unavailable }));
vi.mock("./lifecycle", () => ({ startAuthSession: () => () => undefined }));
describe("Authentication feedback [ACCOUNT-04 SETTINGS-04]", () => {
  beforeEach(() => {
    replaceAuthSession({ status: "initializing" });
    persistentCache.unavailable = false;
  });
  it("withholds editable content until identity is known", () => {
    // Given: Use this case's inputs and any shared test setup.
    // When: Exercise `render` with the prepared inputs.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
    expect(screen.getByText("Starting Tango…")).toBeVisible();
    // When: Exercise `act` with the prepared inputs.
    act(() => replaceAuthSession({ status: "authenticated", uid: "anonymous", isAnonymous: true, displayName: null }));
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Ready")).toBeVisible();
  });
  it("PERSISTENCE-18 blocks an anonymous tab whose device cache is held elsewhere", () => {
    // Given: Firestore fell back to memory because another tab holds the device cache.
    persistentCache.unavailable = true;
    replaceAuthSession({ status: "authenticated", uid: "anonymous", isAnonymous: true, displayName: null });
    // When: The anonymous session reaches the authentication gate.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: The tab explains that it cannot save and offers only a reload.
    expect(screen.getByRole("heading", { level: 1, name: "Can't save in this tab" })).toBeVisible();
    expect(screen.getByText(/Use that one, or close it and reload this tab\./)).toBeVisible();
    // Firestore reports a full disk the same way, so the explanation covers it before suggesting deletion.
    expect(
      screen.getByText(/Free up space on this device and reload .* If this keeps happening, delete/)
    ).toBeVisible();
    expect(screen.getByText(/If this keeps happening, delete Tango's site data/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
  });
  it("PERSISTENCE-18 keeps a linked account usable in a tab without the device cache", () => {
    // Given: Firestore fell back to memory, and the session belongs to a linked account.
    persistentCache.unavailable = true;
    replaceAuthSession({ status: "authenticated", uid: "linked", isAnonymous: false, displayName: "Linked" });
    // When: The linked session reaches the authentication gate.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: The tab shows the app instead of the cannot-save notice.
    expect(screen.getByText("Ready")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Can't save in this tab" })).not.toBeInTheDocument();
  });
  it("NAVIGATION-22 offers local data recovery on Firestore initialization failure", () => {
    // Given: Use this case's inputs and any shared test setup.
    replaceAuthSession({ status: "error", source: "firestore", error: new Error("storage failure") });
    // When: Exercise `render` with the prepared inputs.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText("Unable to start Tango")).toBeVisible();
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText(/The Service Worker and app cache are kept/)).toBeVisible();
    expect(screen.getByText(/Authentication or saved data could not be initialized.*storage failure/)).toBeVisible();
    expect(screen.getByText(/Anonymous data cannot be recovered/)).toBeVisible();
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
  });
  it("PLAYWRIGHT-APPLICATION-73 names a full browser storage and how to continue", () => {
    // Given: The confirmed Cards did not fit into IndexedDB, whose error has no message.
    replaceAuthSession({ status: "error", source: "firestore", error: new DOMException("", "QuotaExceededError") });
    // When: The failed session reaches the authentication gate.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: The reason replaces the general one, while both recovery actions stay available.
    expect(
      screen.getByText(/^Your browser is out of storage space\. Free up space on this device, then reload/)
    ).toBeVisible();
    expect(screen.queryByText(/could not be initialized/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear local data and reload" })).toBeVisible();
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
  });
  it("NAVIGATION-03 keeps authentication failures reload-only", () => {
    // Given: Use this case's inputs and any shared test setup.
    replaceAuthSession({ status: "error", source: "auth", error: new Error("sign-in failed") });
    // When: Exercise `render` with the prepared inputs.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: Verify the expected result in the assertions below.
    expect(screen.getByText(/sign-in failed/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Clear local data and reload" })).not.toBeInTheDocument();
  });
  it("PLAYWRIGHT-APPLICATION-72 explains a failed connection without suggesting to delete data", () => {
    // Given: Anonymous sign-in could not reach the authentication server.
    const error = new FirebaseError("auth/network-request-failed", "Firebase: Error (auth/network-request-failed).");
    replaceAuthSession({ status: "error", source: "auth", error });
    // When: The failed session reaches the authentication gate.
    render(
      <AuthProvider>
        <p>Ready</p>
      </AuthProvider>
    );
    // Then: The alert holds only the connection advice and a reload.
    expect(screen.getByRole("heading", { level: 1, name: "Unable to start Tango" })).toBeVisible();
    expect(
      screen.getByText("Tango couldn't connect to the server. Check your internet connection, then reload.")
    ).toBeVisible();
    expect(screen.queryByText(/delete|Firebase/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Reload"]);
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
  });
});
