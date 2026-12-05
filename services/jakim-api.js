/**
 * JAKIM e-Solat HTTPS client using libsoup (no shell-outs).
 * Endpoint validated 2026-12-05 against period=today&zone=SGR01.
 */

imports.gi.versions.Soup = '3.0';
const Soup = imports.gi.Soup;
const Gio = imports.gi.Gio;
const GLib = imports.gi.GLib;
const ByteArray = imports.byteArray;

const API_BASE = 'https://www.e-solat.gov.my/index.php';
const API_ROUTE = 'esolatApi/takwimsolat';
const DEFAULT_TIMEOUT_SEC = 15;

/**
 * Build today timetable URL for a zone code.
 */
function buildTodayUrl(zone) {
    const z = encodeURIComponent(zone || 'SGR01');
    return API_BASE + '?r=' + API_ROUTE + '&period=today&zone=' + z;
}

/**
 * Validate and normalize a JAKIM JSON payload.
 * Expected shape:
 * {
 *   status: "OK!",
 *   zone: "SGR01",
 *   periodType: "today",
 *   serverTime: "...",
 *   prayerTime: [{
 *     hijri, date, day,
 *     imsak, fajr, syuruk, dhuha, dhuhr, asr, maghrib, isha
 *   }]
 * }
 */
function parseJakimResponse(rawText) {
    let data;
    try {
        data = JSON.parse(rawText);
    } catch (e) {
        throw new Error('JAKIM response is not valid JSON');
    }
    if (!data || typeof data !== 'object') {
        throw new Error('JAKIM response missing object root');
    }
    const status = String(data.status || '');
    if (status.indexOf('OK') !== 0) {
        throw new Error('JAKIM status not OK: ' + status);
    }
    if (!Array.isArray(data.prayerTime) || data.prayerTime.length < 1) {
        throw new Error('JAKIM response missing prayerTime[]');
    }
    const day = data.prayerTime[0];
    const required = ['fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (let i = 0; i < required.length; i++) {
        if (!day[required[i]]) {
            throw new Error('JAKIM day missing field: ' + required[i]);
        }
    }
    return {
        status: status,
        zone: data.zone || null,
        periodType: data.periodType || null,
        serverTime: data.serverTime || null,
        bearing: data.bearing || null,
        lang: data.lang || null,
        day: {
            hijri: day.hijri || null,
            date: day.date || null,
            dayName: day.day || null,
            imsak: day.imsak || null,
            fajr: day.fajr,
            syuruk: day.syuruk,
            dhuha: day.dhuha || null,
            dhuhr: day.dhuhr,
            asr: day.asr,
            maghrib: day.maghrib,
            isha: day.isha
        },
        fetchedAt: new Date().toISOString()
    };
}

function createSession(timeoutSec) {
    const session = new Soup.Session();
    const t = timeoutSec > 0 ? timeoutSec : DEFAULT_TIMEOUT_SEC;
    try {
        session.set_timeout(t);
    } catch (e) {
        // Soup 3 property fallback
        try {
            session.timeout = t;
        } catch (e2) {}
    }
    try {
        session.set_user_agent('WaktuSolatJakimDesklet/1.0 (Cinnamon; libsoup)');
    } catch (e3) {}
    return session;
}

/**
 * Async HTTPS GET. callback(errorString|null, parsedObject|null, rawText|null)
 */
function fetchToday(zone, timeoutSec, callback) {
    const url = buildTodayUrl(zone);
    let session;
    let message;
    try {
        session = createSession(timeoutSec);
        message = Soup.Message.new('GET', url);
        if (!message) {
            callback('Failed to create HTTP message', null, null);
            return null;
        }
    } catch (e) {
        callback(String(e), null, null);
        return null;
    }

    const cancellable = new Gio.Cancellable();

    session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable, function (sess, result) {
        try {
            const bytes = sess.send_and_read_finish(result);
            const statusCode = message.get_status();
            if (statusCode < 200 || statusCode >= 300) {
                callback('HTTP ' + statusCode + ' from JAKIM', null, null);
                return;
            }
            const data = bytes.get_data();
            const raw = ByteArray.toString(data);
            const parsed = parseJakimResponse(raw);
            callback(null, parsed, raw);
        } catch (e) {
            callback(String(e.message || e), null, null);
        }
    });

    return { session: session, cancellable: cancellable, message: message };
}

/**
 * Disk cache helpers (JSON file under XDG cache).
 */
function getCacheFile(uuid, zone) {
    const dirPath = GLib.build_filenamev([
        GLib.get_user_cache_dir(),
        'waktu-solat-jakim@badotolab'
    ]);
    const dir = Gio.File.new_for_path(dirPath);
    try {
        if (!dir.query_exists(null)) {
            dir.make_directory_with_parents(null);
        }
    } catch (e) {}
    const safeZone = String(zone || 'SGR01').replace(/[^A-Za-z0-9_-]/g, '_');
    return Gio.File.new_for_path(GLib.build_filenamev([dirPath, 'cache-' + safeZone + '.json']));
}

function writeCache(uuid, zone, parsed) {
    try {
        const file = getCacheFile(uuid, zone);
        const payload = JSON.stringify(parsed);
        file.replace_contents(payload, null, false, Gio.FileCreateFlags.REPLACE_DESTINATION, null);
        return true;
    } catch (e) {
        global.logError('waktu-solat cache write failed: ' + e);
        return false;
    }
}

function readCache(uuid, zone) {
    try {
        const file = getCacheFile(uuid, zone);
        if (!file.query_exists(null)) {
            return null;
        }
        const [ok, bytes] = file.load_contents(null);
        if (!ok) {
            return null;
        }
        const raw = ByteArray.toString(bytes);
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.day) {
            return null;
        }
        parsed.fromCache = true;
        return parsed;
    } catch (e) {
        return null;
    }
}
