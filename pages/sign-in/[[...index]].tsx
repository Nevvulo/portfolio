import { AuthEntry } from "@/components/auth/AuthEntry";

/** /sign-in: the branded doorway to the hosted login (see AuthEntry) */
export default function SignInPage() {
  return <AuthEntry mode="sign-in" />;
}
