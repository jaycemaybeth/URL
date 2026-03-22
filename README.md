# MedSeal+ 3.0

Aplicacion clinica React + Vite adaptada a movil con Capacitor (Android), persistencia local y utilidades nativas.

## Stack actual

- React 19 + TypeScript
- Vite 6 + Tailwind
- Capacitor 8 (Android)
- Persistencia: `@capacitor/preferences`
- Nativo: `@capacitor/haptics`, `@capacitor/share`, `@capacitor/status-bar`, `@capacitor/local-notifications`
- Pruebas de calculadoras: Vitest

## Requisitos

- Node.js 20+
- npm 10+
- Android Studio (con SDK de Android)
- Java 21 para compilar release Android

## Configuracion inicial

1. Instalar dependencias:

```bash
npm install
```

2. Ejecutar en web:

```bash
npm run dev
```

3. Sincronizar cambios web hacia Android:

```bash
npm run cap:sync
```

4. Abrir proyecto Android en Android Studio (opcional):

```bash
npm run cap:android
```

## Scripts utiles

- `npm run dev`: inicia entorno local en Vite.
- `npm run lint`: revisa tipado TypeScript.
- `npm run test`: ejecuta tests unitarios (Vitest).
- `npm run build`: build web de produccion.
- `npm run build:android`: build web + sync de Capacitor Android.
- `npm run build:android:release`: genera APK release (`assembleRelease`).
- `npm run build:android:bundleRelease`: genera AAB release (`bundleRelease`).

## Build Android release (paso a paso)

Antes de compilar release, valida Java:

```powershell
java -version
```

Si no muestra Java 21, en PowerShell puedes usar el JBR de Android Studio:

```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
java -version
```

Luego ejecuta:

```bash
npm run build:android:release
```

APK generado en:

- `android/app/build/outputs/apk/release/app-release-unsigned.apk`

## Build firmado (keystore)

`android/app/build.gradle` ya soporta firmado por variables de entorno. Define estas 4 variables antes del build:

- `MEDSEAL_KEYSTORE_PATH`
- `MEDSEAL_KEYSTORE_PASSWORD`
- `MEDSEAL_KEY_ALIAS`
- `MEDSEAL_KEY_PASSWORD`

Ejemplo en PowerShell:

```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
$env:MEDSEAL_KEYSTORE_PATH="C:\ruta\mi-keystore.jks"
$env:MEDSEAL_KEYSTORE_PASSWORD="***"
$env:MEDSEAL_KEY_ALIAS="medseal"
$env:MEDSEAL_KEY_PASSWORD="***"
npm run build:android:release
```

## Checklist QA (pre-release)

- [ ] `npm run lint` sin errores.
- [ ] `npm run test` en verde.
- [ ] `npm run build` exitoso.
- [ ] Navegacion principal funciona (`Dashboard`, `Calculadoras`, `Vademecum`, `EKG`, `Ajustes`).
- [ ] Persistencia valida: al cerrar/abrir app se conserva estado esperado.
- [ ] Auto-guardado por modulo funciona (activar/desactivar por grupo).
- [ ] Recordatorio diario: activar, cambiar hora y cancelar.
- [ ] Funciones nativas en Android:
  - [ ] Haptics en interacciones clave.
  - [ ] Share del modulo actual.
  - [ ] Notificacion de prueba.
  - [ ] Barra de estado sin errores visuales.
- [ ] Build `assembleRelease` exitoso.
- [ ] (Si aplica) APK/AAB firmado e instalable en dispositivo de prueba.

## Notas

- El build release Android con AGP actual requiere Java 21.
- Si aparece warning de chunk grande en Vite, ya existe code-splitting inicial; se puede seguir refinando por modulos adicionales.
