import { Sala } from './Sala';

export const metadata = { title: 'Sala do pregão · Mascate B2B' };

export default async function Page({ params }: { params: Promise<{ pregaoId: string }> }) {
  const { pregaoId } = await params;
  return <Sala pregaoId={pregaoId} />;
}
