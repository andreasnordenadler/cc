import { withBaseMod } from "expo/config-plugins";

export default function withCompatibleNavigationBar(config) {
  return withBaseMod(config, {
    platform: "android",
    mod: "styles",
    isIntrospective: true,
    // Let expo-navigation-bar populate AppTheme before inspecting its output.
    async action({ modRequest: { nextMod, ...modRequest }, ...input }) {
      const result = await nextMod({ ...input, modRequest });
      if (result.extra?.["expo-navigation-bar"]?.style !== "light") return result;

      // PhoneWindow defaults to false (light icons), as does our AppCompat theme.
      // The explicit attribute requires API 27 and cannot go in unqualified API 24 styles.
      for (const style of result.modResults.resources.style ?? []) {
        if (style.$.name !== "AppTheme" || style.$.parent !== "Theme.AppCompat.DayNight.NoActionBar") continue;
        style.item = style.item?.filter((item) => !(item.$.name === "android:windowLightNavigationBar" && item._ === "false"));
      }
      return result;
    },
  });
}
