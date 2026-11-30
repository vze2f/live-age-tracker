const STORAGE_KEY = 'exact_age_birth_details_v1';
const THEME_STORAGE_KEY = 'exact_age_theme_v1';

let birthState = null;

const PRECISION = 8;
const WEEKS_PER_YEAR = 52;
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

const themeToggleBtnEl = document.getElementById('theme-toggle');
const themeIconEl = document.getElementById('theme-icon');
const themeLabelEl = document.getElementById('theme-label');
const onboardingCardEl = document.getElementById('onboarding-card');
const onboardingFormEl = document.getElementById('onboarding-form');
const dobInputEl = document.getElementById('dob-input');
const timeInputEl = document.getElementById('time-input');
const appShellEl = document.getElementById('app-shell');

const birthLabelEl = document.getElementById('birth-label');
const ageIntegerEl = document.getElementById('age-integer');
const ageDecimalEl = document.getElementById('age-decimal');
const yearProgressPctEl = document.getElementById('year-progress-pct');
const yearProgressBarEl = document.getElementById('year-progress-bar');
const yearProgressFillEl = document.getElementById('year-progress-fill');

const statDaysEl = document.getElementById('stat-days');
const statHoursEl = document.getElementById('stat-hours');
const statNextBdayEl = document.getElementById('stat-next-bday');
const currentTimeLabelEl = document.getElementById('current-time-label');

const tabAgeBtn = document.getElementById('tab-age');
const tabWeeksBtn = document.getElementById('tab-weeks');
const pageAgeEl = document.getElementById('page-age');
const pageWeeksEl = document.getElementById('page-weeks');

const MIN_YEARS = 1;
const MAX_YEARS = 120;
const WHEEL_ITEM_HEIGHT = 36;
let selectedTotalYears = 90;

const weeksRowsEl = document.getElementById('weeks-rows');
const weeksSummaryEl = document.getElementById('weeks-summary');
const yearsPickerEl = document.getElementById('years-picker');
const yearsPickerBtnEl = document.getElementById('years-picker-btn');
const yearsPickerValueEl = document.getElementById('years-picker-value');
const yearsWheelPopoverEl = document.getElementById('years-wheel-popover');
const yearsWheelEl = document.getElementById('years-wheel');
const weeksTotalYearsTitleEl = document.getElementById('weeks-total-years-title');
const turningLabelEl = document.getElementById('turning-label');

const numberFmt = new Intl.NumberFormat('en-US');

function parseBirthDetails(dobStr, timeStr) {
  const [year, month, day] = dobStr.split('-').map(Number);
  const timeParts = (timeStr || '00:00:00').split(':').map(Number);
  const hours = timeParts[0] || 0;
  const minutes = timeParts[1] || 0;
  const seconds = timeParts[2] || 0;

  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    date: new Date(year, month - 1, day, hours, minutes, seconds, 0),
  };
}

function makeBirthdayForYear(birth, targetYear) {
  return new Date(
    targetYear,
    birth.month - 1,
    birth.day,
    birth.hours,
    birth.minutes,
    birth.seconds,
    0
  );
}

function computeExactAge(birth, now) {
  const birthMs = birth.date.getTime();
  const nowMs = now.getTime();

  if (nowMs < birthMs) {
    return {
      yearsInt: 0,
      fraction: 0,
      elapsedMs: 0,
      nextBirthdayMs: birthMs - nowMs,
    };
  }

  let lastBirthday = makeBirthdayForYear(birth, now.getFullYear());
  if (lastBirthday.getTime() > nowMs) {
    lastBirthday = makeBirthdayForYear(birth, now.getFullYear() - 1);
  }

  const nextBirthday = makeBirthdayForYear(birth, lastBirthday.getFullYear() + 1);
  const yearsInt = lastBirthday.getFullYear() - birth.year;

  const yearSpanMs = nextBirthday.getTime() - lastBirthday.getTime();
  const elapsedInYearMs = nowMs - lastBirthday.getTime();
  const fraction = elapsedInYearMs / yearSpanMs;

  return {
    yearsInt,
    fraction,
    elapsedMs: nowMs - birthMs,
    nextBirthdayMs: nextBirthday.getTime() - nowMs,
  };
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function renderAge() {
  if (!birthState) return;
  const now = new Date();
  const { yearsInt, fraction, elapsedMs, nextBirthdayMs } = computeExactAge(birthState, now);

  const fixedFraction = fraction.toFixed(PRECISION);
  let displayInt = yearsInt;
  let decimalPart = fixedFraction.slice(1);

  if (fixedFraction.startsWith('1')) {
    displayInt += 1;
    decimalPart = '.' + '0'.repeat(PRECISION);
  }

  ageIntegerEl.textContent = String(displayInt);
  ageDecimalEl.textContent = decimalPart;

  const pct = (fraction * 100).toFixed(4);
  yearProgressPctEl.textContent = `${pct}%`;
  yearProgressFillEl.style.width = `${Math.min(100, Math.max(0, fraction * 100))}%`;
  yearProgressBarEl.setAttribute('aria-valuenow', (fraction * 100).toFixed(2));

  const totalSeconds = Math.floor(elapsedMs / 1000);
  const totalHours = Math.floor(totalSeconds / 3600);
  const totalDays = Math.floor(totalHours / 24);

  statDaysEl.textContent = numberFmt.format(totalDays);
  statHoursEl.textContent = numberFmt.format(totalHours);
  statNextBdayEl.textContent = formatCountdown(nextBirthdayMs);

  currentTimeLabelEl.textContent = now.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

function buildWeeksGrid() {
  if (!birthState) return;
  const totalYears = selectedTotalYears;
  const totalWeeks = totalYears * WEEKS_PER_YEAR;

  weeksTotalYearsTitleEl.textContent = String(totalYears);
  turningLabelEl.textContent = `Turning ${totalYears}`;

  const now = new Date();
  const livedWeeks = Math.max(
    0,
    Math.min(totalWeeks - 1, Math.floor((now.getTime() - birthState.date.getTime()) / MS_PER_WEEK))
  );
  const livedPct = ((livedWeeks / totalWeeks) * 100).toFixed(1);
  weeksSummaryEl.textContent = `${numberFmt.format(livedWeeks)} of ${numberFmt.format(totalWeeks)} weeks lived (${livedPct}%)`;

  const fragment = document.createDocumentFragment();

  for (let year = 0; year < totalYears; year++) {
    const row = document.createElement('div');
    row.className = 'week-row';

    const label = document.createElement('span');
    label.className = 'row-label';
    if (year === 0) {
      label.textContent = 'Birth →';
      label.classList.add('milestone-birth');
    } else if (year === 30) {
      label.textContent = '30th Birthday →';
      label.classList.add('milestone-30');
    } else if (year === 60) {
      label.textContent = '60th Birthday →';
      label.classList.add('milestone-60');
    } else if (year % 10 === 0) {
      label.textContent = `${year} yrs`;
    }
    row.appendChild(label);

    for (let week = 0; week < WEEKS_PER_YEAR; week++) {
      const weekIndex = year * WEEKS_PER_YEAR + week;
      const dot = document.createElement('span');
      dot.className = 'week-dot';

      if (weekIndex < livedWeeks) {
        dot.classList.add('lived');
      } else if (weekIndex === livedWeeks) {
        dot.classList.add('current');
      }

      if (year === 0 && week === 0) {
        dot.classList.add('milestone-birth');
      } else if (year === 30 && week === 0) {
        dot.classList.add('milestone-30');
      } else if (year === 60 && week === 0) {
        dot.classList.add('milestone-60');
      } else if (year === totalYears - 1 && week === WEEKS_PER_YEAR - 1) {
        dot.classList.add('milestone-90');
      }

      dot.title = `Age ${year}, Week ${week + 1}`;
      row.appendChild(dot);
    }

    fragment.appendChild(row);
  }

  weeksRowsEl.replaceChildren(fragment);
}

function setActivePage(view) {
  const isAge = view === 'age';
  tabAgeBtn.classList.toggle('active', isAge);
  tabWeeksBtn.classList.toggle('active', !isAge);
  tabAgeBtn.setAttribute('aria-selected', String(isAge));
  tabWeeksBtn.setAttribute('aria-selected', String(!isAge));

  pageAgeEl.hidden = !isAge;
  pageWeeksEl.hidden = isAge;
}

function setTotalYears(years, scrollWheel = true) {
  const clamped = Math.max(MIN_YEARS, Math.min(MAX_YEARS, years));
  if (clamped !== selectedTotalYears) {
    selectedTotalYears = clamped;
    yearsPickerValueEl.textContent = String(clamped);
    buildWeeksGrid();
  }

  const items = yearsWheelEl.querySelectorAll('.wheel-item');
  items.forEach((item) => {
    item.classList.toggle('active', Number(item.dataset.year) === clamped);
  });

  if (scrollWheel) {
    yearsWheelEl.scrollTo({
      top: (clamped - MIN_YEARS) * WHEEL_ITEM_HEIGHT,
      behavior: 'smooth',
    });
  }
}

function initYearsWheel() {
  const fragment = document.createDocumentFragment();
  for (let y = MIN_YEARS; y <= MAX_YEARS; y++) {
    const item = document.createElement('div');
    item.className = 'wheel-item';
    if (y === selectedTotalYears) item.classList.add('active');
    item.dataset.year = String(y);
    item.textContent = String(y);
    item.setAttribute('role', 'option');
    item.addEventListener('click', () => {
      setTotalYears(y, true);
    });
    fragment.appendChild(item);
  }
  yearsWheelEl.replaceChildren(fragment);
}

yearsPickerBtnEl.addEventListener('click', () => {
  const willOpen = yearsWheelPopoverEl.hidden;
  yearsWheelPopoverEl.hidden = !willOpen;
  yearsPickerBtnEl.setAttribute('aria-expanded', String(willOpen));
  if (willOpen) {
    yearsWheelEl.scrollTop = (selectedTotalYears - MIN_YEARS) * WHEEL_ITEM_HEIGHT;
  }
});

// Allow scrolling directly on the Years pill without even opening the wheel
yearsPickerBtnEl.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault();
    const delta = event.deltaY > 0 ? 1 : -1;
    setTotalYears(selectedTotalYears + delta, !yearsWheelPopoverEl.hidden);
  },
  { passive: false }
);

let wheelScrollRaf = null;
yearsWheelEl.addEventListener('scroll', () => {
  if (wheelScrollRaf) cancelAnimationFrame(wheelScrollRaf);
  wheelScrollRaf = requestAnimationFrame(() => {
    const index = Math.round(yearsWheelEl.scrollTop / WHEEL_ITEM_HEIGHT);
    const year = MIN_YEARS + index;
    setTotalYears(year, false);
  });
});

document.addEventListener('click', (event) => {
  if (!yearsWheelPopoverEl.hidden && !yearsPickerEl.contains(event.target)) {
    yearsWheelPopoverEl.hidden = true;
    yearsPickerBtnEl.setAttribute('aria-expanded', 'false');
  }
});

tabAgeBtn.addEventListener('click', () => setActivePage('age'));
tabWeeksBtn.addEventListener('click', () => setActivePage('weeks'));

let tickTimer = null;

function scheduleNextTick() {
  renderAge();
  const msUntilNextSecond = 1000 - (Date.now() % 1000);
  tickTimer = setTimeout(scheduleNextTick, msUntilNextSecond);
}

function startApp(dobStr, timeStr) {
  birthState = parseBirthDetails(dobStr, timeStr);
  const formattedDob = birthState.date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  birthLabelEl.textContent = `Born ${formattedDob}`;

  onboardingCardEl.hidden = true;
  appShellEl.hidden = false;

  initYearsWheel();
  buildWeeksGrid();
  if (tickTimer) clearTimeout(tickTimer);
  scheduleNextTick();
}

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  themeIconEl.textContent = isLight ? '🌙' : '☀️';
  themeLabelEl.textContent = isLight ? 'Dark' : 'Light';
}

function initTheme() {
  let savedTheme = 'dark';
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
  } catch {
    savedTheme = 'dark';
  }
  applyTheme(savedTheme);
}

themeToggleBtnEl.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
});

function init() {
  initTheme();
  const todayStr = new Date().toISOString().split('T')[0];
  dobInputEl.max = todayStr;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.dob) {
        startApp(parsed.dob, parsed.time || '');
        return;
      }
    }
  } catch {
    // Ignore storage errors and show onboarding
  }

  onboardingCardEl.hidden = false;
  appShellEl.hidden = true;
}

onboardingFormEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const dob = dobInputEl.value;
  if (!dob) return;
  const time = timeInputEl.value || '';

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ dob, time }));
  } catch {
    // Ignore storage errors
  }

  startApp(dob, time);
});

init();
