
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import SpotPlayerFrame from "@/components/learning/SpotPlayerFrame";

type LicenseResponse = {
  spotPlayerLicenseId: string;
  licenseKey: string;
  licenseUrl: string;
  isTest: boolean;
};

type Props = {
  courseId: string;
  videoId?: string | null;
  lessonId: string;
  spotPlayerCourseId?: string | null;
};

export default function SpotPlayerWeb({
  courseId,
  videoId,
  lessonId,
  spotPlayerCourseId,
}: Props) {
  const [license, setLicense] = useState<LicenseResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadLicense() {
      try {
        setLoading(true);
        setError("");

        const result = await apiFetch<LicenseResponse>(
          `/SpotPlayer/my-license/${courseId}`,
        );
        console.log("License returned by API:", result);

        if (active) {
          setLicense(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "دریافت لایسنس SpotPlayer ناموفق بود.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadLicense();

    return () => {
      active = false;
    };
  }, [courseId]);

  return (
    <div className="space-y-5">
      {loading && (
        <p className="rounded-xl bg-[#f3e9e2] p-4 text-sm text-[#716760]">
          در حال آماده‌سازی پخش ویدئو…
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {!loading && !error && license && (
        <>
          {!videoId ? (
            <p className="rounded-xl bg-[#f3e9e2] p-4 text-sm leading-7 text-[#716760]">
              برای این جلسه هنوز شناسه ویدئوی SpotPlayer ثبت نشده است.
            </p>
          ) : !spotPlayerCourseId ? (
            <p className="rounded-xl bg-[#f3e9e2] p-4 text-sm leading-7 text-[#716760]">
              شناسه دوره SpotPlayer دریافت نشده است.
            </p>
          ) : (
            
            // <SpotPlayerFrame
            //   videoId={videoId}
            //   lessonId={lessonId}
            //   licenseKey={license.licenseKey}
            //   spotPlayerCourseId={spotPlayerCourseId}
            // />

            <>
        {console.log(
          "SpotPlayer license length:",
          license.licenseKey.length
        )}
        {console.log(
          "SpotPlayer course ID:",
          spotPlayerCourseId
        )}

        <SpotPlayerFrame
          videoId={videoId}
          lessonId={lessonId}
          licenseKey={license.licenseKey}
          spotPlayerCourseId={spotPlayerCourseId}
        />
      </>

          )}
        </>
      )}
    </div>
  );
}
