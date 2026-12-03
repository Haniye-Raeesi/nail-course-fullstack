"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { PlayCircle, ShieldCheck } from "lucide-react";

type SpotPlayerInstance = {
  Open: (key: string, course?: string, item?: string) => Promise<void>;
  Hide: () => void | Promise<void>;
};

declare global {
  interface Window {
    SpotPlayer?: new (
      element: HTMLElement,
      cookieUrl: string,
      option: boolean,
    ) => SpotPlayerInstance;
  }
}

type SpotPlayerFrameProps = {
  videoId?: string | null;
  lessonId?: string;
  licenseKey?: string | null;
  spotPlayerCourseId?: string | null;
};

export default function SpotPlayerFrame({
  videoId,
  lessonId,
  licenseKey,
  spotPlayerCourseId,
}: SpotPlayerFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<SpotPlayerInstance | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (
      !scriptReady ||
      !containerRef.current ||
      !licenseKey ||
      !spotPlayerCourseId
    ) {
      return;
    }

    let cancelled = false;
    let player: SpotPlayerInstance | null = null;

    async function openPlayer() {
      try {
        setError("");

        if (!licenseKey || !spotPlayerCourseId || !videoId) {
          throw new Error("اطلاعات لایسنس، دوره یا ویدئو ناقص است.");
        }

        if (!window.SpotPlayer || !containerRef.current) {
          throw new Error("کتابخانه پلیر بارگذاری نشده است.");
        }

        player = new window.SpotPlayer(containerRef.current, "/spotx", false);

        playerRef.current = player;

        await player.Open(licenseKey, spotPlayerCourseId, videoId);

        if (cancelled && player) {
          await player.Hide();
        }
      } catch (err) {
        if (!cancelled) {
          console.error("SpotPlayer initialization failed:", err);
          setError(
            err instanceof Error ? err.message : "پخش ویدئو ناموفق بود.",
          );
        }
      }
    }

    void openPlayer();

    return () => {
      cancelled = true;

      const currentPlayer = player;
      if (playerRef.current === currentPlayer) {
        playerRef.current = null;
      }

      if (currentPlayer) {
        void Promise.resolve(currentPlayer.Hide()).catch(() => {});
      }
    };
  }, [scriptReady, licenseKey, spotPlayerCourseId, videoId]);
  console.log("SpotPlayerFrame rendered");
  return (
    
    <section className="w-full" dir="rtl">
      <p>SpotPlayerFrame is rendered</p>
      <Script
        id="spotplayer-web-api"
        src="https://app.spotplayer.ir/assets/js/app-api.js?2e6aeca996735e169b2604a20e68888f"
        strategy="afterInteractive"
        onLoad={() => {
          console.log("SpotPlayer script loaded");
          console.log("SpotPlayer type:", typeof window.SpotPlayer);
          setScriptReady(true);
        }}
        onError={(event) => {
          console.error("SpotPlayer script failed:", event);
          setError("بارگذاری کتابخانه SpotPlayer ناموفق بود.");
        }}
      />

      <div className="relative aspect-video overflow-hidden rounded-[1.5rem] bg-[#211d1a]">
        <div ref={containerRef} className="h-full w-full" />

        {(!licenseKey || !spotPlayerCourseId) && (
          <div className="absolute inset-0 grid place-items-center bg-[#211d1a] p-6 text-center text-white">
            <div>
              <PlayCircle className="mx-auto h-12 w-12" />

              <p className="mt-4 font-black">
                اتصال پلیر در انتظار اطلاعات دسترسی است
              </p>

              <p className="mt-2 text-sm leading-7 text-white/70">
                برای پخش، لایسنس کاربر و شناسه دوره SpotPlayer باید از API
                دریافت شوند.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs">
                <ShieldCheck className="h-4 w-4" />
                دسترسی کنترل‌شده هنرجو
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm leading-7 text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
