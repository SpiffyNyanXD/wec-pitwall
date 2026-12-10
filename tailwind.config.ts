import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      screens: {
        'xs': '320px',
        '3xl': '1920px',
        '4xl': '2560px',
      },
      fontFamily: {
        racing: ['Orbitron', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          text: "hsl(var(--primary-text))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        wec: {
          blue: "hsl(var(--wec-blue))",
          red: "hsl(var(--wec-red))",
          "red-foreground": "hsl(var(--wec-red-foreground))",
          gold: "hsl(var(--wec-gold))",
          "gold-foreground": "hsl(var(--wec-gold-foreground))",
          silver: "hsl(var(--wec-silver))",
          bronze: "hsl(var(--wec-bronze))",
        },
        badge: {
          "hypercar-bg": "hsl(var(--badge-hypercar-bg))",
          "hypercar-fg": "hsl(var(--badge-hypercar-fg))",
          "hypercar-border": "hsl(var(--badge-hypercar-border))",
          "lmp2-bg": "hsl(var(--badge-lmp2-bg))",
          "lmp2-fg": "hsl(var(--badge-lmp2-fg))",
          "lmp2-border": "hsl(var(--badge-lmp2-border))",
          "lmgt3-bg": "hsl(var(--badge-lmgt3-bg))",
          "lmgt3-fg": "hsl(var(--badge-lmgt3-fg))",
          "lmgt3-border": "hsl(var(--badge-lmgt3-border))",
          "status-active-bg": "hsl(var(--badge-status-active-bg))",
          "status-active-fg": "hsl(var(--badge-status-active-fg))",
          "status-active-border": "hsl(var(--badge-status-active-border))",
          "status-completed-bg": "hsl(var(--badge-status-completed-bg))",
          "status-completed-fg": "hsl(var(--badge-status-completed-fg))",
          "status-completed-border": "hsl(var(--badge-status-completed-border))",
          "tinted-primary-bg": "hsl(var(--badge-tinted-primary-bg))",
          "tinted-primary-fg": "hsl(var(--badge-tinted-primary-fg))",
          "tinted-primary-border": "hsl(var(--badge-tinted-primary-border))",
        },
        glass: {
          DEFAULT: "hsl(var(--glass))",
          border: "hsl(var(--glass-border))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px hsl(var(--wec-blue) / 0.4)" },
          "50%": { boxShadow: "0 0 40px hsl(var(--wec-blue) / 0.6)" },
        },
        "count-down": {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out forwards",
        "slide-in-right": "slide-in-right 0.5s ease-out forwards",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "count-down": "count-down 1s ease-in-out infinite",
      },
    },
  },
  plugins: [import("tailwindcss-animate").then(m => m.default || m)],
} satisfies Config;
