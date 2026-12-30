package com.tepanti.ramadan;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.time.LocalDate;
import java.time.Instant;

public class PlanTest {
    private static final int FIRST = (int) LocalDate.of(2027, 2, 9).toEpochDay();

    private static Plan plan() {
        int[][] t = new int[400][];
        for (int i = 0; i < t.length; i++) t[i] = new int[]{318, 321, 392, 734, 981, 1072, 1149};
        return new Plan("ঢাকা", FIRST - 40, FIRST, 30, t);
    }

    private static long utc(String s) {
        return Instant.parse(s).toEpochMilli();
    }

    @Test
    public void bangladeshTimeWhateverThePhoneZone() {
        assertEquals(utc("2027-02-08T23:18:00Z"), Plan.at(FIRST, 318));
        assertEquals(FIRST, Plan.dayOf(utc("2027-02-08T18:00:00Z")));
        assertEquals(FIRST - 1, Plan.dayOf(utc("2027-02-08T17:59:00Z")));
        assertEquals(318, Plan.minuteOf(utc("2027-02-08T23:18:30Z")));
    }

    @Test
    public void wholeFastingDayInOrder() {
        Plan p = plan();
        String[] want = {"sahri", "sahri_end", "fajr", "zuhr", "asr", "iftar", "isha", "sahri"};
        long t = Plan.at(FIRST, 0);
        for (String w : want) {
            Plan.Event e = p.next(t, true, true, 45);
            assertEquals(w, e.kind);
            assertTrue(e.at > t);
            t = e.at;
        }
    }

    @Test
    public void switchesAreRespected() {
        Plan p = plan();
        assertEquals("maghrib", p.next(Plan.at(FIRST, 1000), true, false, 0).kind);
        assertEquals("iftar", p.next(Plan.at(FIRST, 1), false, true, 0).kind);
        assertNull(p.next(Plan.at(FIRST, 1), false, false, 0));
        // রমজান ৪০ দিন দূরে, আজান বন্ধ: সরাসরি প্রথম সাহরি
        Plan.Event e = p.next(Plan.at(FIRST - 39, 0), false, true, 45);
        assertEquals("sahri", e.kind);
        assertEquals(FIRST, e.day);
        assertNull(p.next(Plan.at(FIRST + 30, 0), false, true, 45));
        assertEquals("fajr", p.next(Plan.at(FIRST + 30, 0), true, true, 45).kind);
    }

    @Test
    public void words() {
        Plan p = plan();
        assertEquals("সাহরি শেষ হতে ৪৫ মিনিট বাকি", p.message(p.next(Plan.at(FIRST, 0), true, true, 45))[0]);
        Plan.Event qadr = new Plan.Event(Plan.at(FIRST + 25, 1149), "isha", FIRST + 25, 1149);
        assertEquals("আজ ২৭তম রাত, লাইলাতুল কদর তালাশ করুন", p.message(qadr)[1]);
        assertEquals("এরপর তারাবি ও বিতর", p.message(new Plan.Event(0, "isha", FIRST - 1, 1149))[1]);
        assertEquals("ঢাকা জেলা", p.message(new Plan.Event(0, "isha", FIRST + 29, 1149))[1]);
        assertTrue(p.message(new Plan.Event(0, "zuhr", (int) LocalDate.of(2027, 2, 12).toEpochDay(), 734))[0].startsWith("জুমার"));
        assertEquals("১২:০৫", Plan.clock(5));
        assertEquals("৬:০১", Plan.clock(1081));
    }

    @Test
    public void widget() {
        Plan p = plan();
        String[] w = p.widget(Plan.at(FIRST, 1100));
        assertEquals("ঢাকা, আগামীকাল ২য় রোজা", w[0]);
        assertEquals("পরের ওয়াক্ত এশা ৭:০৯", w[5]);
        assertEquals("ঢাকা, রমজান আসতে ১০ দিন", p.widget(Plan.at(FIRST - 10, 600))[0]);
        assertEquals("সাহরির শেষ", p.widget(Plan.at(FIRST - 1, 1200))[1]);
        assertNull(p.widget(Plan.at(FIRST + 500, 0)));
    }
}
