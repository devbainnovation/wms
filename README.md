# Digital Water Supply System (WMS)

Multi-platform project containing the Flutter mobile application and the Next.js admin web panel.

---

## 📁 Project Structure

```text
wms/
├── mobile/          # 📱 Flutter Mobile App (Android & iOS)
│   ├── android/
│   ├── ios/
│   ├── lib/
│   └── pubspec.yaml
│
└── web-admin/       # 💻 Next.js Admin Panel (React / TypeScript / Tailwind)
    ├── src/
    ├── package.json
    └── tailwind.config.ts
```

---

## 🚀 Running the Apps

### 1. Mobile App (Flutter)
```bash
cd mobile
flutter pub get
flutter run
```

### 2. Admin Web Panel (Next.js)
```bash
cd web-admin
npm install
npm run dev
```
Runs the admin web panel locally at [http://localhost:3000](http://localhost:3000).