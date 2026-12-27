/** Authenticated Firebase session details shared by anonymous and linked users. */
interface AuthenticatedSession {
  /** Firebase UID of the active user. */
  uid: string;
  /** User display name; null when no name is available. */
  displayName: string | null;
  /** Whether the active user has an anonymous Firebase account. */
  isAnonymous: boolean;
}

/**
 * Authentication lifecycle exposed to the rest of the application.
 *
 * A typical anonymous startup follows:
 * `initializing` -> `authenticating` -> `authenticated`.
 *
 * The auth lifecycle drops results from superseded attempts with its `generation`
 * counter, so no state carries an attempt identity.
 *
 * `authenticated` represents any Firebase user. Use `isAnonymous` to distinguish
 * an anonymous user from a linked account.
 */
export type AuthSessionState =
  /** Waiting for Firebase to publish the initial authentication snapshot. */
  | {
      /** Authentication lifecycle discriminant. */
      status: "initializing";
    }
  /**
   * Firebase has no user, so anonymous authentication has started and Tango is
   * waiting for Firebase to publish the resulting user.
   */
  | {
      /** Authentication lifecycle discriminant. */
      status: "authenticating";
    }
  /**
   * Firebase has an active user.
   *
   * Both anonymous and linked users use this state. `isAnonymous` indicates
   * which kind of authenticated user is active.
   */
  | ({
      /** Authentication lifecycle discriminant. */
      status: "authenticated";
    } & AuthenticatedSession)
  /**
   * Authentication or its Firestore data initialization failed.
   */
  | {
      /** Authentication lifecycle discriminant. */
      status: "error";
      /** Initialization source used to choose recovery without changing the original error. */
      source: "auth" | "firestore";
      /** Original startup failure retained for error handling. */
      error: unknown;
    };
