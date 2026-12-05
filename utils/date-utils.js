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
 * Format seconds since midnight as HH:MM or h:MM AM/PM.
 */
function formatClockFromSeconds(totalSeconds, use12h) {
    if (totalSeconds == null || totalSeconds < 0) {
        return '--:--';
    }
    let h = Math.floor(totalSeconds / 3600) % 24;
    const m = Math.floor((totalSeconds % 3600) / 60);
    if (!use12h) {
        return pad2(h) + ':' + pad2(m);
    }
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) {
        h = 12;
    }
    return h + ':' + pad2(m) + ' ' + suffix;
}

/**
 * Live clock string from a Date in Malaysia time.
 */
function formatLiveClock(date, use12h) {
    const p = getMalaysiaParts(date);
    const secs = p.hour * 3600 + p.minute * 60 + p.second;
    if (!use12h) {
        return pad2(p.hour) + ':' + pad2(p.minute) + ':' + pad2(p.second);
    }
    return formatClockFromSeconds(secs, true).replace(/ (AM|PM)$/, '') +
        ':' + pad2(p.second) + ' ' + (p.hour >= 12 ? 'PM' : 'AM');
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
 * Format Gregorian as "5 Dec 2026" (no leading zero on day).
 * Prefers parsing JAKIM's date string (e.g. "05-Dis-2026"); else Malaysia wall date.
 */
function formatGregorianDisplay(jakimDateStr, date) {
    const parsed = parseJakimGregorianDate(jakimDateStr);
    if (parsed) {
        return parsed.day + ' ' + ENGLISH_SHORT_MONTHS[parsed.month - 1] + ' ' + parsed.year;
    }
    const p = getMalaysiaParts(date || nowDate());
    return p.day + ' ' + ENGLISH_SHORT_MONTHS[p.month - 1] + ' ' + p.year;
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
