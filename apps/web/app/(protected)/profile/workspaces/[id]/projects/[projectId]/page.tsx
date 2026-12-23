import { ProjectTasksPage } from '@/pages/project-tasks';

export default async function ProjectTasksRoute({
  params,
}: {
  params: Promise<{ id: string; projectId: string }>;
}) {
  const { id, projectId } = await params;
  return <ProjectTasksPage workspaceId={id} projectId={projectId} />;
}
