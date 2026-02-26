# Tech Stack

## Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3.1 | UI framework (SPA) |
| **TypeScript** | 5.8.3 | Type-safe JavaScript |
| **Vite** | 5.4.19 | Build tool & dev server (with SWC plugin for fast HMR) |
| **React Router DOM** | 6.30.1 | Client-side routing |
| **Tailwind CSS** | 3.4.17 | Utility-first CSS framework |
| **shadcn/ui** | (default style) | ~40 Radix UI-based components with Tailwind styling |
| **Radix UI** | Various (`^1.x` / `^2.x`) | Headless accessible UI primitives (accordion, dialog, dropdown, tabs, tooltip, etc.) |
| **Lucide React** | 0.462.0 | Icon library |
| **React Hook Form** | 7.61.1 | Form state management |
| **Zod** | 3.25.76 | Schema validation (form validation via `@hookform/resolvers`) |
| **@tanstack/react-query** | 5.83.0 | Async state management (initialized but contexts used directly) |
| **date-fns** | 3.6.0 | Date utility library |
| **Recharts** | 2.15.4 | Charting library (available, not actively used) |
| **Sonner** | 1.7.4 | Toast notification library |
| **Vaul** | 0.9.9 | Drawer component |
| **cmdk** | 1.1.1 | Command palette component |
| **Embla Carousel React** | 8.6.0 | Carousel component |
| **input-otp** | 1.4.2 | OTP input component |
| **react-day-picker** | 8.10.1 | Date picker component |
| **react-resizable-panels** | 2.1.9 | Resizable panel layout |
| **next-themes** | 0.3.0 | Dark mode theme provider |
| **class-variance-authority** | 0.7.1 | Component variant management |
| **clsx** | 2.1.1 | Conditional className utility |
| **tailwind-merge** | 2.6.0 | Intelligent Tailwind class merging |
| **tailwindcss-animate** | 1.0.7 | Animation utilities for Tailwind |

## Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Express** | 5.2.1 | HTTP server for AI API endpoint |
| **OpenAI SDK** | 6.25.0 (server) / 4.73.0 (Lambda) | OpenAI API client for AI summaries |
| **cors** | 2.8.6 | CORS middleware |
| **dotenv** | 17.3.1 | Environment variable loading |
| **Node.js** | (runtime) | Server runtime (ESM modules) |

## Database & Auth (BaaS)

| Technology | Version | Purpose |
|------------|---------|---------|
| **Supabase** | JS Client 2.97.0 | Backend-as-a-Service |
| **PostgreSQL** | (Supabase managed) | Primary database |
| **Supabase Auth** | (built-in) | Google OAuth authentication |
| **Row Level Security** | (PostgreSQL RLS) | Database-level authorization |

## AI Integration

| Technology | Model | Purpose |
|------------|-------|---------|
| **OpenAI API** | gpt-4.1 | Book summary generation & tag extraction |

## Development Tools

| Tool | Version | Purpose |
|------|---------|---------|
| **Vitest** | 3.2.4 | Unit test runner |
| **@testing-library/react** | 16.0.0 | React component testing utilities |
| **@testing-library/jest-dom** | 6.6.0 | Custom DOM matchers for tests |
| **jsdom** | 20.0.3 | DOM environment for tests |
| **ESLint** | 9.32.0 | Code linting (flat config) |
| **typescript-eslint** | 8.38.0 | TypeScript ESLint integration |
| **eslint-plugin-react-hooks** | 5.2.0 | React Hooks lint rules |
| **eslint-plugin-react-refresh** | 0.4.20 | React Fast Refresh lint rules |
| **@vitejs/plugin-react-swc** | 3.11.0 | SWC-based React plugin for Vite |
| **Autoprefixer** | 10.4.21 | CSS vendor prefix automation |
| **PostCSS** | 8.5.6 | CSS transformation pipeline |
| **concurrently** | 9.2.1 | Run frontend + backend servers in parallel |
| **lovable-tagger** | 1.1.13 | Lovable platform component tagging (dev only) |

## Cloud / Infrastructure

| Service | Purpose |
|---------|---------|
| **AWS Amplify** | Static SPA hosting (frontend) |
| **AWS Lambda** | Serverless AI API function |
| **AWS API Gateway** | HTTP endpoint for Lambda |
| **Supabase Cloud** | Managed PostgreSQL + Auth |
| **OpenAI Platform** | AI model API |

## Package Management

| Tool | Purpose |
|------|---------|
| **npm** | Primary package manager (`package-lock.json`) |
| **bun** | Alternative lockfile present (`bun.lockb`) |

## Key CSS/Design System Details

- **Base color:** Slate
- **CSS variables:** HSL-based design tokens defined in `src/index.css`
- **Dark mode:** Supported via `.dark` class (class-based toggling via `next-themes`)
- **Border radius:** Configurable via `--radius` CSS variable (default `0.5rem`)
- **Container:** Centered, max-width `1400px`, `2rem` padding
- **Sidebar theme:** Separate CSS variables for sidebar colors
