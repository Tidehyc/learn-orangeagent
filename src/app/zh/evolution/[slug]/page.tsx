import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EvolutionDetailView } from '@/components/pages/EvolutionDetailView';

export function generateStaticParams() {
  return EVOLUTIONS_ZH.map((track) => ({ slug: track.id }));
}

export default async function ZhEvolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EvolutionDetailView locale="zh" slug={slug} />;
}
