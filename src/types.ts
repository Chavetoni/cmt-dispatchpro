
export interface Technician {
  id: string;
  name: string;
  email: string;
  status: 'Available' | 'On-Site' | 'Traveling' | 'Off-Duty';
  currentAssignment?: string;
  avatar: string;
  certs: string[];
}

export interface Project {
  id: string;
  name: string;
  client: string;
  status: 'In Progress' | 'Scheduled' | 'On Hold' | 'Completed';
  technicians: string[]; // Image URLs
  description: string;
}

export interface Report {
  id: string;
  projectId: string; // "PRJ-001"
  projectName: string;
  type: string;
  technicianName: string;
  submittedDate: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}

export interface Job {
  id: string;
  title: string;
  location: string;
  type: string;
  duration: string;
  status: 'Unassigned' | 'Assigned';
  date?: string;
  time?: string;
  /** Google Calendar event ID for two-way sync */
  googleEventId?: string;
}

export interface SchedulerEvent {
  id: string;
  techId: string;
  title: string;
  startHour: number; // 0-23
  durationHours: number;
  color: string;
  /** Google Calendar event ID for two-way sync */
  googleEventId?: string;
}
