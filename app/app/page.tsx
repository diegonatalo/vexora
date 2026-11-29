import { Suspense } from "react";
import { AppLoading } from "@/components/app-loading";
import { SignedInEditor } from "@/components/signed-in-editor";

// depende da sessão (veja app/app/layout.tsx)
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<AppLoading />}>
      <SignedInEditor />
    </Suspense>
  );
}
