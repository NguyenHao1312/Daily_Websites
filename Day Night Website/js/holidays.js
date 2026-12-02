/* ============================================================================
   ClockTime33 — Holiday Calendar & Vietnamese Lunisolar Engine
   Pure, zero-dependency, CSP-compliant ('script-src self') module.
   Exposes window.DayNightHolidays.
   ============================================================================ */
(() => {
    'use strict';

    const PI = Math.PI;
    const RAD = PI / 180;
    const TZ_VN = 7;

    const HOLIDAY_IDS = Object.freeze([
        'newyear',
        'tet',
        'valentine',
        'midautumn',
        'halloween',
        'noel'
    ]);

    const OVERLAP_PRIORITY = Object.freeze([
        'tet',
        'noel',
        'newyear',
        'midautumn',
        'halloween',
        'valentine'
    ]);

    const HOLIDAY_CATALOG = Object.freeze([
        Object.freeze({
            id: 'tet',
            labelKey: 'holidayTet',
            defaultName: 'Lunar New Year (Tết)',
            calendarType: 'lunar',
            priority: 1,
            lunarMonth: 1,
            lunarDay: 1
        }),
        Object.freeze({
            id: 'noel',
            labelKey: 'holidayNoel',
            defaultName: 'Christmas (Noel)',
            calendarType: 'solar',
            priority: 2,
            month: 12,
            day: 25
        }),
        Object.freeze({
            id: 'newyear',
            labelKey: 'holidayNewYear',
            defaultName: "New Year's Day",
            calendarType: 'solar',
            priority: 3,
            month: 1,
            day: 1
        }),
        Object.freeze({
            id: 'midautumn',
            labelKey: 'holidayMidAutumn',
            defaultName: 'Mid-Autumn Festival',
            calendarType: 'lunar',
            priority: 4,
            lunarMonth: 8,
            lunarDay: 15
        }),
        Object.freeze({
            id: 'halloween',
            labelKey: 'holidayHalloween',
            defaultName: 'Halloween',
            calendarType: 'solar',
            priority: 5,
            month: 10,
            day: 31
        }),
        Object.freeze({
            id: 'valentine',
            labelKey: 'holidayValentine',
            defaultName: "Valentine's Day",
            calendarType: 'solar',
            priority: 6,
            month: 2,
            day: 14
        })
    ]);

    const CATALOG_MAP = Object.create(null);
    for (let i = 0; i < HOLIDAY_CATALOG.length; i++) {
        CATALOG_MAP[HOLIDAY_CATALOG[i].id] = HOLIDAY_CATALOG[i];
    }

    function jdFromDate(dd, mm, yy) {
        const a = Math.floor((14 - mm) / 12);
        const y = yy + 4800 - a;
        const m = mm + 12 * a - 3;
        let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y +
            Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
        if (jd < 2299161) {
            jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
        }
        return jd;
    }

    function jdToDate(jd) {
        let a, b, c;
        if (jd > 2299160) {
            a = jd + 32044;
            b = Math.floor((4 * a + 3) / 146097);
            c = a - Math.floor((b * 146097) / 4);
        } else {
            b = 0;
            c = jd + 32082;
        }
        const d = Math.floor((4 * c + 3) / 1461);
        const e = c - Math.floor((1461 * d) / 4);
        const m = Math.floor((5 * e + 2) / 153);
        const day = e - Math.floor((153 * m + 2) / 5) + 1;
        const month = m + 3 - 12 * Math.floor(m / 10);
        const year = b * 100 + d - 4800 + Math.floor(m / 10);
        return [day, month, year];
    }

    function approxDeltaTSeconds(yearApprox) {
        if (yearApprox >= 2000) {
            return 63 + (yearApprox - 2000) * 0.45;
        }
        const t = yearApprox - 1900;
        return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * t * t * t * t;
    }

    // Full Meeus Ch. 49 New Moon (J2000 epoch) converted from TD to UT via Delta-T
    function newMoonMeeusUT(k) {
        const T = k / 1236.85;
        const T2 = T * T;
        const T3 = T2 * T;
        const T4 = T3 * T;

        let jde = 2451550.09766 +
            29.530588861 * k +
            0.00015437 * T2 -
            0.000000150 * T3 +
            0.00000000073 * T4;

        const E = 1 - 0.002516 * T - 0.0000074 * T2;
        const E2 = E * E;

        const M = (2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * RAD;
        const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * RAD;
        const F = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * RAD;
        const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * RAD;

        let corr =
            -0.40720 * Math.sin(Mp) +
            0.17241 * E * Math.sin(M) +
            0.01608 * Math.sin(2 * Mp) +
            0.01039 * Math.sin(2 * F) +
            0.00739 * E * Math.sin(Mp - M) -
            0.00514 * E * Math.sin(Mp + M) +
            0.00208 * E2 * Math.sin(2 * M) -
            0.00111 * Math.sin(Mp - 2 * F) -
            0.00057 * Math.sin(Mp + 2 * F) +
            0.00056 * E * Math.sin(2 * Mp + M) -
            0.00042 * Math.sin(3 * Mp) +
            0.00042 * E * Math.sin(M + 2 * F) +
            0.00038 * E * Math.sin(M - 2 * F) -
            0.00024 * E * Math.sin(2 * Mp - M) -
            0.00017 * Math.sin(Om) -
            0.00007 * Math.sin(Mp + 2 * M) +
            0.00004 * Math.sin(2 * Mp - 2 * F) +
            0.00004 * Math.sin(3 * M) +
            0.00003 * Math.sin(Mp + M - 2 * F) +
            0.00003 * Math.sin(2 * Mp + 2 * F) -
            0.00003 * Math.sin(Mp + M + 2 * F) +
            0.00003 * Math.sin(Mp - M + 2 * F) -
            0.00002 * Math.sin(Mp - M - 2 * F) -
            0.00002 * Math.sin(3 * Mp + M) +
            0.00002 * Math.sin(4 * Mp);

        const A1 = (299.77 + 0.107408 * k - 0.009173 * T2) * RAD;
        const A2 = (251.88 + 0.016321 * k) * RAD;
        const A3 = (251.83 + 26.651886 * k) * RAD;
        const A4 = (349.42 + 36.412478 * k) * RAD;
        const A5 = (84.66 + 18.206239 * k) * RAD;
        const A6 = (141.74 + 53.303771 * k) * RAD;
        const A7 = (207.14 + 2.453732 * k) * RAD;
        const A8 = (154.84 + 7.306860 * k) * RAD;
        const A9 = (34.52 + 27.261239 * k) * RAD;
        const A10 = (207.19 + 0.121824 * k) * RAD;
        const A11 = (291.34 + 1.844379 * k) * RAD;
        const A12 = (161.72 + 24.198154 * k) * RAD;
        const A13 = (239.56 + 25.513099 * k) * RAD;
        const A14 = (331.55 + 3.592518 * k) * RAD;

        corr +=
            0.000325 * Math.sin(A1) +
            0.000165 * Math.sin(A2) +
            0.000164 * Math.sin(A3) +
            0.000126 * Math.sin(A4) +
            0.000110 * Math.sin(A5) +
            0.000062 * Math.sin(A6) +
            0.000060 * Math.sin(A7) +
            0.000056 * Math.sin(A8) +
            0.000047 * Math.sin(A9) +
            0.000042 * Math.sin(A10) +
            0.000040 * Math.sin(A11) +
            0.000037 * Math.sin(A12) +
            0.000035 * Math.sin(A13) +
            0.000023 * Math.sin(A14);

        jde += corr;
        const yearApprox = 2000 + k / 12.3685;
        const dtSec = approxDeltaTSeconds(yearApprox);
        return jde - dtSec / 86400;
    }

    function getNewMoonDay(k, timeZone) {
        return Math.floor(newMoonMeeusUT(k) + 0.5 + timeZone / 24);
    }

    function sunLongitude(jdn) {
        const T = (jdn - 2451545.0) / 36525;
        const T2 = T * T;
        const M = (357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2) * RAD;
        const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
        const DL =
            (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(M) +
            (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
            0.000290 * Math.sin(3 * M);
        let L = (L0 + DL) * RAD;
        L = L - PI * 2 * Math.floor(L / (PI * 2));
        return L;
    }

    function getSunLongitude(dayNumber, timeZone) {
        const yearApprox = 2000 + (dayNumber - 2451545) / 365.25;
        const dtSec = approxDeltaTSeconds(yearApprox);
        return Math.floor((sunLongitude(dayNumber - 0.5 - timeZone / 24 + dtSec / 86400) / PI) * 6);
    }

    function getLunarMonth11(yy, timeZone) {
        const off = jdFromDate(31, 12, yy) - 2451550;
        const k = Math.floor(off / 29.530588853);
        let nm = getNewMoonDay(k, timeZone);
        const sunLong = getSunLongitude(nm, timeZone);
        if (sunLong >= 9) {
            nm = getNewMoonDay(k - 1, timeZone);
        }
        return nm;
    }

    function getLeapMonthOffset(a11, timeZone) {
        const k = Math.floor((a11 - 2451550.09766) / 29.530588853 + 0.5);
        let last = 0;
        let i = 1;
        let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
        do {
            last = arc;
            i += 1;
            arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
        } while (arc !== last && i < 14);
        return i - 1;
    }

    function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap, timeZone) {
        let a11, b11;
        if (lunarMonth < 11) {
            a11 = getLunarMonth11(lunarYear - 1, timeZone);
            b11 = getLunarMonth11(lunarYear, timeZone);
        } else {
            a11 = getLunarMonth11(lunarYear, timeZone);
            b11 = getLunarMonth11(lunarYear + 1, timeZone);
        }
        let off = lunarMonth - 11;
        if (off < 0) off += 12;
        if (b11 - a11 > 365) {
            const leapOff = getLeapMonthOffset(a11, timeZone);
            let leapMonth = leapOff - 2;
            if (leapMonth < 0) leapMonth += 12;
            if (lunarLeap !== 0 && lunarMonth !== leapMonth) {
                return null;
            }
            if (lunarLeap !== 0 || off >= leapOff) {
                off += 1;
            }
        }
        const k = Math.floor(0.5 + (a11 - 2451550.09766) / 29.530588853);
        const monthStart = getNewMoonDay(k + off, timeZone);
        return jdToDate(monthStart + lunarDay - 1);
    }

    function getLunarHolidayGregorianDate(holidayId, year) {
        const y = Math.trunc(Number(year));
        if (!Number.isFinite(y) || y < 1900 || y > 2100) return null;
        if (holidayId === 'tet') {
            const res = convertLunar2Solar(1, 1, y, 0, TZ_VN);
            return res ? { year: res[2], month: res[1], day: res[0] } : null;
        }
        if (holidayId === 'midautumn') {
            const res = convertLunar2Solar(15, 8, y, 0, TZ_VN);
            return res ? { year: res[2], month: res[1], day: res[0] } : null;
        }
        return null;
    }

    function getHolidayGregorianDate(holidayId, year) {
        const meta = CATALOG_MAP[holidayId];
        if (!meta) return null;
        if (meta.calendarType === 'lunar') {
            return getLunarHolidayGregorianDate(holidayId, year);
        }
        return { year, month: meta.month, day: meta.day };
    }

    function formatIsoJdn(jd) {
        const [day, month, year] = jdToDate(jd);
        return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    function isValidCalendarYmd(year, month, day) {
        if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
        if (month < 1 || month > 12 || day < 1 || day > 31) return false;
        const probe = new Date(0);
        probe.setFullYear(year, month - 1, day);
        probe.setHours(0, 0, 0, 0);
        return probe.getFullYear() === year && probe.getMonth() === month - 1 && probe.getDate() === day;
    }

    function normalizeDateComponents(dateObj) {
        if (dateObj && typeof dateObj.getTime === 'function' && typeof dateObj.getFullYear === 'function' && !Number.isNaN(dateObj.getTime())) {
            return {
                year: dateObj.getFullYear(),
                month: dateObj.getMonth() + 1,
                day: dateObj.getDate()
            };
        }
        if (typeof dateObj === 'string') {
            const trimmed = dateObj.trim();
            const plainDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
            if (plainDate) {
                const year = Number(plainDate[1]);
                const month = Number(plainDate[2]);
                const day = Number(plainDate[3]);
                if (isValidCalendarYmd(year, month, day)) {
                    return { year, month, day };
                }
            } else {
                const isoPrefix = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s])/.exec(trimmed);
                const prefixValid = !isoPrefix || isValidCalendarYmd(Number(isoPrefix[1]), Number(isoPrefix[2]), Number(isoPrefix[3]));
                if (prefixValid) {
                    const parsed = new Date(trimmed);
                    if (!Number.isNaN(parsed.getTime())) {
                        return {
                            year: parsed.getFullYear(),
                            month: parsed.getMonth() + 1,
                            day: parsed.getDate()
                        };
                    }
                }
            }
        }
        const now = new Date();
        return {
            year: now.getFullYear(),
            month: now.getMonth() + 1,
            day: now.getDate()
        };
    }

    function resolveActiveHoliday(dateObj, overrideMode = 'auto') {
        if (overrideMode === 'none') return null;

        const { year, month, day } = normalizeDateComponents(dateObj);
        const targetJdn = jdFromDate(day, month, year);

        if (typeof overrideMode === 'string' && CATALOG_MAP[overrideMode]) {
            const meta = CATALOG_MAP[overrideMode];
            const ev = getHolidayGregorianDate(overrideMode, year);
            if (!ev) return null;
            const startJdn = jdFromDate(ev.day, ev.month, ev.year);
            return {
                id: meta.id,
                name: meta.defaultName,
                windowDay: 0,
                startDate: formatIsoJdn(startJdn),
                endDate: formatIsoJdn(startJdn + 6),
                isPreview: true
            };
        }

        for (let i = 0; i < OVERLAP_PRIORITY.length; i++) {
            const id = OVERLAP_PRIORITY[i];
            const meta = CATALOG_MAP[id];
            const yearsToCheck = [year, year - 1];
            for (let yi = 0; yi < yearsToCheck.length; yi++) {
                const ev = getHolidayGregorianDate(id, yearsToCheck[yi]);
                if (!ev) continue;
                const startJdn = jdFromDate(ev.day, ev.month, ev.year);
                const diffDays = targetJdn - startJdn;
                if (diffDays >= 0 && diffDays <= 6) {
                    return {
                        id: meta.id,
                        name: meta.defaultName,
                        windowDay: diffDays,
                        startDate: formatIsoJdn(startJdn),
                        endDate: formatIsoJdn(startJdn + 6),
                        isPreview: false
                    };
                }
            }
        }

        return null;
    }

    function getHolidayCatalog() {
        return HOLIDAY_CATALOG.map((item) => ({ ...item }));
    }

    window.DayNightHolidays = {
        HOLIDAY_IDS,
        OVERLAP_PRIORITY,
        getHolidayCatalog,
        getLunarHolidayGregorianDate,
        resolveActiveHoliday
    };
})();
