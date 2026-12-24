import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        ink: '#171412',
        oud: '#741d12',
        saffron: '#c99b45',
        cream: '#fbf5ec',
        mist: '#f4efe6',
        bark: '#4e3427',
        sage: '#78866b',
        night: '#260b07',
        fg: 'var(--fg)',
        soft: 'var(--soft)',
        line: 'var(--line)',
        accent: 'var(--accent)',
        panel: 'var(--panel)'
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-digits)', 'var(--font-serif)', 'Georgia', 'serif']
      },
      boxShadow: {
        soft: '0 24px 70px rgba(23, 20, 18, 0.12)'
      }
    }
  },
  plugins: []
};

export default config;
