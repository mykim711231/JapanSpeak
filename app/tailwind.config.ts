export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: '#4f46e5', 50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 700: '#4338ca' }, paper: '#f8fafc' },
      fontFamily: {
        sans: ['var(--font-sans)'],
        hanzi: ['var(--font-hanzi)'],
        pinyin: ['var(--font-pinyin)'],
      },
    },
  },
  plugins: [],
};
