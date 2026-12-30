package com.tepanti.ramadan;

import java.util.ArrayList;
import java.util.List;

/**
 * কোন দিনে কোন সময়ে কী জানাতে হবে তার হিসাব। অ্যান্ড্রয়েডের কিছু এখানে নেই, তাই আলাদা করে টেস্ট করা যায়।
 * days[i] = {সাহরি, ফজর, সূর্যোদয়, জোহর, আসর, মাগরিব, এশা}, বাংলাদেশ সময়ে মধ্যরাত থেকে মিনিট।
 */
final class Plan {
    static final int SAHRI = 0, FAJR = 1, SUNRISE = 2, ZUHR = 3, ASR = 4, MAGHRIB = 5, ISHA = 6;
    static final String[] WAQT = {"সাহরি", "ফজর", "সূর্যোদয়", "জোহর", "আসর", "মাগরিব", "এশা"};

    final String jela;
    final int start, first, total;
    final int[][] days;

    Plan(String jela, int start, int first, int total, int[][] days) {
        this.jela = jela;
        this.start = start;
        this.first = first;
        this.total = total;
        this.days = days;
    }

    static final class Event {
        final long at;
        final String kind;
        final int day, minute;

        Event(long at, String kind, int day, int minute) {
            this.at = at;
            this.kind = kind;
            this.day = day;
            this.minute = minute;
        }
    }

    /** ১৯৭০ থেকে দিনের সংখ্যা আর মিনিট থেকে আসল মুহূর্ত। বাংলাদেশ সময় UTC+৬, ফোনের টাইমজোন যা-ই হোক। */
    static long at(int day, int minute) {
        return ((long) day * 1440 + minute - 360) * 60000L;
    }

    static int dayOf(long now) {
        return (int) Math.floorDiv(now + 360L * 60000, 86400000L);
    }

    static int minuteOf(long now) {
        return (int) (Math.floorMod(now + 360L * 60000, 86400000L) / 60000);
    }

    int[] times(int day) {
        int i = day - start;
        return i >= 0 && i < days.length ? days[i] : null;
    }

    boolean fasting(int day) {
        return day >= first && day < first + total;
    }

    /** এই দিনের এশার পরের রাতটি কত তারিখের রাত (তারাবি না থাকলে ০) */
    int nightOf(int day) {
        int r = day - first + 2;
        return r >= 1 && r <= total ? r : 0;
    }

    List<Event> events(int day, boolean azan, boolean iftar, int sahriBefore) {
        List<Event> out = new ArrayList<>();
        int[] t = times(day);
        if (t == null) return out;
        boolean fast = fasting(day);
        if (fast && sahriBefore > 0) {
            out.add(new Event(at(day, t[SAHRI] - sahriBefore), "sahri", day, t[SAHRI]));
            out.add(new Event(at(day, t[SAHRI]), "sahri_end", day, t[SAHRI]));
        }
        if (azan) out.add(new Event(at(day, t[FAJR]), "fajr", day, t[FAJR]));
        if (azan) out.add(new Event(at(day, t[ZUHR]), "zuhr", day, t[ZUHR]));
        if (azan) out.add(new Event(at(day, t[ASR]), "asr", day, t[ASR]));
        if (fast && iftar) out.add(new Event(at(day, t[MAGHRIB]), "iftar", day, t[MAGHRIB]));
        else if (azan) out.add(new Event(at(day, t[MAGHRIB]), "maghrib", day, t[MAGHRIB]));
        if (azan) out.add(new Event(at(day, t[ISHA]), "isha", day, t[ISHA]));
        return out;
    }

    /** after মুহূর্তের পরের প্রথম ঘটনা */
    Event next(long after, boolean azan, boolean iftar, int sahriBefore) {
        int d = dayOf(after);
        // রমজান এখনো দূরে থাকলে আর আজান বন্ধ থাকলে সরাসরি রমজানে যাই
        for (int day = d; day <= d + 3; day++) {
            for (Event e : events(day, azan, iftar, sahriBefore)) if (e.at > after) return e;
        }
        if (first > d) {
            for (Event e : events(first, azan, iftar, sahriBefore)) if (e.at > after) return e;
        }
        return null;
    }

    // ---------- বাংলা লেখা ----------
    private static final String[] MONTH = {"জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"};
    private static final String[] ORD = {"", "ম", "য়", "য়", "র্থ", "ম", "ষ্ঠ", "ম", "ম", "ম", "ম"};

    static String bn(Object v) {
        StringBuilder b = new StringBuilder();
        for (char c : String.valueOf(v).toCharArray()) b.append(c >= '0' && c <= '9' ? (char) ('০' + (c - '0')) : c);
        return b.toString();
    }

    static String clock(int m) {
        m = Math.floorMod(m, 1440);
        int h = m / 60 % 12;
        return bn((h == 0 ? 12 : h) + ":" + (m % 60 < 10 ? "0" : "") + m % 60);
    }

    static String ordinal(int n) {
        return bn(n) + (n < ORD.length ? ORD[n] : "তম");
    }

    static String date(int day) {
        java.time.LocalDate d = java.time.LocalDate.ofEpochDay(day);
        return bn(d.getDayOfMonth()) + " " + MONTH[d.getMonthValue() - 1];
    }

    static boolean friday(int day) {
        return Math.floorMod(day, 7) == 1; // ১ জানুয়ারি ১৯৭০ ছিল বৃহস্পতিবার
    }

    /** নোটিফিকেশনের শিরোনাম, লেখা আর চাপ দিলে কোন পাতা খুলবে */
    String[] message(Event e) {
        int[] t = times(e.day);
        String at = clock(e.minute);
        switch (e.kind) {
            case "sahri": {
                int left = (int) ((at(e.day, e.minute) - e.at) / 60000);
                return new String[]{"সাহরি শেষ হতে " + bn(left) + " মিনিট বাকি", "শেষ সময় " + at + ", " + jela + " জেলা", "aj"};
            }
            case "sahri_end":
                return new String[]{"সাহরির সময় শেষ, " + at, "মনে রোজার নিয়ত করুন। ফজরের আজান " + clock(t[FAJR]), "dua-niyot"};
            case "fajr":
                return new String[]{"ফজরের আজান, " + at, jela + " জেলা। সূর্যোদয় " + clock(t[SUNRISE]), "aj"};
            case "zuhr":
                return new String[]{(friday(e.day) ? "জুমার আজান, " : "জোহরের আজান, ") + at, jela + " জেলা", "aj"};
            case "asr":
                return new String[]{"আসরের আজান, " + at, jela + " জেলা" + (fasting(e.day) ? "। ইফতার " + clock(t[MAGHRIB]) : ""), "aj"};
            case "iftar":
                return new String[]{"ইফতারের সময় হয়েছে, " + at, "আল্লাহুম্মা লাকা সুমতু ওয়া আলা রিযকিকা আফতারতু", "dua-iftar"};
            case "maghrib":
                return new String[]{"মাগরিবের আজান, " + at, jela + " জেলা", "aj"};
            default: {
                int r = nightOf(e.day);
                String x = r > 20 && r % 2 == 1 ? "আজ " + ordinal(r) + " রাত, লাইলাতুল কদর তালাশ করুন" : r > 0 ? "এরপর তারাবি ও বিতর" : jela + " জেলা";
                return new String[]{"এশার আজান, " + at, x, r > 20 && r % 2 == 1 ? "g-kodor" : r > 0 ? "dua-tarabi" : "aj"};
            }
        }
    }

    /** উইজেটের লেখা: {মাথা, বাম নাম, বাম সময়, ডান নাম, ডান সময়, নিচের লাইন} */
    String[] widget(long now) {
        int day = dayOf(now), m = minuteOf(now);
        int[] t = times(day), n = times(day + 1);
        if (t == null || n == null) return null;
        int show = m >= t[MAGHRIB] ? day + 1 : day;
        String next = "ফজর " + clock(n[FAJR]);
        for (int k : new int[]{FAJR, ZUHR, ASR, MAGHRIB, ISHA}) {
            if (m < t[k]) {
                next = (k == ZUHR && friday(day) ? "জুমা" : WAQT[k]) + " " + clock(t[k]);
                break;
            }
        }
        next = "পরের ওয়াক্ত " + next;
        if (fasting(show)) {
            int[] s = show == day ? t : n;
            return new String[]{jela + ", " + (show == day ? "" : "আগামীকাল ") + ordinal(show - first + 1) + " রোজা", "সাহরির শেষ", clock(s[SAHRI]), "ইফতার", clock(s[MAGHRIB]), next};
        }
        String head = day < first ? "রমজান আসতে " + bn(first - day) + " দিন" : date(day);
        return new String[]{jela + ", " + head, "ফজর", clock(t[FAJR]), "মাগরিব", clock(t[MAGHRIB]), next};
    }
}
