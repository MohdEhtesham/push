import { AppRegistry } from "react-native";
import { getMessaging, setBackgroundMessageHandler } from "@react-native-firebase/messaging";
import App from "./App";
import { name as appName } from "./app.json";

// Background message handler (modular Firebase API; the older namespaced call is deprecated)
setBackgroundMessageHandler(getMessaging(), async (remoteMessage) => {
  console.log("Message handled in the background!", remoteMessage);
});

AppRegistry.registerComponent(appName, () => App);

// While the app streams its own window (a live recitation, a live of its screens), this task
// keeps JS timers running with the app out of sight, so the live goes on moving behind a call or
// another app (LiveStreamModule starts it and ends it). It has nothing to do itself.
AppRegistry.registerHeadlessTask("LiveKeepMoving", () => () => new Promise(() => {}));
