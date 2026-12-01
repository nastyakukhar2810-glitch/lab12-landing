// Одноразово збирає src/icons.json з потрібних іконок Font Awesome 6 (пакет react-icons/fa6).
// Запуск (потрібні react, react-dom, react-icons): node scripts/build-sprite.cjs
// Далі іконки вставляє у сторінки scripts/inline-icons.mjs (без залежностей).
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const fa = require('react-icons/fa6');
const fs = require('fs');

const ICONS = {
  'arrow-left': 'FaArrowLeft', 'arrow-right': 'FaArrowRight', bars: 'FaBars', bolt: 'FaBolt',
  calculator: 'FaCalculator', 'chart-simple': 'FaChartSimple', check: 'FaCheck',
  'circle-check': 'FaCircleCheck', 'circle-play': 'FaCirclePlay', clock: 'FaRegClock', clone: 'FaClone',
  'earth-europe': 'FaEarthEurope', envelope: 'FaEnvelope', fire: 'FaFire', hashtag: 'FaHashtag',
  images: 'FaImages', instagram: 'FaInstagram', 'layer-group': 'FaLayerGroup', lock: 'FaLock',
  'paper-plane': 'FaPaperPlane', robot: 'FaRobot', rotate: 'FaRotate', 'rotate-left': 'FaRotateLeft',
  star: 'FaStar', tiktok: 'FaTiktok', xmark: 'FaXmark', copy: 'FaRegCopy', download: 'FaDownload',
  trash: 'FaTrashCan', qrcode: 'FaQrcode', link: 'FaLink',
};

const out = {};
for (const [id, comp] of Object.entries(ICONS)) {
  if (!fa[comp]) throw new Error('Немає іконки ' + comp);
  const svg = renderToStaticMarkup(React.createElement(fa[comp]));
  out[id] = {
    viewBox: /viewBox="([^"]+)"/.exec(svg)[1],
    inner: svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''),
  };
}
fs.mkdirSync('src', { recursive: true });
fs.writeFileSync('src/icons.json', JSON.stringify(out, null, 1) + '\n');
console.log('Іконок:', Object.keys(out).length);
