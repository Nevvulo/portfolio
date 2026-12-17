"use client";

// Client-safe auth API. Server code imports "@/src/lib/auth/server" instead.
export type { AuthUser } from "./types";
export {
  AuthProvider,
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  signInUrl,
  signOut,
  useAuth,
  useUser,
} from "./client";
export { UserButton } from "./user-button";
