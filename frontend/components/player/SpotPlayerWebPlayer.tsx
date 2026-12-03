
"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type SpotPlayerInstance = {
  Open: (
    key: string,
    course?: string,
    item?: string
  ) => Promise<void>;
  Hide: () => void | Promise<void>;
};

declare global {
  interface Window {
    SpotPlayer?: new (
      element: HTMLElement,
      cookieUrl: string,
      option: boolean
    ) => SpotPlayerInstance;
  }
}

type Props = {
  licenseKey: string;
  spotPlayerCourseId: string;
  spotPlayerItemId?: string;
};

export default function SpotPlayerWebPlayer({
  licenseKey,
  spotPlayerCourseId,
  spotPlayerItemId,
}: Props) {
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

    const initialize = async () => {
      try {
        setError("");

        if (!window.SpotPlayer) {
          throw new Error("کتابخانه پلیر SpotPlayer بارگذاری نشده است.");
        }

        const player = new window.SpotPlayer(
          containerRef.current!,
          "/spotx",
          false
        );

        playerRef.current = player;

        await player.Open(
          licenseKey,
          spotPlayerCourseId,
          spotPlayerItemId
        );

        if (cancelled) {
          await player.Hide();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "راه‌اندازی پلیر ناموفق بود."
          );
        }
      }
    };

    void initialize();

    return () => {
      cancelled = true;

      const player = playerRef.current;
      playerRef.current = null;

      if (player) {
        void Promise.resolve(player.Hide()).catch(() => {});
      }
    };
  }, [
    scriptReady,
    licenseKey,
    spotPlayerCourseId,
    spotPlayerItemId,
  ]);

  return (
    <section dir="rtl" className="w-full">
      <Script
        src="https://app.spotplayer.ir/assets/js/app-api.js?2e6aeca996735e169b2604a20e68888f"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() =>
          setError("بارگذاری اسکریپت SpotPlayer ناموفق بود.")
        }
      />

      <div
        ref={containerRef}
        className="min-h-[260px] w-full overflow-hidden rounded-xl bg-stone-100"
      />

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
