const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: "./global.css",
  // NativeWind defaults to 14, which renders every rem-based size (text, spacing) at 87.5%.
  inlineRem: 16,
});
