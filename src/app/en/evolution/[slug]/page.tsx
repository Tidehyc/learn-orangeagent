import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import { EvolutionDetailView } from '@/components/pages/EvolutionDetailView';

export function generateStaticParams() {
  return EVOLUTIONS_EN.map((track) => ({ slug: track.id }));
}

export default async function EnEvolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EvolutionDetailView locale="en" slug={slug} />;
}
