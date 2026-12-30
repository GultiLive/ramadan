package com.tepanti.ramadan;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** পুরো অ্যাপের একটাই পর্দা। পাতাগুলো অ্যাপের ভেতরেই থাকে (assets/www), তাই নেট ছাড়াও চলে। */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // গুগলের রাখা ঠিকানা, নেটে যায় না
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int ASK_NOTIFY = 11, ASK_LOCATION = 12;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private Compass compass;
    private volatile boolean ready;
    private volatile String insets = "0,0";
    private boolean compassWanted;
    private double compassLat, compassLon;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setTheme(R.style.App);
        Alarms.channels(this);
        compass = new Compass(this, () -> getWindowManager().getDefaultDisplay().getRotation(),
                (deg, flat, poor) -> js(String.format(Locale.US, "window.RMJHeading&&RMJHeading(%.1f,%b,%b)", deg, flat, poor)));
        root = new FrameLayout(this);
        root.setBackgroundColor(Store.prefs(this).getInt("bg", 0xFF0E1538));
        root.setOnApplyWindowInsetsListener((v, in) -> {
            onInsets(in);
            return in;
        });
        setContentView(root);
        edgeToEdge(); // setContentView থিমের মান আবার বসায়, তাই এর পরে
        openWeb(getIntent());
        holdSplash();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void openWeb(Intent from) {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // লেখার মাপ অ্যাপের ভেতর থেকেই বদলানো যায়
        web.addJavascriptInterface(new Bridge(), "RMJNative");
        web.setWebViewClient(new Client());
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        String page = page(from), query = BuildConfig.DEBUG && from != null && from.getStringExtra("query") != null ? "?" + from.getStringExtra("query") : "";
        web.loadUrl(HOME + query + (page == null ? "" : "#" + page));
    }

    /** নোটিফিকেশন থেকে এলে কোন পাতা। শুধু সাধারণ নাম মানা হয়। */
    private static String page(Intent i) {
        String p = i == null ? null : i.getStringExtra("page");
        return p != null && p.matches("[a-z0-9-]{1,40}") ? p : null;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String p = page(i);
        if (p != null) js("location.hash='" + p + "'");
    }

    // ---------- পর্দার কিনারা ----------
    @SuppressWarnings("deprecation")
    private void edgeToEdge() {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        else w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @SuppressWarnings("deprecation")
    private void onInsets(WindowInsets in) {
        int top, bottom, keyboard;
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            top = b.top;
            bottom = b.bottom;
            keyboard = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else {
            top = in.getSystemWindowInsetTop();
            bottom = in.getStableInsetBottom();
            keyboard = in.getSystemWindowInsetBottom() > bottom ? in.getSystemWindowInsetBottom() : 0;
        }
        root.setPadding(0, 0, 0, keyboard);
        float d = getResources().getDisplayMetrics().density;
        insets = Math.round(top / d) + "," + (keyboard > 0 ? 0 : Math.round(bottom / d));
        js("window.RMJApp&&RMJApp.insets('" + insets + "')");
    }

    @SuppressWarnings("deprecation")
    private void bars(boolean darkTop, boolean darkBottom, int background) {
        root.setBackgroundColor(background);
        Store.prefs(this).edit().putInt("bg", background).apply();
        View d = getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = d.getWindowInsetsController();
            int top = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, bottom = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (c != null) c.setSystemBarsAppearance((darkTop ? top : 0) | (darkBottom ? bottom : 0), top | bottom);
        } else {
            int f = d.getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            d.setSystemUiVisibility(f | (darkTop ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0) | (darkBottom ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
        }
    }

    /** পাতা আঁকা শেষ না হওয়া পর্যন্ত শুরুর পর্দা থাকে, সর্বোচ্চ এক সেকেন্ড */
    private void holdSplash() {
        ui.postDelayed(() -> ready = true, 1000);
        root.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (ready) root.getViewTreeObserver().removeOnPreDrawListener(this);
                return ready;
            }
        });
    }

    // ---------- চলা ও থামা ----------
    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (compassWanted) compass.start(compassLat, compassLon);
        js("window.RMJApp&&RMJApp.refresh()");
        Alarms.schedule(this, System.currentTimeMillis());
    }

    @Override
    protected void onPause() {
        compass.stop();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        root.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    private void back() {
        web.evaluateJavascript("!!(window.RMJApp&&RMJApp.back())", r -> {
            if (!"true".equals(r)) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    private void js(String code) {
        ui.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    // ---------- পাতা ----------
    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath();
            if (p == null || p.equals("/")) p = "/index.html";
            if (!p.contains("..")) {
                try {
                    return new WebResourceResponse(mime(p), "utf-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), getAssets().open("www" + p));
                } catch (IOException ignored) {
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        private String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".woff2")) return "font/woff2";
            if (p.endsWith(".png")) return "image/png";
            return "application/octet-stream";
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) open(new Intent(Intent.ACTION_VIEW, u));
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeAllViews();
            v.destroy();
            openWeb(null);
            return true;
        }
    }

    private void open(Intent i) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException | SecurityException ignored) {
        }
    }

    // ---------- অনুমতি ----------
    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == ASK_LOCATION) {
            if (yes) locate();
            else js("RMJApp.located(null,1)");
        } else if (code == ASK_NOTIFY) {
            // দুবার "না" বললে ফোন আর জিজ্ঞেস করে না, তখন সেটিংস খুলতে হয়
            if (!yes && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) notificationSettings();
            js("RMJApp.refresh()");
        }
    }

    private void notificationSettings() {
        open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
    }

    @SuppressLint("MissingPermission")
    @SuppressWarnings("deprecation")
    private void locate() {
        LocationManager lm = getSystemService(LocationManager.class);
        List<String> on = lm.getProviders(true);
        String provider = Build.VERSION.SDK_INT >= 31 && on.contains(LocationManager.FUSED_PROVIDER) ? LocationManager.FUSED_PROVIDER
                : on.contains(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER : null;
        Location best = null;
        for (String p : on) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            } catch (SecurityException ignored) {
            }
        }
        if (best != null && System.currentTimeMillis() - best.getTime() < 3600000L || provider == null) {
            located(best);
            return;
        }
        final Location old = best;
        final boolean[] done = {false};
        ui.postDelayed(() -> {
            if (!done[0]) {
                done[0] = true;
                located(old);
            }
        }, 12000);
        if (Build.VERSION.SDK_INT >= 30) {
            lm.getCurrentLocation(provider, null, getMainExecutor(), l -> {
                if (!done[0]) {
                    done[0] = true;
                    located(l != null ? l : old);
                }
            });
        } else {
            lm.requestSingleUpdate(provider, new android.location.LocationListener() {
                @Override
                public void onLocationChanged(Location l) {
                    if (!done[0]) {
                        done[0] = true;
                        located(l);
                    }
                }

                @Override
                public void onStatusChanged(String p, int s, Bundle b) {
                }

                @Override
                public void onProviderEnabled(String p) {
                }

                @Override
                public void onProviderDisabled(String p) {
                }
            }, Looper.getMainLooper());
        }
    }

    private void located(Location l) {
        js(l == null ? "RMJApp.located(null,2)" : String.format(Locale.US, "RMJApp.located({lat:%.3f,lon:%.3f},0)", l.getLatitude(), l.getLongitude()));
    }

    // ---------- পাতার সঙ্গে কথা ----------
    private final class Bridge {
        @JavascriptInterface
        public boolean debug() {
            return BuildConfig.DEBUG;
        }

        @JavascriptInterface
        public String pkg() {
            return getPackageName();
        }

        @JavascriptInterface
        public String insets() {
            return insets;
        }

        @JavascriptInterface
        public void ready() {
            ui.post(() -> ready = true);
        }

        @JavascriptInterface
        public String state() {
            JSONObject o = new JSONObject();
            try {
                o.put("notify", getSystemService(NotificationManager.class).areNotificationsEnabled()
                        && (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED));
                o.put("exact", Alarms.canExact(MainActivity.this));
                o.put("azan", Store.azan(MainActivity.this));
                o.put("iftar", Store.iftar(MainActivity.this));
                o.put("sahri", Store.sahri(MainActivity.this));
                o.put("widget", getSystemService(AppWidgetManager.class).isRequestPinAppWidgetSupported());
                o.put("version", BuildConfig.VERSION_NAME);
            } catch (JSONException ignored) {
            }
            return o.toString();
        }

        /** ৪০০ দিনের সময়সূচি, পাতা থেকে আসে */
        @JavascriptInterface
        public void plan(String json) {
            if (json == null || json.length() > 200000) return;
            Store.prefs(MainActivity.this).edit().putString("plan", json).commit();
            Alarms.schedule(MainActivity.this, System.currentTimeMillis());
            TimesWidget.refresh(MainActivity.this);
        }

        @JavascriptInterface
        public void set(String key, int value) {
            android.content.SharedPreferences.Editor e = Store.prefs(MainActivity.this).edit();
            if ("azan".equals(key) || "iftar".equals(key)) e.putBoolean(key, value == 1);
            else if ("sahri".equals(key) && value >= 0 && value <= 120) e.putInt(key, value);
            else return;
            e.commit();
            Alarms.schedule(MainActivity.this, System.currentTimeMillis());
        }

        @JavascriptInterface
        public void askNotify() {
            ui.post(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_NOTIFY);
                else notificationSettings();
            });
        }

        @JavascriptInterface
        public void askExact() {
            if (Build.VERSION.SDK_INT >= 31) ui.post(() -> open(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface
        public void sound(String channel) {
            if (!Alarms.CH_AZAN.equals(channel) && !Alarms.CH_IFTAR.equals(channel) && !Alarms.CH_SAHRI.equals(channel)) return;
            ui.post(() -> open(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, channel)));
        }

        @JavascriptInterface
        public void appSettings() {
            ui.post(() -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface
        public void test() {
            Alarms.notify(MainActivity.this, Alarms.CH_AZAN, "নোটিফিকেশন ঠিকমতো আসছে", "সময় হলে এভাবেই জানানো হবে।", "aj", false);
        }

        @JavascriptInterface
        public void addWidget() {
            ui.post(() -> {
                AppWidgetManager m = getSystemService(AppWidgetManager.class);
                if (m.isRequestPinAppWidgetSupported()) m.requestPinAppWidget(new ComponentName(MainActivity.this, TimesWidget.class), null, null);
            });
        }

        @JavascriptInterface
        public void share(String text) {
            ui.post(() -> open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        @JavascriptInterface
        public boolean compass(boolean on, double lat, double lon) {
            boolean ok = compass.available();
            ui.post(() -> {
                compassWanted = on && ok;
                compassLat = lat;
                compassLon = lon;
                if (compassWanted) compass.start(lat, lon);
                else compass.stop();
            });
            return ok;
        }

        @JavascriptInterface
        public void locate() {
            ui.post(() -> {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) MainActivity.this.locate();
                else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, ASK_LOCATION);
            });
        }

        @JavascriptInterface
        public void bars(boolean darkTop, boolean darkBottom, int rgb) {
            ui.post(() -> MainActivity.this.bars(darkTop, darkBottom, 0xFF000000 | rgb));
        }
    }
}
