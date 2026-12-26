# Logistics mobile (Flutter)

Customer app for the Node.js API: register, sign in, apply to open a shop, check application status.

Needs Flutter 3.35+.

## Code structure

Company Flutter style: clean architecture with Riverpod. A call goes one way:

`page → controller → use case → repository (interface) → repository impl → service → ApiService`

| Folder in `lib/` | Holds |
| --- | --- |
| `core/` | constants, errors, validators |
| `data/` | models (JSON), services (HTTP, storage), repository implementations |
| `domain/` | entities, repository interfaces, use cases (no Flutter imports) |
| `presentation/<feature>/` | `*_page.dart` and `*_controller.dart` |
| `widgets/` | shared widgets |
| `providers.dart` | wires services, repositories and use cases |

## First run

```bash
cd mobile
flutter pub get
flutter test
```

There is no `ios/` folder yet. Generate it on a Mac:
`flutter create . --platforms=ios --project-name logistics_mobile`.

## Run

Start the backend first (see the root README).

```bash
flutter run                                                        # Android emulator
flutter run --dart-define=API_URL=http://localhost:3001/api/v1     # iOS simulator
flutter run --dart-define=API_URL=http://<your-PC-IP>:3001/api/v1  # real phone, same Wi-Fi
```

## Before release

- Add `<uses-permission android:name="android.permission.INTERNET"/>` to `android/app/src/main/AndroidManifest.xml`
  (Flutter only adds it to debug builds).
- Build with an `https://` `API_URL`.
