package com.tepanti.ramadan;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.Surface;

/** ফোনের উপরের দিক আসল উত্তর থেকে কত ডিগ্রি ঘুরে আছে */
final class Compass implements SensorEventListener {
    interface Listener {
        void heading(double degrees, boolean flat, boolean poor);
    }

    interface Rotation {
        int get();
    }

    private final SensorManager sm;
    private final Rotation rotation;
    private final Listener out;
    private final float[] r = new float[9], q = new float[4];
    private float declination;
    private boolean on;
    private int accuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private long last;

    Compass(Context c, Rotation rotation, Listener out) {
        sm = c.getSystemService(SensorManager.class);
        this.rotation = rotation;
        this.out = out;
    }

    private Sensor sensor() {
        Sensor s = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        // জাইরোস্কোপ থাকলেও চুম্বক সেন্সর না থাকলে উত্তর জানা যায় না
        if (sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) == null) return null;
        return s != null ? s : sm.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
    }

    boolean available() {
        return sensor() != null;
    }

    void start(double lat, double lon) {
        stop();
        Sensor s = sensor();
        if (s == null) return;
        declination = new GeomagneticField((float) lat, (float) lon, 0, System.currentTimeMillis()).getDeclination();
        on = sm.registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
    }

    void stop() {
        if (on) sm.unregisterListener(this);
        on = false;
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        long now = System.currentTimeMillis();
        if (now - last < 40) return;
        last = now;
        System.arraycopy(e.values, 0, q, 0, Math.min(4, e.values.length)); // কিছু ফোনে বাড়তি মান থাকলে ক্র্যাশ করে
        SensorManager.getRotationMatrixFromVector(r, q);
        double east, north;
        switch (rotation.get()) {
            case Surface.ROTATION_90:
                east = r[0]; north = r[3];
                break;
            case Surface.ROTATION_180:
                east = -r[1]; north = -r[4];
                break;
            case Surface.ROTATION_270:
                east = -r[0]; north = -r[3];
                break;
            default:
                east = r[1]; north = r[4];
        }
        double h = Math.toDegrees(Math.atan2(east, north)) + declination;
        boolean wide = e.values.length > 4 && e.values[4] > 0.6f;
        boolean poor = wide || accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE || accuracy == SensorManager.SENSOR_STATUS_ACCURACY_LOW;
        out.heading((h % 360 + 360) % 360, Math.abs(r[8]) > 0.55, poor);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) {
        accuracy = a;
    }
}
