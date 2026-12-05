/**
 * Parses JAKIM day payloads into display-ready prayer lists.
 * Never invents or adjusts official times.
 */

const DateUtils = require('./utils/date-utils');
const PrayerUtils = require('./utils/prayer-utils');
const Countdown = require('./services/countdown-service');

/**
 * @param {object} parsed - output of jakim-api.parseJakimResponse (or cache)
 * @param {{includeSyuruk?:boolean, use12h?:boolean, dateFormat?:string, timeFormat?:string}} options
 */
function buildViewModel(parsed, options) {
    const opts = options || {};
    const includeSyuruk = opts.includeSyuruk !== false;
    const use12h = !!opts.use12h;
    const dateFormat = opts.dateFormat || 'ddd D MMM YYYY';
    const timeFormat = opts.timeFormat || '';
    const now = DateUtils.nowDate();

    // Prayer row times: custom time-format without seconds when blank uses HH:mm / h:mm A
    const prayerTimePattern = timeFormat && String(timeFormat).trim()
        ? String(timeFormat).trim().replace(/:?ss/g, '').replace(/\s+/g, ' ').trim()
        : '';

    if (!parsed || !parsed.day) {
        return {
            ok: false,
            error: 'No prayer data',
            prayers: [],
            next: null,
            countdownSeconds: 0,
            countdownText: '--:--:--',
            clockText: DateUtils.formatLiveClock(now, use12h, timeFormat),
            gregorianText: DateUtils.formatGregorianDisplay(null, now, dateFormat, null),
            hijriText: '',
            zone: null,
            fromCache: false,
            dayKey: DateUtils.malaysiaDayKey(now)
        };
    }

    const day = parsed.day;
    const times = {
        fajr: day.fajr,
        syuruk: day.syuruk,
        dhuhr: day.dhuhr,
        asr: day.asr,
        maghrib: day.maghrib,
        isha: day.isha
    };

    const prayers = PrayerUtils.buildPrayerList(
        times,
        includeSyuruk,
        DateUtils.parseTimeToSeconds
    );

    // Attach formatted display times (official values, display-only formatting)
    for (let i = 0; i < prayers.length; i++) {
        prayers[i].displayTime = DateUtils.formatClockFromSeconds(
            prayers[i].seconds,
            use12h,
            prayerTimePattern
        );
    }

    const nextInfo = Countdown.getNextPrayer(prayers, now);

    return {
        ok: true,
        error: null,
        prayers: prayers,
        next: nextInfo.next,
        countdownSeconds: nextInfo.countdownSeconds,
        countdownText: Countdown.formatCountdown(nextInfo.countdownSeconds),
        afterMidnight: nextInfo.afterMidnight,
        clockText: DateUtils.formatLiveClock(now, use12h, timeFormat),
        gregorianText: DateUtils.formatGregorianDisplay(day.date, now, dateFormat, day.dayName),
        hijriText: DateUtils.formatHijriDisplay(day.hijri),
        zone: parsed.zone || null,
        zoneLabel: PrayerUtils.getZoneLabel(parsed.zone),
        fromCache: !!parsed.fromCache,
        serverTime: parsed.serverTime || null,
        fetchedAt: parsed.fetchedAt || null,
        dayKey: DateUtils.malaysiaDayKey(now),
        dayName: day.dayName || null
    };
}

/**
 * Tick-only refresh: recompute clock/countdown from existing parsed day.
 */
function refreshClock(parsed, options) {
    return buildViewModel(parsed, options);
}
