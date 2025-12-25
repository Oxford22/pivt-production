import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['SF Pro Display', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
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
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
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
        newton: {
          primary: "hsl(var(--newton-primary))",
          accent: "hsl(var(--newton-accent))",
          success: "hsl(var(--newton-success))",
          dark: "hsl(var(--newton-dark))",
          glass: "hsl(var(--newton-glass))",
        },
        glass: {
          bg: "hsl(var(--glass-bg))",
          border: "hsl(var(--glass-border))",
        },
        // Ive accent colors
        "safety-orange": "hsl(var(--safety-orange))",
        "electric-blue": "hsl(var(--electric-blue))",
        "verified-green": "hsl(var(--verified-green))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        squircle: "var(--radius-squircle)",
        "squircle-lg": "var(--radius-squircle-lg)",
        "squircle-xl": "var(--radius-squircle-xl)",
      },
      boxShadow: {
        lifted: "var(--shadow-lifted)",
        floating: "var(--shadow-floating)",
        hover: "var(--shadow-hover)",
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
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "breathing": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.05)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        // Ive-specific animations
        "slide-fill": {
          "0%": { width: "0%" },
          "100%": { width: "100%" },
        },
        "scan-line": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "ripple-confirm": {
          "0%": { transform: "scale(0)", opacity: "0.8" },
          "100%": { transform: "scale(4)", opacity: "0" },
        },
        "capsule-glow": {
          "0%, 100%": { boxShadow: "0 0 20px hsl(210 100% 50% / 0.3)" },
          "50%": { boxShadow: "0 0 40px hsl(210 100% 50% / 0.6)" },
        },
        "knob-snap": {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(0.95)" },
          "100%": { transform: "scale(1)" },
        },
        "success-pulse": {
          "0%": { boxShadow: "0 0 0 0 hsl(142 76% 36% / 0.4)" },
          "70%": { boxShadow: "0 0 0 20px hsl(142 76% 36% / 0)" },
          "100%": { boxShadow: "0 0 0 0 hsl(142 76% 36% / 0)" },
        },
        "lift-up": {
          "0%": { transform: "translateY(0)", boxShadow: "var(--shadow-lifted)" },
          "100%": { transform: "translateY(-4px)", boxShadow: "var(--shadow-floating)" },
        },
        // Legacy particle animations
        "particle-float": {
          "0%, 100%": { transform: "translateY(0) translateX(0)", opacity: "0.3" },
          "25%": { transform: "translateY(-20px) translateX(10px)", opacity: "0.6" },
          "50%": { transform: "translateY(-10px) translateX(-5px)", opacity: "0.4" },
          "75%": { transform: "translateY(-30px) translateX(5px)", opacity: "0.5" },
        },
        "connection-flow": {
          "0%": { strokeDashoffset: "24" },
          "100%": { strokeDashoffset: "0" },
        },
        "connection-pulse": {
          "0%, 100%": { opacity: "0.6", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.5)" },
        },
        "particle-drift": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(30px, -20px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 10px) scale(0.9)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "breathing": "breathing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "scale-in": "scale-in 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        "slide-in-right": "slide-in-right 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        // Ive-specific animations
        "slide-fill": "slide-fill 0.5s ease-out",
        "scan-line": "scan-line 2s ease-in-out infinite",
        "ripple-confirm": "ripple-confirm 1s ease-out forwards",
        "capsule-glow": "capsule-glow 2s ease-in-out infinite",
        "knob-snap": "knob-snap 0.2s ease-out",
        "success-pulse": "success-pulse 1s ease-out",
        "lift-up": "lift-up 0.3s ease-out forwards",
        // Legacy animations
        "particle-float": "particle-float 20s ease-in-out infinite",
        "particle-drift": "particle-drift 30s ease-in-out infinite",
        "connection-flow": "connection-flow 1s linear infinite",
        "connection-pulse": "connection-pulse 2s ease-in-out infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    function({ addUtilities }: any) {
      addUtilities({
        '.hover-scale': {
          '@apply transition-transform duration-200 hover:scale-105': {},
        },
        '.hover-lift': {
          '@apply transition-all duration-300 hover:-translate-y-1 hover:shadow-floating': {},
        },
      });
    },
  ],
} satisfies Config;
