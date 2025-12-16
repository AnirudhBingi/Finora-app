import "react-native-get-random-values";
import { LogBox } from "react-native";
import { registerRootComponent } from "expo";
import App from "./App";

LogBox.ignoreLogs([
  "Expo AV has been deprecated",
  "Disconnected from Metro",
  "Require cycle:",
  "expo-notifications:",
  "Android Push notifications",
  "[expo-av]"
]);

registerRootComponent(App);
