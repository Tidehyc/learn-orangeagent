import { LESSONS_ZH } from '@/content/zh/lessons';
import { LessonPageView } from '@/components/pages/LessonPageView';

export function generateStaticParams() {
  return LESSONS_ZH.map((lesson) => ({ slug: lesson.id }));
}

export default async function ZhLessonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <LessonPageView locale="zh" slug={slug} />;
}
