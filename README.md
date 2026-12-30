# Fleet Management App

A mobile app for companies that maintain their own vehicles. It follows a repair from the first report to the approved quote, and gives each role only the steps it is responsible for.

The interface is in Brazilian Portuguese, the language of its users.

![Sign-in, home, quotes, approval, new order and checklist screens](docs/screens.jpg)

## The problem

Vehicle repairs involve drivers, fleet staff, workshops and managers. On paper or by phone, it is hard to know who has to act next, or whether someone approved a quote above their limit.

## Features

| Role | What they do in the app |
| --- | --- |
| Driver | Vehicle checklists, photos and signed incident reports |
| Fleet staff | Service orders, requests, and sending orders to workshops for quotes |
| Workshop | Quotes with parts and labor, entry and exit checklists |
| Manager | Approves or refuses quotes up to a limit in BRL; above it, records an opinion |
| Administrator | All of the above, vehicle locations and reports |

## Try it

Requires Node.js 22.13 or newer. The demo runs in the browser with made-up data and no network access.

```bash
npm install
npm run demo
```

Sign in as `admin`, `gestor`, `motorista` or `oficina`, with any password.

## Stack

React Native 0.88, Expo SDK 58, React Navigation 7, Vitest and ESLint. The app talks to an existing PHP and MySQL API, which is not part of this repository.

## Architecture

```text
src/api         HTTP client and the in-memory demo server
src/domain      Access levels, approval limits and quote totals, with no interface code
src/utils       Formatting, dialogs, photo and data-loading helpers
src/components  Shared interface components
src/screens     Screens, grouped by task
```

- **One HTTP client.** It applies a timeout, understands the API's different answer formats and separates "the server refused" from "there is no connection".
- **One operation at a time.** A double tap cannot send a form twice, and approvals ask for confirmation with the total.
- **The demo uses the same screens.** Only the client changes, so every flow can be tested without the real API.

## Configuration

| Variable | Use |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Address of the API. Without it, the app uses the production one |
| `EXPO_PUBLIC_DEMO_MODE` | `true` replaces the API with the demo data |

Run on a device with `npm start`, and build with [EAS](https://docs.expo.dev/build/introduction/).

## Tests

```bash
npm run lint
npm test
```

They cover money and date formats, CPF validation, approval limits, the menus of each role and the HTTP client.

## Limitations

- Needs a connection: there is no offline queue.
- "See on the map" opens the device's map app.
- Sign-in lasts until the app closes.

## Roadmap

- Save checklists offline and send them later
- Push notifications for pending approvals
