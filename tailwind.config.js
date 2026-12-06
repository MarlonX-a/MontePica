/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: { mp: require("./src/shared/theme/palette.json") },
      // Matches the iOS default text styles (footnote, subheadline, body, title 3/2/1, large title).
      fontSize: {
        xs: ["13px", "18px"],
        sm: ["15px", "20px"],
        base: ["17px", "22px"],
        lg: ["20px", "25px"],
        xl: ["22px", "28px"],
        "2xl": ["28px", "34px"],
        "3xl": ["34px", "41px"],
      },
    },
  },
  plugins: [],
};
