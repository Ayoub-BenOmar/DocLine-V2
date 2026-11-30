const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});

// The API returns local appointment times without a UTC offset.
export function practiceTime(): string {
  return clock.format(new Date()).replace(' ', 'T');
}
