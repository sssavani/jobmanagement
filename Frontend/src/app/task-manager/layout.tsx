import { TaskManagerPortalShell } from '@/components/layout/TaskManagerPortalShell';

export default function TaskManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TaskManagerPortalShell>{children}</TaskManagerPortalShell>;
}