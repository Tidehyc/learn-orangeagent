import { LESSONS_EN } from '@/content/en/lessons';
import { LessonPageView } from '@/components/pages/LessonPageView';

export function generateStaticParams() {
  return LESSONS_EN.map((lesson) => ({ slug: lesson.id }));
}

export default async function EnLessonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <LessonPageView locale="en" slug={slug} />;
}
