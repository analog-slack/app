import { WorkspacePage } from '@/pages/workspace';

export default async function WorkspaceRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkspacePage id={id} />;
}
