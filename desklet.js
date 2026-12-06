/**
 * Waktu Solat JAKIM — Cinnamon desklet
 * UUID: waktu-solat-jakim@badotolab
 *
 * Uses Cinnamon Desklet + Settings APIs and libsoup for HTTPS.
 * Does not calculate prayer times; displays JAKIM e-Solat data only.
 */

const Desklet = imports.ui.desklet;
const Settings = imports.ui.settings;
const Mainloop = imports.mainloop;
const St = imports.gi.St;
const GLib = imports.gi.GLib;
const Gettext = imports.gettext;
const Lang = imports.lang;

const UUID = 'waktu-solat-jakim@badotolab';
const JakimApi = require('./services/jakim-api');
const PrayerTimeService = require('./services/prayer-time-service');
const PrayerUtils = require('./utils/prayer-utils');

Gettext.bindtextdomain(UUID, GLib.get_home_dir() + '/.local/share/locale');

function _(str) {
    return Gettext.dgettext(UUID, str) || str;
}

class WaktuSolatDesklet extends Desklet.Desklet {
    constructor(metadata, desklet_id) {
        super(metadata, desklet_id);
        this.metadata = metadata;
        this._desklet_id = desklet_id;
        this._tickId = 0;
        this._refreshId = 0;
        this._appearanceTimeoutId = 0;
        this._fetchHandle = null;
        this._parsed = null;
        this._lastError = null;
        this._statusText = _('Loading JAKIM timetable…');
        this._prayerRows = {};

        this._buildUi();
        this._bindSettings();
        this._applyAppearance();
        this.setHeader(_('Waktu Solat'));
    }

    _buildUi() {
        this._root = new St.BoxLayout({
            vertical: true,
            style_class: 'wsj-root wsj-theme-dark'
        });

        this._headerBox = new St.BoxLayout({
            vertical: true,
            style_class: 'wsj-header'
        });
        this._titleLabel = new St.Label({
            text: _('Waktu Solat'),
            style_class: 'wsj-title'
        });
        this._zoneLabel = new St.Label({
            text: '',
            style_class: 'wsj-zone'
        });
        this._headerBox.add_child(this._titleLabel);
        this._headerBox.add_child(this._zoneLabel);

        this._clockLabel = new St.Label({
            text: '--:--:--',
            style_class: 'wsj-clock'
        });

        this._datesBox = new St.BoxLayout({
            vertical: true,
            style_class: 'wsj-dates'
        });
        this._gregorianLabel = new St.Label({
            text: '',
            style_class: 'wsj-date'
        });
        this._hijriLabel = new St.Label({
            text: '',
            style_class: 'wsj-hijri'
        });
        this._datesBox.add_child(this._gregorianLabel);
        this._datesBox.add_child(this._hijriLabel);

        this._nextBox = new St.BoxLayout({
            vertical: true,
            style_class: 'wsj-next-box'
        });
        this._nextCaption = new St.Label({
            text: _('Next prayer'),
            style_class: 'wsj-next-label'
        });
        this._nextNameLabel = new St.Label({
            text: '—',
            style_class: 'wsj-next-name'
        });
        this._countdownLabel = new St.Label({
            text: '--:--:--',
            style_class: 'wsj-countdown'
        });
        this._nextBox.add_child(this._nextCaption);
        this._nextBox.add_child(this._nextNameLabel);
        this._nextBox.add_child(this._countdownLabel);

        this._prayerList = new St.BoxLayout({
            vertical: true,
            style_class: 'wsj-prayer-list'
        });

        this._statusLabel = new St.Label({
            text: this._statusText,
            style_class: 'wsj-status'
        });

        this._root.add_child(this._headerBox);
        this._root.add_child(this._clockLabel);
        this._root.add_child(this._datesBox);
        this._root.add_child(this._nextBox);
        this._root.add_child(this._prayerList);
        this._root.add_child(this._statusLabel);

        this.setContent(this._root);
    }

    _bindSettings() {
        this.settings = new Settings.DeskletSettings(this, UUID, this._desklet_id);
        // Entry fields (date-format / time-format) notify on every keystroke via sync DBus.
        // Debounce UI work so the settings dialog stays responsive.
        this.settings.bind('zone-code', 'zoneCode', this._onSettingsChanged);
        this.settings.bind('theme', 'theme', this._onAppearanceChanged);
        this.settings.bind('clock-format', 'clockFormat', this._onAppearanceChanged);
        this.settings.bind('date-format', 'dateFormat', this._onAppearanceChanged);
        this.settings.bind('time-format', 'timeFormat', this._onAppearanceChanged);
        this.settings.bind('font-size', 'fontSize', this._onAppearanceChanged);
        this.settings.bind('desklet-width', 'deskletWidth', this._onAppearanceChanged);
        this.settings.bind('show-syuruk', 'showSyuruk', this._onSettingsChanged);
        this.settings.bind('show-hijri', 'showHijri', this._onAppearanceChanged);
        this.settings.bind('refresh-interval', 'refreshInterval', this._onRefreshSettingsChanged);
        this.settings.bind('request-timeout', 'requestTimeout', this._onSettingsChanged);
    }

    _viewOptions() {
        return {
            includeSyuruk: this.showSyuruk !== false,
            use12h: this.clockFormat === '12h',
            dateFormat: this.dateFormat || 'ddd D MMM YYYY',
            timeFormat: this.timeFormat || ''
        };
    }

    _onAppearanceChanged() {
        // Defer off the DBus updateSetting stack; coalesce rapid entry keystrokes.
        if (this._appearanceTimeoutId) {
            Mainloop.source_remove(this._appearanceTimeoutId);
            this._appearanceTimeoutId = 0;
        }
        this._appearanceTimeoutId = Mainloop.timeout_add(150, Lang.bind(this, function () {
            this._appearanceTimeoutId = 0;
            try {
                this._applyAppearance();
                this._renderFromParsed();
            } catch (e) {
                global.logError('waktu-solat appearance update failed: ' + e);
            }
            return false;
        }));
    }

    _onSettingsChanged() {
        this._onAppearanceChanged();
        this._fetchTimes(false);
    }

    _onRefreshSettingsChanged() {
        this._scheduleRefresh();
    }

    _applyAppearance() {
        const theme = this.theme === 'light' ? 'light' : 'dark';
        this._root.style_class = 'wsj-root wsj-theme-' + theme;
        const size = this.fontSize || 12;
        const width = this.deskletWidth || 260;
        this._root.style = 'font-size: ' + size + 'pt; width: ' + width + 'px;';
        this._hijriLabel.visible = this.showHijri !== false;
    }

    on_desklet_added_to_desktop() {
        this._fetchTimes(true);
        this._scheduleTick();
        this._scheduleRefresh();
    }

    on_desklet_removed() {
        this._clearTick();
        this._clearRefresh();
        this._clearAppearanceTimeout();
        this._cancelFetch();
        // Do NOT call settings.finalize() here.
        // Desklet.destroy() finishes asynchronously (~500ms fade). Reload unloads then
        // loads a new instance immediately; a late finalize() nulls SettingsManager for
        // this instance_id and makes cinnamon-settings freeze on sync updateSetting DBus
        // calls (entry keystrokes for date-format/time-format).
    }

    _clearTick() {
        if (this._tickId) {
            Mainloop.source_remove(this._tickId);
            this._tickId = 0;
        }
    }

    _clearRefresh() {
        if (this._refreshId) {
            Mainloop.source_remove(this._refreshId);
            this._refreshId = 0;
        }
    }

    _clearAppearanceTimeout() {
        if (this._appearanceTimeoutId) {
            Mainloop.source_remove(this._appearanceTimeoutId);
            this._appearanceTimeoutId = 0;
        }
    }

    _scheduleTick() {
        this._clearTick();
        this._tickId = Mainloop.timeout_add_seconds(1, Lang.bind(this, function () {
            this._renderFromParsed();
            return true;
        }));
    }

    _scheduleRefresh() {
        this._clearRefresh();
        let minutes = parseInt(this.refreshInterval, 10);
        if (!minutes || minutes < 15) {
            minutes = 60;
        }
        this._refreshId = Mainloop.timeout_add_seconds(minutes * 60, Lang.bind(this, function () {
            this._fetchTimes(false);
            return true;
        }));
    }

    _cancelFetch() {
        if (this._fetchHandle && this._fetchHandle.cancellable) {
            try {
                this._fetchHandle.cancellable.cancel();
            } catch (e) {}
        }
        this._fetchHandle = null;
    }

    _fetchTimes(allowCacheFirst) {
        const zone = this.zoneCode || 'SGR01';
        const timeout = parseInt(this.requestTimeout, 10) || 15;

        if (allowCacheFirst) {
            const cached = JakimApi.readCache(UUID, zone);
            if (cached) {
                this._parsed = cached;
                this._lastError = null;
                this._statusText = _('Showing cached JAKIM data');
                this._renderFromParsed();
            }
        }

        this._cancelFetch();
        this._statusLabel.style_class = 'wsj-status';
        if (!this._parsed) {
            this._statusLabel.set_text(_('Fetching JAKIM timetable…'));
        }

        this._fetchHandle = JakimApi.fetchToday(zone, timeout, Lang.bind(this, function (err, parsed) {
            this._fetchHandle = null;
            if (err) {
                this._lastError = err;
                const cached = this._parsed || JakimApi.readCache(UUID, zone);
                if (cached) {
                    cached.fromCache = true;
                    this._parsed = cached;
                    this._statusText = _('Offline — cached JAKIM data');
                } else {
                    this._statusText = _('Network error: ') + err;
                }
                this._renderFromParsed();
                return;
            }
            parsed.fromCache = false;
            this._parsed = parsed;
            this._lastError = null;
            JakimApi.writeCache(UUID, zone, parsed);
            this._statusText = _('Updated from JAKIM');
            this._renderFromParsed();
        }));
    }

    _ensurePrayerRows(prayers) {
        const wanted = {};
        for (let i = 0; i < prayers.length; i++) {
            wanted[prayers[i].id] = true;
        }
        // Remove rows no longer shown (e.g. Syuruk hidden)
        const existingIds = Object.keys(this._prayerRows);
        for (let j = 0; j < existingIds.length; j++) {
            const id = existingIds[j];
            if (!wanted[id]) {
                const row = this._prayerRows[id];
                this._prayerList.remove_child(row.box);
                delete this._prayerRows[id];
            }
        }
        // Create any missing rows, then force visual order:
        // Subuh → Syuruk → Zohor → Asar → Maghrib → Isyak
        for (let k = 0; k < prayers.length; k++) {
            const p = prayers[k];
            if (!this._prayerRows[p.id]) {
                const box = new St.BoxLayout({
                    vertical: false,
                    style_class: 'wsj-prayer-row'
                });
                const name = new St.Label({
                    text: p.label,
                    style_class: 'wsj-prayer-name'
                });
                const time = new St.Label({
                    text: p.displayTime || '--:--',
                    style_class: 'wsj-prayer-time'
                });
                const spacer = new St.Widget({ x_expand: true });
                box.add_child(name);
                box.add_child(spacer);
                box.add_child(time);
                this._prayerRows[p.id] = { box: box, name: name, time: time };
            }
        }
        // Re-parent in canonical order so Syuruk always sits under Subuh
        // even after show/hide toggles (add_child alone would append at end).
        for (let n = 0; n < prayers.length; n++) {
            const row = this._prayerRows[prayers[n].id];
            if (!row) {
                continue;
            }
            const parent = row.box.get_parent();
            if (parent === this._prayerList) {
                this._prayerList.remove_child(row.box);
            }
            this._prayerList.add_child(row.box);
        }
    }

    _renderFromParsed() {
        const vm = PrayerTimeService.buildViewModel(this._parsed, this._viewOptions());

        this._clockLabel.set_text(vm.clockText);
        this._gregorianLabel.set_text(vm.gregorianText || '');
        this._hijriLabel.set_text(vm.hijriText || '');
        this._hijriLabel.visible = this.showHijri !== false && !!vm.hijriText;

        const zoneText = vm.zoneLabel ||
            PrayerUtils.getZoneLabel(this.zoneCode || vm.zone || 'SGR01') ||
            '';
        this._zoneLabel.set_text(zoneText);

        if (vm.next) {
            this._nextNameLabel.set_text(vm.next.label + '  ·  ' + (vm.next.displayTime || ''));
            this._countdownLabel.set_text(vm.countdownText);
        } else {
            this._nextNameLabel.set_text('—');
            this._countdownLabel.set_text('--:--:--');
        }

        this._ensurePrayerRows(vm.prayers);
        const nextId = vm.next ? vm.next.id : null;
        for (let i = 0; i < vm.prayers.length; i++) {
            const p = vm.prayers[i];
            const row = this._prayerRows[p.id];
            if (!row) {
                continue;
            }
            row.name.set_text(p.label);
            row.time.set_text(p.displayTime || '--:--');
            row.box.style_class = 'wsj-prayer-row' + (p.id === nextId ? ' wsj-next' : '');
        }

        let status = this._statusText || '';
        if (vm.fromCache && !this._lastError) {
            status = _('Cached JAKIM data');
            this._statusLabel.style_class = 'wsj-status wsj-cached';
        } else if (this._lastError && vm.fromCache) {
            status = _('Offline — cached JAKIM data');
            this._statusLabel.style_class = 'wsj-status wsj-cached';
        } else if (this._lastError && !vm.ok) {
            status = _('Error: ') + this._lastError;
            this._statusLabel.style_class = 'wsj-status wsj-error';
        } else {
            this._statusLabel.style_class = 'wsj-status';
        }
        this._statusLabel.set_text(status);
    }
}

function main(metadata, desklet_id) {
    return new WaktuSolatDesklet(metadata, desklet_id);
}
