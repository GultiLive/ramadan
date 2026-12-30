plugins {
    id("com.android.application")
}

// GitHub-এ প্রতিবার বিল্ডে সংস্করণ নিজে বাড়ে (Play Store-এ নতুন আপলোডের জন্য দরকার)
val run = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
val keyFile: String? = System.getenv("KEYSTORE_PATH")

android {
    namespace = "com.tepanti.ramadan"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.tepanti.ramadan"
        minSdk = 26
        targetSdk = 36
        versionCode = 100 + run
        versionName = "1.0.$run"
    }

    signingConfigs {
        if (keyFile != null && file(keyFile).exists()) {
            create("upload") {
                storeFile = file(keyFile)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = "upload"
                keyPassword = System.getenv("KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".test"   // পরীক্ষার অ্যাপ আর আসল অ্যাপ একসঙ্গে রাখা যায়
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("upload") ?: signingConfigs.getByName("debug")
        }
    }

    buildFeatures { buildConfig = true }
    androidResources { noCompress += "woff2" }
    lint { abortOnError = false; checkReleaseBuilds = false }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    testOptions { unitTests.isReturnDefaultValues = true }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
