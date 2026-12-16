export type ReminderSchedule = { timezone: string; workdays: number[]; local_time: string; last_notified_date: string | null; last_decision_date: string | null };
export function localFields(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  return { localDate: `${get('year')}-${get('month')}-${get('day')}`, day: weekdays.indexOf(get('weekday')) + 1, minute: +get('hour') * 60 + +get('minute') };
}
export function dueNow(s: ReminderSchedule, date = new Date(), windowMinutes = 6) {
  const now = localFields(date, s.timezone);
  const [hour, minute] = s.local_time.split(':').map(Number);
  const delay = now.minute - (hour * 60 + minute);
  return !!(s.workdays.includes(now.day) && delay >= 0 && delay < windowMinutes && s.last_decision_date !== now.localDate && s.last_notified_date !== now.localDate);
}
