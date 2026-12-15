const EN_IN_LOCALE = 'en-IN';

export const bookingDateTime = (date: string, time: string) => {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})(\s*(AM|PM))?$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = match[2];
    const ampm = match[4]?.toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const formattedTime = `${String(h).padStart(2, '0')}:${m}`;
    return new Date(`${date}T${formattedTime}:00+05:30`);
  }
  return new Date(`${date}T${time}:00+05:30`);
};

/** Converts a 24-hour HH:mm string (e.g. "14:30") to 12-hour display (e.g. "2:30 PM"). */
export const formatSlotTime = (time: string): string => {
  if (!time || typeof time !== 'string' || !time.includes(':')) return time || '';
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!hStr || !mStr || Number.isNaN(h) || Number.isNaN(m)) return time;
  const period = h < 12 ? 'AM' : 'PM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
};

export const formatBookingDate = (date: string, time: string, locale = EN_IN_LOCALE) => (
  bookingDateTime(date, time).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
);

export const formatCalendarDate = (date: string, locale = EN_IN_LOCALE) => (
  new Date(date).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
);

export const ALL_SLOT_PRESETS: string[] = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = index % 2 === 0 ? '00' : '30';
  return `${String(hour).padStart(2, '0')}:${minute}`;
});

export const groupSlotsByPeriod = (slots: string[]) => {
  const morning: string[] = [];
  const afternoon: string[] = [];
  const evening: string[] = [];
  const lateNight: string[] = [];
  const earlyNight: string[] = [];

  slots.forEach((slot) => {
    const hour = parseInt(slot.split(':')[0] ?? '', 10);
    if (Number.isNaN(hour)) return;
    if (hour >= 6 && hour < 12) morning.push(slot);
    else if (hour >= 12 && hour < 17) afternoon.push(slot);
    else if (hour >= 17 && hour < 21) evening.push(slot);
    else if (hour >= 21) lateNight.push(slot);
    else earlyNight.push(slot);
  });

  return {
    morning,
    afternoon,
    evening,
    night: [...lateNight, ...earlyNight],
  };
};

export const SLOT_PERIODS = groupSlotsByPeriod(ALL_SLOT_PRESETS);

export { isSlotInPast, filterPastSlots, getTodayDateStringIST } from './booking';
