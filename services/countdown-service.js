/**
 * Next-prayer selection and countdown using Asia/Kuala_Lumpur wall time.
 * Advances past each prayer; after Isyak, next is tomorrow's Subuh.
 */

const DateUtils = require('./utils/date-utils');

/**
 * @param {Array<{id:string,label:string,time:string|null,seconds:number|null}>} prayers
 * @param {Date} [now]
 * @returns {{next:object|null, countdownSeconds:number, afterMidnight:boolean}}
 */
function getNextPrayer(prayers, now) {
    const current = now || DateUtils.nowDate();
    const nowSec = DateUtils.malaysiaSecondsSinceMidnight(current);
    if (!prayers || prayers.length === 0) {
        return { next: null, countdownSeconds: 0, afterMidnight: false };
    }

    for (let i = 0; i < prayers.length; i++) {
        const p = prayers[i];
        if (p.seconds == null) {
            continue;
        }
        if (p.seconds > nowSec) {
            return {
                next: p,
                countdownSeconds: p.seconds - nowSec,
                afterMidnight: false
            };
        }
    }

    // All today's prayers have passed — next is first valid prayer tomorrow (Subuh).
    let first = null;
    for (let j = 0; j < prayers.length; j++) {
        if (prayers[j].seconds != null) {
            first = prayers[j];
            break;
        }
    }
    if (!first) {
        return { next: null, countdownSeconds: 0, afterMidnight: true };
    }
    const secsToMidnight = 86400 - nowSec;
    return {
        next: first,
        countdownSeconds: secsToMidnight + first.seconds,
        afterMidnight: true
    };
}

function formatCountdown(seconds) {
    return DateUtils.formatCountdown(seconds);
}
