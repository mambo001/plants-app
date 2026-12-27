plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

val keystore: String? = System.getenv("WATCH_KEYSTORE_FILE")

android {
    namespace = "io.github.mambo001.plants"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "io.github.mambo001.plants"
        minSdk = 30
        targetSdk = 37
        versionCode = System.getenv("GITHUB_RUN_NUMBER")?.toInt() ?: 1
        versionName = "1.1"
    }

    // Updates only install when every version is signed with the same key.
    signingConfigs {
        if (keystore != null) {
            create("release") {
                storeFile = file(keystore)
                storeType = "PKCS12"
                storePassword = System.getenv("WATCH_KEYSTORE_PASSWORD")
                keyAlias = "plants-watch"
                keyPassword = System.getenv("WATCH_KEYSTORE_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("release")
        }
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.activity:activity-compose:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.11.1")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.11.1")
    implementation("androidx.wear.compose:compose-material3:1.7.2")
    implementation("androidx.wear.compose:compose-foundation:1.7.2")
    implementation("androidx.wear.compose:compose-navigation:1.7.2")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20261213") // on the watch it is part of Android
}
