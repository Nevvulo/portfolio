import Head from "next/head";
import { NotFound } from "@/components/editorial/NotFound";

/** Pages Router 404 — the same page app/not-found.tsx renders for unknown URLs */
export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>Not found | Nevulo</title>
      </Head>
      <NotFound />
    </>
  );
}
