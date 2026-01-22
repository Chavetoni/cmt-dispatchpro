import { Report } from '@/types';

export const mockReports: Report[] = [
  { id: 'REP-2024-00123', projectId: 'PRJ-101', projectName: 'Downtown Tower Crane Foundation', type: 'Concrete Compression Test', technicianName: 'John Doe', submittedDate: '2024-07-21', status: 'Approved' },
  { id: 'REP-2024-00124', projectId: 'PRJ-202', projectName: 'Highway 401 Expansion', type: 'Soil Compaction', technicianName: 'Jane Smith', submittedDate: '2024-07-20', status: 'Pending' },
  { id: 'REP-2024-00125', projectId: 'PRJ-305', projectName: 'East-Side Medical Center', type: 'Rebar Inspection', technicianName: 'Mike Ross', submittedDate: '2024-07-19', status: 'Rejected' },
  { id: 'REP-2024-00126', projectId: 'PRJ-101', projectName: 'North Bridge Retrofit', type: 'Asphalt Density', technicianName: 'Sarah Chen', submittedDate: '2024-07-18', status: 'Approved' },
  { id: 'REP-2024-00127', projectId: 'PRJ-404', projectName: 'Metro Line Extension', type: 'Concrete Strength', technicianName: 'John Doe', submittedDate: '2024-07-17', status: 'Pending' },
  { id: 'REP-2024-00128', projectId: 'PRJ-505', projectName: 'Ocean View Condos', type: 'Fireproofing Thickness', technicianName: 'Mike Ross', submittedDate: '2024-07-16', status: 'Approved' },
  { id: 'REP-2024-00129', projectId: 'PRJ-606', projectName: 'Westfield Mall Parking', type: 'Concrete Slump', technicianName: 'David Green', submittedDate: '2024-07-15', status: 'Approved' },
  { id: 'REP-2024-00130', projectId: 'PRJ-707', projectName: 'City Library Renovation', type: 'Bolt Torque', technicianName: 'Emily White', submittedDate: '2024-07-15', status: 'Pending' },
];
