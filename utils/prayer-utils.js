/**
 * Prayer name mapping and display helpers.
 * Official JAKIM field names are never altered into calculated times.
 */

const PRAYER_ORDER = ['subuh', 'syuruk', 'zohor', 'asar', 'maghrib', 'isyak'];

const PRAYER_META = {
    subuh: { label: 'Subuh', apiKey: 'fajr' },
    syuruk: { label: 'Syuruk', apiKey: 'syuruk' },
    zohor: { label: 'Zohor', apiKey: 'dhuhr' },
    asar: { label: 'Asar', apiKey: 'asr' },
    maghrib: { label: 'Maghrib', apiKey: 'maghrib' },
    isyak: { label: 'Isyak', apiKey: 'isha' }
};

/**
 * Ordered prayer ids, optionally excluding Syuruk.
 */
function getPrayerIds(includeSyuruk) {
    if (includeSyuruk) {
        return PRAYER_ORDER.slice();
    }
    return PRAYER_ORDER.filter(function (id) {
        return id !== 'syuruk';
    });
}

function getPrayerLabel(id) {
    return (PRAYER_META[id] && PRAYER_META[id].label) || id;
}

function getApiKey(id) {
    return (PRAYER_META[id] && PRAYER_META[id].apiKey) || null;
}

/**
 * Build {id, label, time, seconds} entries from a parsed JAKIM day object.
 * `times` maps api keys to "HH:MM:SS" strings. Seconds come from parseTimeToSeconds.
 */
function buildPrayerList(times, includeSyuruk, parseTimeToSeconds) {
    const ids = getPrayerIds(includeSyuruk);
    const list = [];
    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const apiKey = getApiKey(id);
        const raw = times && apiKey ? times[apiKey] : null;
        const seconds = parseTimeToSeconds(raw);
        list.push({
            id: id,
            label: getPrayerLabel(id),
            time: raw || null,
            seconds: seconds
        });
    }
    return list;
}

/**
 * JAKIM zone codes → area name only (no state / code) for desklet display.
 */
const JAKIM_ZONES = [
    ['JHR01', 'Pulau Aur dan Pemanggil'],
    ['JHR02', 'Johor Bahru, Kota Tinggi, Mersing, Kulai'],
    ['JHR03', 'Kluang, Pontian'],
    ['JHR04', 'Batu Pahat, Muar, Segamat, Tangkak'],
    ['KDH01', 'Kota Setar, Kubang Pasu, Pokok Sena'],
    ['KDH02', 'Kuala Muda, Yan, Pendang'],
    ['KDH03', 'Padang Terap, Sik'],
    ['KDH04', 'Baling'],
    ['KDH05', 'Kulim, Bandar Baharu'],
    ['KDH06', 'Langkawi'],
    ['KDH07', 'Gunung Jerai'],
    ['KTN01', 'Kota Bharu, Bachok, Pasir Mas, Tumpat, dll.'],
    ['KTN03', 'Gua Musang, Jeli'],
    ['MLK01', 'Seluruh negeri Melaka'],
    ['NGS01', 'Tampin, Jempol'],
    ['NGS02', 'Seremban, Port Dickson, dll.'],
    ['PHG01', 'Pulau Tioman'],
    ['PHG02', 'Kuantan, Pekan, Rompin'],
    ['PHG03', 'Jerantut, Temerloh, Maran, Bera'],
    ['PHG04', 'Bentong, Lipis, Raub'],
    ['PHG05', 'Genting Sempah, Janda Baik, Bukit Tinggi'],
    ['PHG06', 'Cameron Highlands, Genting Highlands'],
    ['PLS01', 'Kangar, Padang Besar, Arau'],
    ['PNG01', 'Seluruh negeri Pulau Pinang'],
    ['PRK01', 'Tapah, Slim River, Tanjung Malim'],
    ['PRK02', 'Ipoh, Kuala Kangsar, Kampar'],
    ['PRK03', 'Lenggong, Pengkalan Hulu, Grik'],
    ['PRK04', 'Temengor, Belum'],
    ['PRK05', 'Teluk Intan, Lumut, Sitiawan'],
    ['PRK06', 'Taiping, Selama, Parit Buntar'],
    ['PRK07', 'Bukit Larut'],
    ['SBH01', 'Sandakan'],
    ['SBH02', 'Beluran, Telupid'],
    ['SBH03', 'Lahad Datu, Kunak, Semporna'],
    ['SBH04', 'Tawau, Balong, Merotai'],
    ['SBH05', 'Kudat, Kota Marudu, Pitas'],
    ['SBH06', 'Gunung Kinabalu'],
    ['SBH07', 'Kota Kinabalu, Penampang, Tuaran'],
    ['SBH08', 'Beaufort, Sipitang, Tenom'],
    ['SBH09', 'Keningau, Tambunan, Nabawan'],
    ['SWK01', 'Limbang, Lawas'],
    ['SWK02', 'Miri, Niah, Marudi'],
    ['SWK03', 'Bintulu, Tatau, Belaga'],
    ['SWK04', 'Sibu, Mukah, Kanowit'],
    ['SWK05', 'Sarikei, Matu, Daro'],
    ['SWK06', 'Sri Aman, Betong, Saratok'],
    ['SWK07', 'Samarahan, Serian, Simunjan'],
    ['SWK08', 'Kuching, Bau, Lundu'],
    ['SWK09', 'Zon Khas (Kampung Patarikan)'],
    ['SGR01', 'Gombak, Petaling, Sepang, Hulu Langat, Shah Alam'],
    ['SGR02', 'Kuala Selangor, Sabak Bernam'],
    ['SGR03', 'Klang, Kuala Langat'],
    ['TRG01', 'Kuala Terengganu, Marang, Kuala Nerus'],
    ['TRG02', 'Besut, Setiu'],
    ['TRG03', 'Hulu Terengganu'],
    ['TRG04', 'Dungun, Kemaman'],
    ['WLY01', 'Kuala Lumpur, Putrajaya'],
    ['WLY02', 'Labuan']
];

/** Area name only for desklet UI (no zone code, no state). */
function getZoneLabel(code) {
    for (let i = 0; i < JAKIM_ZONES.length; i++) {
        if (JAKIM_ZONES[i][0] === code) {
            return JAKIM_ZONES[i][1];
        }
    }
    return '';
}
