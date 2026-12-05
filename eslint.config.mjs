import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "src/generated/**", "next-env.d.ts", "public/pdfjs/**"] },
  ...coreWebVitals,
  ...typescript,
];

export default config;
