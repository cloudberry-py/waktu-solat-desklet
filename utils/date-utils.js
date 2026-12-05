/**
 * Date/time helpers for Asia/Kuala_Lumpur (Malaysia).
 * Does not invent prayer times — only formats and converts clock values.
 */

const TIMEZONE = 'Asia/Kuala_Lumpur';

const MALAY_MONTHS = {
    'Jan': 0, 'Feb': 1, 'Mac': 2, 'Apr': 3, 'Mei': 4, 'Jun': 5,
    'Jul': 6, 'Ogs': 7, 'Ogo': 7, 'Sep': 8, 'Okt': 9, 'Nov': 10, 'Dis': 11
};

const ENGLISH_SHORT_MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/** Malay Hijri month names (1–12), matching common JAKIM / Malaysia usage. */
const HIJRI_MALAY_MONTHS = [
    'Muharram',
    'Safar',
    'Rabiulawal',
    'Rabiulakhir',
    'Jamadilawal',
    'Jamadilakhir',
    'Rejab',
    'Syaaban',
    'Ramadan',
    'Syawal',
    'Zulkaedah',
    'Zulhijjah'
];

const ENGLISH_FULL_MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAY_LONG = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const WEEKDAY_SHORT = [
    'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'
];

const DEFAULT_DATE_FORMAT = 'ddd D MMM YYYY';
const DEFAULT_TIME_FORMAT_24 = 'HH:mm:ss';
const DEFAULT_TIME_FORMAT_12 = 'h:mm:ss A';

/**
 * Current instant as Date. System clock should be in or converted via MY parts.
 */
function nowDate() {
    return new Date();
}

/**
 * Parts of `date` in Asia/Kuala_Lumpur.
 * @returns {{year:number, month:number, day:number, hour:number, minute:number, second:number, weekday:string}}
 */
function getMalaysiaParts(date) {
    const d = date || nowDate();
    const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        weekday: 'long'
    });
    const parts = {};
    for (const p of fmt.formatToParts(d)) {
        if (p.type !== 'literal') {
            parts[p.type] = p.value;
        }
    }
    return {
        year: parseInt(parts.year, 10),
        month: parseInt(parts.month, 10),
        day: parseInt(parts.day, 10),
        hour: parseInt(parts.hour, 10) % 24,
        minute: parseInt(parts.minute, 10),
        second: parseInt(parts.second, 10),
        weekday: parts.weekday
    };
}

/**
 * Seconds since local Malaysia midnight for a Date.
 */
function malaysiaSecondsSinceMidnight(date) {
    const p = getMalaysiaParts(date);
    return p.hour * 3600 + p.minute * 60 + p.second;
}

/**
 * Parse JAKIM "HH:MM:SS" into seconds since midnight. Returns null if invalid.
 */
function parseTimeToSeconds(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') {
        return null;
    }
    const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) {
        return null;
    }
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const s = m[3] ? parseInt(m[3], 10) : 0;
    if (h > 23 || min > 59 || s > 59) {
        return null;
    }
    return h * 3600 + min * 60 + s;
}

/**
 * Resolve weekday long name from JAKIM day label or Malaysia wall clock.
 */
function resolveWeekdayLong(dayName, date) {
    if (dayName && typeof dayName === 'string') {
        const trimmed = dayName.trim();
        for (let i = 0; i < WEEKDAY_LONG.length; i++) {
            if (WEEKDAY_LONG[i].toLowerCase() === trimmed.toLowerCase()) {
                return WEEKDAY_LONG[i];
            }
            if (WEEKDAY_SHORT[i].toLowerCase() === trimmed.toLowerCase()) {
                return WEEKDAY_LONG[i];
            }
        }
    }
    return getMalaysiaParts(date || nowDate()).weekday;
}

function weekdayIndex(longName) {
    for (let i = 0; i < WEEKDAY_LONG.length; i++) {
        if (WEEKDAY_LONG[i] === longName) {
            return i;
        }
    }
    return 0;
}

/**
 * Apply a display pattern with tokens:
 * Date: dddd ddd DD D MMMM MMM MM M YYYY YY
 * Time: HH H hh h mm ss A a
 * (Longer tokens matched first.)
 */
function applyPattern(pattern, fields) {
    if (!pattern || typeof pattern !== 'string') {
        return '';
    }
    const f = fields || {};
    return pattern.replace(
        /dddd|ddd|DD|D|MMMM|MMM|MM|M|YYYY|YY|HH|H|hh|h|mm|ss|A|a/g,
        function (token) {
            switch (token) {
            case 'dddd':
                return f.weekdayLong || '';
            case 'ddd':
                return f.weekdayShort || '';
            case 'DD':
                return pad2(f.day || 0);
            case 'D':
                return String(f.day || 0);
            case 'MMMM':
                return f.monthLong || '';
            case 'MMM':
                return f.monthShort || '';
            case 'MM':
                return pad2(f.month || 0);
            case 'M':
                return String(f.month || 0);
            case 'YYYY':
                return String(f.year || 0);
            case 'YY':
                return pad2((f.year || 0) % 100);
            case 'HH':
                return pad2(f.hour24 || 0);
            case 'H':
                return String(f.hour24 || 0);
            case 'hh':
                return pad2(f.hour12 || 12);
            case 'h':
                return String(f.hour12 || 12);
            case 'mm':
                return pad2(f.minute || 0);
            case 'ss':
                return pad2(f.second || 0);
            case 'A':
                return f.ampm || 'AM';
            case 'a':
                return (f.ampm || 'AM').toLowerCase();
            default:
                return token;
            }
        }
    );
}

function buildDateFields(year, month, day, weekdayLong) {
    const wd = weekdayLong || WEEKDAY_LONG[0];
    const idx = weekdayIndex(wd);
    return {
        year: year,
        month: month,
        day: day,
        monthShort: ENGLISH_SHORT_MONTHS[month - 1] || '',
        monthLong: ENGLISH_FULL_MONTHS[month - 1] || '',
        weekdayLong: wd,
        weekdayShort: WEEKDAY_SHORT[idx] || ''
    };
}

function buildTimeFields(hour24, minute, second) {
    const h24 = ((hour24 % 24) + 24) % 24;
    let h12 = h24 % 12;
    if (h12 === 0) {
        h12 = 12;
    }
    return {
        hour24: h24,
        hour12: h12,
        minute: minute || 0,
        second: second || 0,
        ampm: h24 >= 12 ? 'PM' : 'AM'
    };
}

function resolveTimePattern(use12h, customPattern) {
    if (customPattern && String(customPattern).trim()) {
        return String(customPattern).trim();
    }
    return use12h ? DEFAULT_TIME_FORMAT_12 : DEFAULT_TIME_FORMAT_24;
}

function resolveDatePattern(customPattern) {
    if (customPattern && String(customPattern).trim()) {
        return String(customPattern).trim();
    }
    return DEFAULT_DATE_FORMAT;
}

/**
 * Format seconds since midnight for prayer rows.
 * Uses clock 12h/24h setting; optional custom pattern (seconds usually omitted).
 */
function formatClockFromSeconds(totalSeconds, use12h, customPattern) {
    if (totalSeconds == null || totalSeconds < 0) {
        return '--:--';
    }
    const h = Math.floor(totalSeconds / 3600) % 24;
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    const pattern = customPattern && String(customPattern).trim()
        ? String(customPattern).trim()
        : (use12h ? 'h:mm A' : 'HH:mm');
    return applyPattern(pattern, buildTimeFields(h, m, s));
}

/**
 * Live clock string from a Date in Malaysia time.
 * Blank customPattern follows clock-format (12h/24h).
 */
function formatLiveClock(date, use12h, customPattern) {
    const p = getMalaysiaParts(date);
    const pattern = resolveTimePattern(use12h, customPattern);
    return applyPattern(pattern, buildTimeFields(p.hour, p.minute, p.second));
}

/**
 * Parse JAKIM Gregorian date like "05-Dis-2026".
 * Returns {year, month, day} or null.
 */
function parseJakimGregorianDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') {
        return null;
    }
    const m = dateStr.trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    if (!m) {
        return null;
    }
    const day = parseInt(m[1], 10);
    const monKey = m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase();
    const monthIndex = MALAY_MONTHS[monKey];
    const year = parseInt(m[3], 10);
    if (monthIndex === undefined || day < 1 || day > 31) {
        return null;
    }
    return { year: year, month: monthIndex + 1, day: day };
}

/**
 * Format Gregorian with pattern (default "ddd D MMM YYYY" → "Sat 5 Dec 2026").
 * Prefers JAKIM date string + optional JAKIM day name; else Malaysia wall date.
 */
function formatGregorianDisplay(jakimDateStr, date, pattern, dayName) {
    const resolvedPattern = resolveDatePattern(pattern);
    const parsed = parseJakimGregorianDate(jakimDateStr);
    if (parsed) {
        const weekdayLong = resolveWeekdayLong(dayName, date);
        return applyPattern(
            resolvedPattern,
            buildDateFields(parsed.year, parsed.month, parsed.day, weekdayLong)
        );
    }
    const p = getMalaysiaParts(date || nowDate());
    return applyPattern(
        resolvedPattern,
        buildDateFields(p.year, p.month, p.day, resolveWeekdayLong(dayName, date || nowDate()))
    );
}

/**
 * Format Hijri from JAKIM (e.g. "1448-06-25") as "25 Jamadilakhir 1448".
 * Uses JAKIM's numeric hijri string only — does not invent calendar values.
 */
function formatHijriDisplay(hijriStr) {
    if (!hijriStr || typeof hijriStr !== 'string') {
        return '';
    }
    const m = hijriStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) {
        return hijriStr;
    }
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    const day = parseInt(m[3], 10);
    if (month < 1 || month > 12 || day < 1 || day > 30) {
        return hijriStr;
    }
    return day + ' ' + HIJRI_MALAY_MONTHS[month - 1] + ' ' + year;
}

/**
 * Malaysia calendar day key YYYY-MM-DD for cache/date comparison.
 */
function malaysiaDayKey(date) {
    const p = getMalaysiaParts(date || nowDate());
    return p.year + '-' + pad2(p.month) + '-' + pad2(p.day);
}

function pad2(n) {
    return (n < 10 ? '0' : '') + n;
}

function formatCountdown(totalSeconds) {
    if (totalSeconds == null || totalSeconds < 0) {
        totalSeconds = 0;
    }
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
}
