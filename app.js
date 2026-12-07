const STORAGE_KEY = 'exact_age_birth_details_v1';
const THEME_STORAGE_KEY = 'exact_age_theme_v1';

let birthState = null;

const PRECISION = 8;
const WEEKS_PER_YEAR = 52;
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

const themeToggleBtnEl = document.getElementById('theme-toggle');
const themeToggleOnboardingEl = document.getElementById('theme-toggle-onboarding');
const themeLabelEls = document.querySelectorAll('.theme-label');
const onboardingCardEl = document.getElementById('onboarding-card');
const onboardingFormEl = document.getElementById('onboarding-form');
const dobInputEl = document.getElementById('dob-input');
const timeInputEl = document.getElementById('time-input');
const appShellEl = document.getElementById('app-shell');

const birthLabelEl = document.getElementById('birth-label');
const ageIntegerEl = document.getElementById('age-integer');
const ageDecimalEl = document.getElementById('age-decimal');
const ageYmdEl = document.getElementById('age-ymd');
const yearProgressPctEl = document.getElementById('year-progress-pct');
const yearProgressBarEl = document.getElementById('year-progress-bar');
const yearProgressFillEl = document.getElementById('year-progress-fill');

const statDaysEl = document.getElementById('stat-days');
const statHoursEl = document.getElementById('stat-hours');
const statNextBdayEl = document.getElementById('stat-next-bday');
const currentTimeLabelEl = document.getElementById('current-time-label');

const tabAgeBtn = document.getElementById('tab-age');
const tabWeeksBtn = document.getElementById('tab-weeks');
const tabMilestonesBtn = document.getElementById('tab-milestones');
const tabBudgetBtn = document.getElementById('tab-budget');
const tabSnapshotBtn = document.getElementById('tab-snapshot');
const tabSettingsBtn = document.getElementById('tab-settings');
const pageAgeEl = document.getElementById('page-age');
const pageWeeksEl = document.getElementById('page-weeks');
const pageMilestonesEl = document.getElementById('page-milestones');
const pageBudgetEl = document.getElementById('page-budget');
const pageSnapshotEl = document.getElementById('page-snapshot');
const pageSettingsEl = document.getElementById('page-settings');

const milestonesListEl = document.getElementById('milestones-list');
const nextMilestoneSubtitleEl = document.getElementById('next-milestone-subtitle');
const checkDateInputEl = document.getElementById('check-date-input');
const checkDateResultEl = document.getElementById('check-date-result');

const budgetSleepEl = document.getElementById('budget-sleep');
const budgetWorkEl = document.getElementById('budget-work');
const budgetMealsEl = document.getElementById('budget-meals');
const budgetFreeBadgeEl = document.getElementById('budget-free-badge');
const budgetTableEl = document.getElementById('budget-table');
const segSleepEl = document.getElementById('seg-sleep');
const segWorkEl = document.getElementById('seg-work');
const segMealsEl = document.getElementById('seg-meals');
const segFreeEl = document.getElementById('seg-free');

const snapshotSubtitleEl = document.getElementById('snapshot-subtitle');
const snapshotGridEl = document.getElementById('snapshot-grid');

const settingsFormEl = document.getElementById('settings-form');
const settingsDobInputEl = document.getElementById('settings-dob-input');
const settingsTimeInputEl = document.getElementById('settings-time-input');
const settingsSavedMsgEl = document.getElementById('settings-saved-msg');
const exportJsonBtnEl = document.getElementById('export-json-btn');
const exportCsvBtnEl = document.getElementById('export-csv-btn');
const resetDataBtnEl = document.getElementById('reset-data-btn');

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

function computeCalendarYMD(birth, now) {
  if (now.getTime() < birth.date.getTime()) {
    return { years: 0, months: 0, days: 0 };
  }

  let years = now.getFullYear() - birth.year;
  let months = now.getMonth() - (birth.month - 1);
  let days = now.getDate() - birth.day;

  const nowSecondsOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const birthSecondsOfDay = birth.hours * 3600 + birth.minutes * 60 + birth.seconds;
  if (nowSecondsOfDay < birthSecondsOfDay) {
    days -= 1;
  }

  if (days < 0) {
    const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days };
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

  const ymd = computeCalendarYMD(birthState, now);
  const yLabel = ymd.years === 1 ? 'YEAR' : 'YEARS';
  const mLabel = ymd.months === 1 ? 'MONTH' : 'MONTHS';
  const dLabel = ymd.days === 1 ? 'DAY' : 'DAYS';
  ageYmdEl.textContent = `${ymd.years} ${yLabel} · ${ymd.months} ${mLabel} · ${ymd.days} ${dLabel}`;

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
  weeksSummaryEl.textContent = `${numberFmt.format(livedWeeks)} / ${numberFmt.format(totalWeeks)} weeks (${livedPct}%)`;

  const fragment = document.createDocumentFragment();

  for (let year = 0; year < totalYears; year++) {
    const row = document.createElement('div');
    row.className = 'week-row';

    const label = document.createElement('span');
    label.className = 'row-label';
    if (year === 0) {
      label.textContent = 'Birth';
      label.classList.add('milestone-birth');
    } else if (year === 30) {
      label.textContent = '30 yrs';
      label.classList.add('milestone-30');
    } else if (year === 60) {
      label.textContent = '60 yrs';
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

      dot.title = `Age ${year}, Week ${week + 1}`;
      row.appendChild(dot);
    }

    fragment.appendChild(row);
  }

  weeksRowsEl.replaceChildren(fragment);
}

function buildMilestones() {
  if (!birthState) return;
  const birthMs = birthState.date.getTime();
  const now = new Date();
  const nowMs = now.getTime();

  const DAY_MS = 86400 * 1000;
  const defs = [
    { label: '5,000 Days Old', date: new Date(birthMs + 5000 * DAY_MS) },
    { label: '500,000,000 Seconds', date: new Date(birthMs + 500_000_000 * 1000) },
    { label: '1,000 Weeks Old', date: new Date(birthMs + 1000 * MS_PER_WEEK) },
    { label: '25th Birthday', date: makeBirthdayForYear(birthState, birthState.year + 25) },
    { label: '10,000 Days Old', date: new Date(birthMs + 10000 * DAY_MS) },
    { label: '250,000 Hours Old', date: new Date(birthMs + 250_000 * 3600 * 1000) },
    { label: '1,500 Weeks Old', date: new Date(birthMs + 1500 * MS_PER_WEEK) },
    { label: '30th Birthday', date: makeBirthdayForYear(birthState, birthState.year + 30) },
    { label: '1,000,000,000 Seconds', date: new Date(birthMs + 1_000_000_000 * 1000) },
    { label: '2,000 Weeks Old', date: new Date(birthMs + 2000 * MS_PER_WEEK) },
    { label: '40th Birthday', date: makeBirthdayForYear(birthState, birthState.year + 40) },
    { label: '15,000 Days Old', date: new Date(birthMs + 15000 * DAY_MS) },
    { label: '50th Birthday', date: makeBirthdayForYear(birthState, birthState.year + 50) },
    { label: '20,000 Days Old', date: new Date(birthMs + 20000 * DAY_MS) },
  ];

  defs.sort((a, b) => a.date.getTime() - b.date.getTime());

  let nextFound = false;
  const fragment = document.createDocumentFragment();

  defs.forEach((m) => {
    const diffMs = m.date.getTime() - nowMs;
    const isPassed = diffMs <= 0;
    const isNext = !isPassed && !nextFound;
    if (isNext) {
      nextFound = true;
      const daysAway = Math.ceil(diffMs / DAY_MS);
      nextMilestoneSubtitleEl.textContent = `Next: ${m.label} in ${numberFmt.format(daysAway)} days`;
    }

    const row = document.createElement('div');
    row.className = 'milestone-row';
    if (isPassed) row.classList.add('passed');
    if (isNext) row.classList.add('next');

    const nameEl = document.createElement('span');
    nameEl.className = 'milestone-name';
    nameEl.textContent = m.label;

    const dateEl = document.createElement('span');
    dateEl.className = 'milestone-date mono';
    dateEl.textContent = m.date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const statusEl = document.createElement('span');
    statusEl.className = 'milestone-status mono';
    if (isPassed) {
      const daysAgo = Math.floor(Math.abs(diffMs) / DAY_MS);
      statusEl.textContent = daysAgo === 0 ? 'Today' : `${numberFmt.format(daysAgo)}d ago`;
    } else {
      const daysLeft = Math.ceil(diffMs / DAY_MS);
      statusEl.textContent = `in ${numberFmt.format(daysLeft)}d`;
    }

    row.append(nameEl, dateEl, statusEl);
    fragment.appendChild(row);
  });

  if (!nextFound) {
    nextMilestoneSubtitleEl.textContent = 'All listed milestones reached';
  }

  milestonesListEl.replaceChildren(fragment);
}

function updateCheckDateAge() {
  if (!birthState || !checkDateInputEl.value) {
    checkDateResultEl.textContent = '--';
    return;
  }
  const [y, m, d] = checkDateInputEl.value.split('-').map(Number);
  const target = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (target.getTime() < birthState.date.getTime()) {
    checkDateResultEl.textContent = 'Before birth';
    return;
  }
  const { yearsInt, fraction } = computeExactAge(birthState, target);
  const exact = (yearsInt + fraction).toFixed(4);
  checkDateResultEl.textContent = `${exact} yrs`;
}

function buildTimeBudget() {
  if (!birthState) return;
  const sleep = Math.max(0, Math.min(24, Number(budgetSleepEl.value) || 0));
  const work = Math.max(0, Math.min(24 - sleep, Number(budgetWorkEl.value) || 0));
  const meals = Math.max(0, Math.min(24 - sleep - work, Number(budgetMealsEl.value) || 0));
  const free = Math.max(0, 24 - sleep - work - meals);

  budgetFreeBadgeEl.textContent = `Free: ${free.toFixed(1)} hrs/day`;

  segSleepEl.style.width = `${(sleep / 24) * 100}%`;
  segWorkEl.style.width = `${(work / 24) * 100}%`;
  segMealsEl.style.width = `${(meals / 24) * 100}%`;
  segFreeEl.style.width = `${(free / 24) * 100}%`;

  const now = new Date();
  const livedDays = Math.max(0, (now.getTime() - birthState.date.getTime()) / (86400 * 1000));
  const totalSpanDays = selectedTotalYears * 365.2425;
  const remainingDays = Math.max(0, totalSpanDays - livedDays);

  const rows = [
    { name: 'Sleep', hrs: sleep, cls: 'seg-sleep' },
    { name: 'Work / Study', hrs: work, cls: 'seg-work' },
    { name: 'Meals & Chores', hrs: meals, cls: 'seg-meals' },
    { name: 'Free Time', hrs: free, cls: 'seg-free' },
  ];

  const fragment = document.createDocumentFragment();
  const head = document.createElement('div');
  head.className = 'budget-row budget-row-head';
  head.innerHTML = '<span>Category</span><span>Daily</span><span>Lived</span><span>Remaining</span>';
  fragment.appendChild(head);

  rows.forEach((r) => {
    const livedYrs = ((livedDays * r.hrs) / 24 / 365.2425).toFixed(1);
    const remYrs = ((remainingDays * r.hrs) / 24 / 365.2425).toFixed(1);

    const row = document.createElement('div');
    row.className = 'budget-row';
    row.innerHTML = `
      <span class="budget-cat"><i class="swatch ${r.cls}"></i>${r.name}</span>
      <span class="mono">${r.hrs.toFixed(1)}h</span>
      <span class="mono">${livedYrs} yrs</span>
      <span class="mono">${remYrs} yrs</span>
    `;
    fragment.appendChild(row);
  });

  budgetTableEl.replaceChildren(fragment);
}

function getZodiacSign(month, day) {
  const signs = [
    ['Capricorn', 1, 19],
    ['Aquarius', 2, 18],
    ['Pisces', 3, 20],
    ['Aries', 4, 19],
    ['Taurus', 5, 20],
    ['Gemini', 6, 20],
    ['Cancer', 7, 22],
    ['Leo', 8, 22],
    ['Virgo', 9, 22],
    ['Libra', 10, 22],
    ['Scorpio', 11, 21],
    ['Sagittarius', 12, 21],
    ['Capricorn', 12, 31],
  ];
  for (const [name, m, d] of signs) {
    if (month === m && day <= d) return name;
  }
  return 'Capricorn';
}

function getChineseZodiac(year) {
  const animals = [
    'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake',
    'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig',
  ];
  return animals[((year - 4) % 12 + 12) % 12];
}

function getGeneration(year) {
  if (year >= 2013) return 'Gen Alpha';
  if (year >= 1997) return 'Gen Z';
  if (year >= 1981) return 'Millennial';
  if (year >= 1965) return 'Gen X';
  if (year >= 1946) return 'Boomer';
  return 'Silent Gen';
}

function countLeapDays(birthDate, now) {
  let count = 0;
  for (let y = birthDate.getFullYear(); y <= now.getFullYear(); y++) {
    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    if (!isLeap) continue;
    const feb29 = new Date(y, 1, 29, 0, 0, 0, 0);
    if (feb29 >= birthDate && feb29 <= now) count++;
  }
  return count;
}

function buildSnapshot() {
  if (!birthState) return;
  const d = birthState.date;
  const now = new Date();
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  snapshotSubtitleEl.textContent = `${weekday}, ${fullDate}`;

  const month = birthState.month;
  const season =
    month === 12 || month <= 2 ? 'Winter (N) / Summer (S)' :
    month <= 5 ? 'Spring (N) / Autumn (S)' :
    month <= 8 ? 'Summer (N) / Winter (S)' : 'Autumn (N) / Spring (S)';

  const items = [
    { label: 'Day of Week', value: weekday },
    { label: 'Western Zodiac', value: getZodiacSign(birthState.month, birthState.day) },
    { label: 'Chinese Zodiac', value: getChineseZodiac(birthState.year) },
    { label: 'Generation', value: getGeneration(birthState.year) },
    { label: 'Season', value: season },
    { label: 'Leap Days Lived', value: String(countLeapDays(d, now)) },
  ];

  const fragment = document.createDocumentFragment();
  items.forEach((item) => {
    const cell = document.createElement('div');
    cell.className = 'snapshot-cell';
    cell.innerHTML = `
      <span class="snapshot-label">${item.label}</span>
      <span class="snapshot-value">${item.value}</span>
    `;
    fragment.appendChild(cell);
  });
  snapshotGridEl.replaceChildren(fragment);
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function setActivePage(view) {
  const pages = [
    ['age', tabAgeBtn, pageAgeEl],
    ['weeks', tabWeeksBtn, pageWeeksEl],
    ['milestones', tabMilestonesBtn, pageMilestonesEl],
    ['budget', tabBudgetBtn, pageBudgetEl],
    ['snapshot', tabSnapshotBtn, pageSnapshotEl],
    ['settings', tabSettingsBtn, pageSettingsEl],
  ];

  pages.forEach(([key, btn, page]) => {
    const active = key === view;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
    page.hidden = !active;
  });
}

function setTotalYears(years, scrollWheel = true) {
  const clamped = Math.max(MIN_YEARS, Math.min(MAX_YEARS, years));
  if (clamped !== selectedTotalYears) {
    selectedTotalYears = clamped;
    yearsPickerValueEl.textContent = `${clamped}y`;
    buildWeeksGrid();
    buildTimeBudget();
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
tabMilestonesBtn.addEventListener('click', () => setActivePage('milestones'));
tabBudgetBtn.addEventListener('click', () => setActivePage('budget'));
tabSnapshotBtn.addEventListener('click', () => setActivePage('snapshot'));
tabSettingsBtn.addEventListener('click', () => setActivePage('settings'));
checkDateInputEl.addEventListener('input', updateCheckDateAge);

[budgetSleepEl, budgetWorkEl, budgetMealsEl].forEach((el) => {
  el.addEventListener('input', buildTimeBudget);
});

settingsFormEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const dob = settingsDobInputEl.value;
  if (!dob) return;
  const time = settingsTimeInputEl.value || '';
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ dob, time }));
  } catch {
    // Ignore storage errors
  }
  startApp(dob, time);
  settingsSavedMsgEl.hidden = false;
  setTimeout(() => {
    settingsSavedMsgEl.hidden = true;
  }, 2000);
});

exportJsonBtnEl.addEventListener('click', () => {
  if (!birthState) return;
  const now = new Date();
  const { yearsInt, fraction, elapsedMs } = computeExactAge(birthState, now);
  const payload = {
    born: birthState.date.toISOString(),
    exactAgeYears: Number((yearsInt + fraction).toFixed(PRECISION)),
    totalDaysLived: Math.floor(elapsedMs / (86400 * 1000)),
    totalHoursLived: Math.floor(elapsedMs / (3600 * 1000)),
    selectedSpanYears: selectedTotalYears,
    exportedAt: now.toISOString(),
  };
  downloadFile('exact-age-export.json', JSON.stringify(payload, null, 2), 'application/json');
});

exportCsvBtnEl.addEventListener('click', () => {
  if (!birthState) return;
  const now = new Date();
  const { yearsInt, fraction, elapsedMs } = computeExactAge(birthState, now);
  const csv = [
    'metric,value',
    `born,"${birthState.date.toISOString()}"`,
    `exact_age_years,${(yearsInt + fraction).toFixed(PRECISION)}`,
    `total_days_lived,${Math.floor(elapsedMs / (86400 * 1000))}`,
    `total_hours_lived,${Math.floor(elapsedMs / (3600 * 1000))}`,
    `selected_span_years,${selectedTotalYears}`,
    `exported_at,"${now.toISOString()}"`,
  ].join('\n');
  downloadFile('exact-age-export.csv', csv, 'text/csv');
});

resetDataBtnEl.addEventListener('click', () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  if (tickTimer) clearTimeout(tickTimer);
  birthState = null;
  appShellEl.hidden = true;
  onboardingCardEl.hidden = false;
});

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

  settingsDobInputEl.value = dobStr;
  settingsTimeInputEl.value = timeStr || '';
  settingsDobInputEl.max = new Date().toISOString().split('T')[0];

  initYearsWheel();
  buildWeeksGrid();
  buildMilestones();
  buildTimeBudget();
  buildSnapshot();
  checkDateInputEl.value = new Date(new Date().getFullYear() + 1, 0, 1).toISOString().split('T')[0];
  updateCheckDateAge();
  if (tickTimer) clearTimeout(tickTimer);
  scheduleNextTick();
}

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  const nextLabel = isLight ? 'Dark' : 'Light';
  themeLabelEls.forEach((el) => {
    el.textContent = nextLabel;
  });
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

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
}

themeToggleBtnEl.addEventListener('click', toggleTheme);
if (themeToggleOnboardingEl) {
  themeToggleOnboardingEl.addEventListener('click', toggleTheme);
}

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
