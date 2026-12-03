
import { Suspense } from "react";
import LoginContent from "./LoginContent";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main
          dir="rtl"
          className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#fbf8f4] px-6 py-16"
        >
          <div className="text-sm text-[#75685f]">
            در حال بارگذاری صفحه ورود...
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
