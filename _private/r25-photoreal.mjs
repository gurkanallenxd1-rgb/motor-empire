import { showR25Comparison } from './r25-comparison.mjs?v=0.24-stage4.4.7';

await showR25Comparison({
  previous:'./r25-reference-kit.webp?v=0.24-stage4.4.6',
  reference:'./r25-photoreal-kit.webp?v=0.24-stage4.4.7',
});
