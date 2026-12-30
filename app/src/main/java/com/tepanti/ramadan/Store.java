package com.tepanti.ramadan;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** ফোনে জমা রাখা সেটিংস আর সময়সূচি */
final class Store {
    private Store() {
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("ramadan", Context.MODE_PRIVATE);
    }

    static boolean azan(Context c) {
        return prefs(c).getBoolean("azan", true);
    }

    static boolean iftar(Context c) {
        return prefs(c).getBoolean("iftar", true);
    }

    static int sahri(Context c) {
        return prefs(c).getInt("sahri", 45);
    }

    static Plan plan(Context c) {
        String s = prefs(c).getString("plan", null);
        if (s == null) return null;
        try {
            JSONObject o = new JSONObject(s);
            JSONArray a = o.getJSONArray("t");
            int[][] t = new int[a.length()][];
            for (int i = 0; i < t.length; i++) {
                JSONArray r = a.getJSONArray(i);
                if (r.length() != 7) return null;
                t[i] = new int[7];
                for (int k = 0; k < 7; k++) t[i][k] = r.getInt(k);
            }
            return new Plan(o.getString("jela"), o.getInt("start"), o.getInt("first"), o.getInt("total"), t);
        } catch (Exception e) {
            return null;
        }
    }
}
