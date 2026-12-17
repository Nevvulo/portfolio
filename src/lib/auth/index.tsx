"use client";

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
// Client-safe auth API. Server code imports "@/src/lib/auth/server" instead.
export type { AuthUser } from "./types";
export { UserButton } from "./user-button";
