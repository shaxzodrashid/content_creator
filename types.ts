
export enum StepStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ERROR = 'error',
}

export interface ResearchStep {
  title: string;
  status: StepStatus;
}

export interface Source {
  uri: string;
  title: string;
}
