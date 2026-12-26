# Gobinda Jewellers

A jewellery storefront for browsing Gobinda Jewellers' gold and silver collection, viewing current metal rates, and contacting the store.

[Live store](https://www.gobindajewels.in/) · [Vercel alias](https://gobindajewellry.vercel.app) · [Storefront audit and measurements](docs/storefront-audit.md)

## Storefront features

- Browse jewellery by category, metal, and audience.
- View product photos and details in an image gallery.
- Share links to individual jewellery pieces.
- See current gold and silver rates.
- Contact the store through WhatsApp.
- Install the storefront as a progressive web app on supported devices.
- Manage jewellery, categories, rates, and storefront imagery through the protected studio tools.

## Tech stack

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS 4
- PostgreSQL for storefront data
- Better Auth for protected studio access

## Run locally

Use Node.js 24 and npm. Leave `DATABASE_URL` unset for the in-memory local preview.

~~~sh
npm ci
npm run dev
~~~

The development server starts at [http://localhost:8080](http://localhost:8080).

## Common commands

~~~sh
npm run build:check # Build without applying migrations
npm run build       # Build the app and run database migrations
npm run preview     # Preview the production build
npm run typecheck   # Check TypeScript types
npm run lint        # Run ESLint
npm test            # Run the test suite
npm run test:browser # Check a local preview on port 8081
npm run benchmark:search
npm run benchmark:storefront
~~~

## Configuration

The storefront uses PostgreSQL-backed data, authentication for studio management, and object storage for uploaded jewellery images. Configure the required database, authentication, and storage settings in your deployment environment before deploying. Do not commit secrets to the repository.

## Deployment

Vercel builds the main branch with `npm run build:check`. This builds the production site without running the database migrator. The regular `npm run build` command still includes migrations when `DATABASE_URL` is set. For future schema changes, review and apply the required migrations separately before releasing code that depends on them.
