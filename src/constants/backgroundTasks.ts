export const BACKGROUND_TASK_IDS = {
  financeMaintenance: 'finance-maintenance-task',
} as const;

export type BackgroundTaskId = typeof BACKGROUND_TASK_IDS[keyof typeof BACKGROUND_TASK_IDS];

export const BACKGROUND_TASK_LABELS: Record<BackgroundTaskId, string> = {
  [BACKGROUND_TASK_IDS.financeMaintenance]: 'Finance Maintenance',
};


