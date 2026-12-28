import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.leosiqra.app",
  appName: "Leosiqra",
  webDir: "aplikasi-native",
  server: {
    url: "https://www.leosiqra.com/app",
    cleartext: false,
    errorPath: "galat.html",
  },
  android: {
    minWebViewVersion: 111,
    appendUserAgent: process.env.LEOSIQRA_STORE === "play" ? "LeosiqraApp/android LeosiqraStore/play" : "LeosiqraApp/android",
  },
  ios: {
    appendUserAgent: "LeosiqraApp/ios LeosiqraStore/appstore",
    allowsLinkPreview: false,
    limitsNavigationsToAppBoundDomains: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
