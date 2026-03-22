# MedSeal+ 3.0 - Release Notes (Fase 5/6)

## Resumen

Esta entrega completa la optimizacion de bundle para Android/Web, consolida el flujo de release y formaliza documentacion tecnica y QA para despliegue.

## Mejoras principales

- **Code-splitting aplicado en vistas clave**:
  - `Vademecum`
  - `EKG`
  - `Dashboard`
  - `Calculadoras (home)`
  - `Historial`
  - `Ajustes`
  - `Nefrologia`
- **Separacion de vendors en Vite** (`manualChunks`):
  - `vendor-react`
  - `vendor-motion`
  - `vendor-date`
  - `vendor` general
- **Reduccion del chunk principal**:
  - de ~931 kB al inicio de la fase
  - a ~498 kB al cierre
- **Release Android estable**:
  - `assembleRelease` exitoso con Java 21
  - APK release generado correctamente
- **Firma de release configurable por variables de entorno**:
  - `MEDSEAL_KEYSTORE_PATH`
  - `MEDSEAL_KEYSTORE_PASSWORD`
  - `MEDSEAL_KEY_ALIAS`
  - `MEDSEAL_KEY_PASSWORD`
- **Documentacion actualizada**:
  - `README.md` reescrito con pasos reales de setup, release y checklist QA
  - scripts de build release agregados a `package.json`

## Scripts relevantes

- `npm run build:android:release`
- `npm run build:android:bundleRelease`

## Validacion tecnica

- `npm run lint` OK
- `npm run test` OK (31/31)
- `npm run build` OK
- `:app:assembleRelease` OK (Android, Java 21)

## Notas de despliegue

- Para compilar release en Android con AGP actual se requiere Java 21.
- Si no hay variables de signing, el APK sale como `unsigned` (comportamiento esperado).
- Se recomienda ejecutar la checklist QA del `README.md` antes de distribuir build a usuarios clinicos.
