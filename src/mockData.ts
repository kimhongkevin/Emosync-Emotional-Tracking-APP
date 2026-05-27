import { Employee, MoodRecord, MoodType } from './types';

// Predefined list of employees for easy simulation
export const DEFAULT_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'Ly Ratanak', role: 'Software Engineer', department: 'Engineering', avatar: '👩‍💻' },
  { id: 'emp-2', name: 'Sok Dara', role: 'UI/UX Designer', department: 'Design', avatar: '🎨' },
  { id: 'emp-3', name: 'Chhun Soklay', role: 'Product Manager', department: 'Product', avatar: '💼' },
  { id: 'emp-4', name: 'Ra Bunroth', role: 'Customer Success Specialist', department: 'Operations', avatar: '🌟' },
  { id: 'emp-5', name: 'Chhit Sokpheak', role: 'HR Manager', department: 'People & Culture', avatar: '🤝' },
  { id: 'emp-6', name: 'Eung Menglim', role: 'Sales Consultant', department: 'Sales', avatar: '📈' },
  { id: 'emp-7', name: 'Sim Sithykun', role: 'DevOps Engineer', department: 'Engineering', avatar: '⚙️' },
  { id: 'emp-8', name: 'Sin Sreyneang', role: 'Marketing Lead', department: 'Marketing', avatar: '📢' }
];

export const MOOD_EMOJIS: Record<MoodType, string> = {
  happy: '😊',
  normal: '😐',
  unhappy: '😔'
};

// Generate high-fidelity seed data for the last 28 days
export function generateSeedRecords(): MoodRecord[] {
  const records: MoodRecord[] = [];
  const now = new Date();
  
  // Create history for 28 days
  for (let i = 27; i >= 0; i--) {
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() - i);
    
    // Format date as YYYY-MM-DD
    const yyyy = targetDate.getFullYear();
    const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
    const dd = String(targetDate.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const dayOfWeek = targetDate.getDay(); // 0 is Sunday, 1 is Monday, etc.

    // Weekend check - fewer submissions on weekends
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const votingEmployees = isWeekend 
      ? DEFAULT_EMPLOYEES.slice(0, 1) // Only 1 random person votes on weekend
      : DEFAULT_EMPLOYEES;

    votingEmployees.forEach((emp) => {
      // Don't let everyone vote everyday (simulates 75-90% attendance rate)
      if (Math.random() > 0.85 && !isWeekend) return;

      let mood: MoodType = 'happy';
      let note = '';
      
      const rand = Math.random();
      if (dayOfWeek === 1) { // Monday
        if (rand < 0.4) {
          mood = 'happy';
          note = 'Ready for a brand new week!';
        } else if (rand < 0.8) {
          mood = 'normal';
          note = 'Getting back into the flow, slightly sleepy.';
        } else {
          mood = 'unhappy';
          note = 'A bit exhausted from the weekend, backlog is huge.';
        }
      } else if (dayOfWeek === 3) { // Wednesday slump
        if (rand < 0.3) {
          mood = 'happy';
          note = 'Halfway through the week, coding sprint goes well!';
        } else if (rand < 0.75) {
          mood = 'normal';
          note = 'Standard busy midweek. Lots of alignment meetings.';
        } else {
          mood = 'unhappy';
          note = 'Feeling a bit drained by back-to-back meetings.';
        }
      } else if (dayOfWeek === 5) { // Friday happy
        if (rand < 0.75) {
          mood = 'happy';
          note = 'Friday feeling! Product release went living successfully.';
        } else if (rand < 0.95) {
          mood = 'normal';
          note = 'Wrapping up outstanding tasks before the weekend.';
        } else {
          mood = 'unhappy';
          note = 'Trying to fix a last-minute critical bug.';
        }
      } else { // Tue, Thu, Sun, Sat
        // General distribution
        if (emp.name === 'Sok Dara') {
          mood = rand < 0.4 ? 'happy' : (rand < 0.8 ? 'normal' : 'unhappy');
          note = mood === 'unhappy' ? 'CI/CD pipeline failed again' : 'System status stable';
        } else if (emp.name === 'Ly Ratanak') {
          mood = rand < 0.7 ? 'happy' : 'normal';
          note = mood === 'happy' ? 'Refactoring went beautifully' : 'Focus blocks today';
        } else {
          if (rand < 0.6) {
            mood = 'happy';
            note = rand < 0.3 ? 'Work is going great' : 'Nice team collaboration today';
          } else if (rand < 0.9) {
            mood = 'normal';
            note = 'Routine tasks and focus time.';
          } else {
            mood = 'unhappy';
            note = 'Overwhelmed with urgent tickets.';
          }
        }
      }

      // 30% of submissions won't have notes
      if (Math.random() < 0.35) {
        note = '';
      }

      // Generate random vote time between 08:30 and 18:00
      const hr = String(Math.floor(8 + Math.random() * 10)).padStart(2, '0');
      const min = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      const timeStr = `${hr}:${min}`;

      records.push({
        id: `${emp.id}-${dateStr}`,
        employeeName: emp.name,
        date: dateStr,
        time: timeStr,
        mood,
        emoji: MOOD_EMOJIS[mood],
        note
      });
    });
  }

  return records;
}
