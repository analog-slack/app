'use client';

import { ProjectTasks } from '@/widgets/workspace';

export function ProjectTasksPage({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) {
  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <ProjectTasks workspaceId={workspaceId} projectId={projectId} />
      </div>
    </div>
  );
}
