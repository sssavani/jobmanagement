import { StatusBadge } from '@/components/ui/StatusBadge';
import type { JobWorkTask, TaskAssignee } from '@/types';
import { JobWorkTaskStatus } from '@/types';

function getAssignees(task: JobWorkTask): TaskAssignee[] {
  if (task.assignees?.length) return task.assignees;
  if (task.assignedEmployees?.length) {
    return task.assignedEmployees.map((employee, index) => ({
      assignmentId: index,
      employeeId: employee.id,
      employee,
      status: task.status ?? JobWorkTaskStatus.PENDING,
    }));
  }
  if (task.assignedEmployee) {
    return [
      {
        assignmentId: 0,
        employeeId: task.assignedEmployee.id,
        employee: task.assignedEmployee,
        status: task.status ?? JobWorkTaskStatus.PENDING,
      },
    ];
  }
  return [];
}

export function AssigneeStatusList({
  task,
  emptyLabel = 'Unassigned',
}: {
  task: JobWorkTask;
  emptyLabel?: string;
}) {
  const assignees = getAssignees(task);
  if (!assignees.length) {
    return <span className="text-muted">{emptyLabel}</span>;
  }

  return (
    <div className="d-flex flex-column gap-2">
      {assignees.map((assignee) => {
        const name =
          assignee.employee?.name ?? `Employee #${assignee.employeeId}`;
        const code = assignee.employee?.employeeCode
          ? ` (${assignee.employee.employeeCode})`
          : '';
        return (
          <div
            key={`${assignee.assignmentId}-${assignee.employeeId}`}
            className="border rounded px-2 py-1 bg-white"
          >
            <div className="fw-semibold small">
              {name}
              {code}
            </div>
            <div className="d-flex align-items-center gap-2 mt-1">
              <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                Work status:
              </span>
              <StatusBadge status={assignee.status} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
