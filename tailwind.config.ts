import type { Config } from "tailwindcss";

/*
  Colour logic, after the method in Sanzo Wada's "A Dictionary of Color Combinations":
  few colours, each with one job. Names are traditional Japanese colour names,
  hex values are adapted for screen contrast, not copied from any table.

  Ground   washi  (paper)      page
  Surface  gofun  (shell white) panels you read from
  Ink      sumi   (ink)         text, buttons, dark sections
  Seal     shu    (vermilion)   the single brand accent: the seal, primary action
  Data     ai (indigo) governed / information
           matsuba (pine)       healthy / completed
           kincha (gold-brown)  warning / held for approval
  Quiet    nezumi (mouse grey)  secondary text and hairlines
*/
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        washi: "#EFE7D6",
        gofun: "#FAF6EC",
        sumi: "#1C1A17",
        "sumi-soft": "#4B453E",
        nezumi: "#8A847B",
        shu: "#D2411B",
        ai: "#1D5476",
        matsuba: "#3D6538",
        kincha: "#9C6420",
      },
      fontFamily: {
        display: ['"Dela Gothic One"', '"Zen Kaku Gothic New"', "sans-serif"],
        body: ['"Zen Kaku Gothic New"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
