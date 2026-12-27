plugins {
    id("com.android.application")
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
        versionName = "0.1"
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
            signingConfig = signingConfigs.findByName("release")
        }
    }
}
