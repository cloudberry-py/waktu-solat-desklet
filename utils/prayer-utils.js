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
 * Common JAKIM zone codes with district descriptions for settings.
 */
const JAKIM_ZONES = [
    ['JHR01', 'Johor — Pulau Aur dan Pemanggil'],
    ['JHR02', 'Johor — Johor Bahru, Kota Tinggi, Mersing, Kulai'],
    ['JHR03', 'Johor — Kluang, Pontian'],
    ['JHR04', 'Johor — Batu Pahat, Muar, Segamat, Tangkak'],
    ['KDH01', 'Kedah — Kota Setar, Kubang Pasu, Pokok Sena'],
    ['KDH02', 'Kedah — Kuala Muda, Yan, Pendang'],
    ['KDH03', 'Kedah — Padang Terap, Sik'],
    ['KDH04', 'Kedah — Baling'],
    ['KDH05', 'Kedah — Kulim, Bandar Baharu'],
    ['KDH06', 'Kedah — Langkawi'],
    ['KDH07', 'Kedah — Gunung Jerai'],
    ['KTN01', 'Kelantan — Kota Bharu, Bachok, Pasir Mas, Tumpat, dll.'],
    ['KTN03', 'Kelantan — Gua Musang, Jeli'],
    ['MLK01', 'Melaka — Seluruh negeri'],
    ['NGS01', 'N. Sembilan — Tampin, Jempol'],
    ['NGS02', 'N. Sembilan — Seremban, Port Dickson, dll.'],
    ['PHG01', 'Pahang — Pulau Tioman'],
    ['PHG02', 'Pahang — Kuantan, Pekan, Rompin'],
    ['PHG03', 'Pahang — Jerantut, Temerloh, Maran, Bera'],
    ['PHG04', 'Pahang — Bentong, Lipis, Raub'],
    ['PHG05', 'Pahang — Genting Sempah, Janda Baik, Bukit Tinggi'],
    ['PHG06', 'Pahang — Cameron Highlands, Genting Highlands'],
    ['PLS01', 'Perlis — Kangar, Padang Besar, Arau'],
    ['PNG01', 'Pulau Pinang — Seluruh negeri'],
    ['PRK01', 'Perak — Tapah, Slim River, Tanjung Malim'],
    ['PRK02', 'Perak — Ipoh, Kuala Kangsar, Kampar'],
    ['PRK03', 'Perak — Lenggong, Pengkalan Hulu, Grik'],
    ['PRK04', 'Perak — Temengor, Belum'],
    ['PRK05', 'Perak — Teluk Intan, Lumut, Sitiawan'],
    ['PRK06', 'Perak — Taiping, Selama, Parit Buntar'],
    ['PRK07', 'Perak — Bukit Larut'],
    ['SBH01', 'Sabah — Sandakan'],
    ['SBH02', 'Sabah — Beluran, Telupid'],
    ['SBH03', 'Sabah — Lahad Datu, Kunak, Semporna'],
    ['SBH04', 'Sabah — Tawau, Balong, Merotai'],
    ['SBH05', 'Sabah — Kudat, Kota Marudu, Pitas'],
    ['SBH06', 'Sabah — Gunung Kinabalu'],
    ['SBH07', 'Sabah — Kota Kinabalu, Penampang, Tuaran'],
    ['SBH08', 'Sabah — Beaufort, Sipitang, Tenom'],
    ['SBH09', 'Sabah — Keningau, Tambunan, Nabawan'],
    ['SWK01', 'Sarawak — Limbang, Lawas'],
    ['SWK02', 'Sarawak — Miri, Niah, Marudi'],
    ['SWK03', 'Sarawak — Bintulu, Tatau, Belaga'],
    ['SWK04', 'Sarawak — Sibu, Mukah, Kanowit'],
    ['SWK05', 'Sarawak — Sarikei, Matu, Daro'],
    ['SWK06', 'Sarawak — Sri Aman, Betong, Saratok'],
    ['SWK07', 'Sarawak — Samarahan, Serian, Simunjan'],
    ['SWK08', 'Sarawak — Kuching, Bau, Lundu'],
    ['SWK09', 'Sarawak — Zon Khas (Kampung Patarikan)'],
    ['SGR01', 'Selangor — Gombak, Petaling, Sepang, Hulu Langat, Shah Alam'],
    ['SGR02', 'Selangor — Kuala Selangor, Sabak Bernam'],
    ['SGR03', 'Selangor — Klang, Kuala Langat'],
    ['TRG01', 'Terengganu — Kuala Terengganu, Marang, Kuala Nerus'],
    ['TRG02', 'Terengganu — Besut, Setiu'],
    ['TRG03', 'Terengganu — Hulu Terengganu'],
    ['TRG04', 'Terengganu — Dungun, Kemaman'],
    ['WLY01', 'Wilayah Persekutuan — Kuala Lumpur, Putrajaya'],
    ['WLY02', 'Wilayah Persekutuan — Labuan']
];

function getZoneLabel(code) {
    for (let i = 0; i < JAKIM_ZONES.length; i++) {
        if (JAKIM_ZONES[i][0] === code) {
            return JAKIM_ZONES[i][1];
        }
    }
    return code || '';
}
