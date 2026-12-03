
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import {
  getPublishedCourses,
  type Course,
} from "@/lib/courses";
import CourseCard from "./CourseCard";

export default function PopularCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCourses() {
      try {
        const data = await getPublishedCourses();

        if (active) {
          setCourses(data.slice(0, 4));
        }
      } catch (err) {
        console.error("Failed to load popular courses:", err);

        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold text-pink-500">
            دوره‌های آموزشی
          </span>

          <h2 className="mt-2 text-2xl font-black text-[#211b1d] sm:text-3xl">
            دوره‌های تخصصی NailCourse
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-7 text-gray-500">
            دوره‌های منتشرشده را مشاهده کن و آموزش موردنظرت را انتخاب کن.
          </p>
        </div>

        <Link
          href="/courses"
          className="group flex w-fit items-center text-xs font-bold text-pink-600"
        >
          مشاهده همه دوره‌ها
          <ArrowLeft className="mr-2 h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
        </Link>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-gray-500">
          در حال دریافت دوره‌ها...
        </p>
      ) : error ? (
        <p className="py-10 text-center text-sm text-red-600">
          دریافت دوره‌ها ناموفق بود. اتصال API را بررسی کن.
        </p>
      ) : courses.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-gray-500">
          هنوز دوره‌ای برای نمایش منتشر نشده است.
        </p>
      )}
    </section>
  );
}
