
import { apiFetch } from "@/lib/api";

export interface ApiCourse {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  thumbnailUrl: string | null;
  isPublished: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  lessonsCount: number;
  durationInMinutes: number;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  oldPrice?: number;
  category: string;
  level: string;
  lessons: number;
  duration: string;
  rating: number;
  students: number;
  badge?: string;
  featured?: boolean;
  image: string;
  discount?: number;
}

export async function getPublishedCourses(): Promise<Course[]> {
  const courses = await apiFetch<ApiCourse[]>("/Courses");

  return courses
    .filter((course) => course.isPublished)
    .map((course) => ({
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      price: course.price,
      category: course.category.name,
      level: "همه سطوح",
      lessons: course.lessonsCount,
      duration: formatDuration(course.durationInMinutes),
      rating: 0,
      students: 0,
      image: course.thumbnailUrl || "/images/courses/course-placeholder.jpg",
    }));
}

function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes.toLocaleString("fa-IR")} دقیقه`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours.toLocaleString("fa-IR")} ساعت`;
  }

  return `${hours.toLocaleString("fa-IR")} ساعت و ${remainingMinutes.toLocaleString("fa-IR")} دقیقه`;
}
