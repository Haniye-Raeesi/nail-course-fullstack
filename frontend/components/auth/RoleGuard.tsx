"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasStudentRole, hasTeacherRole } from "@/lib/auth";

type RoleGuardProps = {
  role: "Student" | "Teacher";
  children: React.ReactNode;
};

export default function RoleGuard({ role, children }: RoleGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const allowed = role === "Teacher" ? hasTeacherRole() : hasStudentRole();

    if (!allowed) {
      router.replace(role === "Teacher" ? "/dashboard" : "/teacher");
      return;
    }

    setAuthorized(true);
  }, [role, router]);

  if (!authorized) {
    return (
      <main
        dir="rtl"
        className="grid min-h-[50vh] place-items-center bg-[#fbf8f4]"
      >
        <p className="text-sm font-bold text-[#8d6a55]">
          در حال بررسی سطح دسترسی...
        </p>
      </main>
    );
  }

  return <>{children}</>;
}
