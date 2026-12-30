# পাতা থেকে যে ফাংশনগুলো ডাকা হয় সেগুলোর নাম বদলানো যাবে না
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
